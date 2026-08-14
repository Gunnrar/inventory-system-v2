<?php

namespace Tests\Unit;

use App\Models\RoutedSubnet;
use App\Services\Arp\RoutedSubnetDiscoverer;
use App\Services\Arp\WindowsHostResolver;
use Illuminate\Foundation\Testing\RefreshDatabase;
use phpseclib3\Net\SSH2;
use Tests\TestCase;

class RoutedSubnetDiscovererTest extends TestCase
{
    use RefreshDatabase;

    public function test_returns_empty_when_no_routed_subnets_configured(): void
    {
        $resolver = $this->createMock(WindowsHostResolver::class);
        $discoverer = new RoutedSubnetDiscoverer($resolver);

        $result = $discoverer->discover();

        $this->assertSame([], $result);
    }

    public function test_configures_subnets_from_database_with_per_subnet_max_host(): void
    {
        RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 10]);
        RoutedSubnet::create(['subnet' => '192.168.20', 'max_host' => 55]);

        $resolver = $this->createMock(WindowsHostResolver::class);
        $discoverer = new RoutedSubnetDiscoverer($resolver);

        $reflection = new \ReflectionClass($discoverer);
        $method = $reflection->getMethod('configuredSubnets');
        $method->setAccessible(true);

        $subnets = $method->invoke($discoverer);

        $this->assertSame([
            ['subnet' => '192.168.10', 'max_host' => 10],
            ['subnet' => '192.168.20', 'max_host' => 55],
        ], $subnets);
    }

    public function test_tags_discovered_entries_as_routed(): void
    {
        $ssh = $this->createMock(SSH2::class);
        $ssh->method('exec')->willReturn("192.168.10.2\n192.168.10.5\n");

        $resolver = $this->createMock(WindowsHostResolver::class);
        $resolver->method('resolve')->willReturn('192.168.150.87');

        $discoverer = new RoutedSubnetDiscoverer($resolver, $ssh);

        $reflection = new \ReflectionClass($discoverer);
        $pingMethod = $reflection->getMethod('pingSweep');
        $pingMethod->setAccessible(true);

        $sshProp = $reflection->getProperty('ssh');
        $sshProp->setAccessible(true);
        $sshProp->setValue($discoverer, $ssh);

        $entries = $pingMethod->invoke($discoverer, $ssh, '192.168.10', 55);

        $this->assertCount(2, $entries);
        $this->assertSame('192.168.10.2', $entries[0]);
        $this->assertSame('192.168.10.5', $entries[1]);
    }

    public function test_ping_sweep_probes_full_24_range_with_tcp22_fallback(): void
    {
        $capturedCommand = null;

        $ssh = $this->createMock(SSH2::class);
        $ssh->method('exec')->willReturnCallback(function ($cmd) use (&$capturedCommand) {
            $capturedCommand = $cmd;

            return "192.168.10.6\n";
        });

        $resolver = $this->createMock(WindowsHostResolver::class);
        $discoverer = new RoutedSubnetDiscoverer($resolver, $ssh);

        // Force config value to 255 for the test to ensure it always probes the full range
        config(['services.arp_scanner.routed_max_host' => 255]);

        $reflection = new \ReflectionClass($discoverer);
        $pingMethod = $reflection->getMethod('pingSweep');
        $pingMethod->setAccessible(true);

        $entries = $pingMethod->invoke($discoverer, $ssh, '192.168.10', 255);

        // IP that blocks ICMP but allows SSH is still discovered (TCP/22 fallback).
        $this->assertSame(['192.168.10.6'], $entries);

        // Decode the encoded PowerShell and assert it probes the full /24
        // (0..255) when the subnet's max_host is 255:
        $encoded = trim(substr((string) $capturedCommand, strrpos((string) $capturedCommand, ' ') + 1));
        $decoded = iconv('UTF-16LE', 'UTF-8', base64_decode($encoded));

        $this->assertStringContainsString('for ($i = 0; $i -le 255; $i++)', $decoded);
        $this->assertStringContainsString('ping -n 1 -w 500', $decoded);
        $this->assertStringContainsString('$client.ConnectAsync($ip, 22)', $decoded);
    }

    public function test_ping_sweep_uses_subnet_specific_max_host(): void
    {
        $capturedCommand = null;

        $ssh = $this->createMock(SSH2::class);
        $ssh->method('exec')->willReturnCallback(function ($cmd) use (&$capturedCommand) {
            $capturedCommand = $cmd;

            return "192.168.20.55\n";
        });

        $resolver = $this->createMock(WindowsHostResolver::class);
        $discoverer = new RoutedSubnetDiscoverer($resolver, $ssh);

        $reflection = new \ReflectionClass($discoverer);
        $pingMethod = $reflection->getMethod('pingSweep');
        $pingMethod->setAccessible(true);

        $entries = $pingMethod->invoke($discoverer, $ssh, '192.168.20', 55);

        $this->assertSame(['192.168.20.55'], $entries);

        $encoded = trim(substr((string) $capturedCommand, strrpos((string) $capturedCommand, ' ') + 1));
        $decoded = iconv('UTF-16LE', 'UTF-8', base64_decode($encoded));

        // A max_host of 55 scans .0 through .55, independent of other subnets.
        $this->assertStringContainsString('for ($i = 0; $i -le 55; $i++)', $decoded);
        $this->assertStringContainsString('ping -n 1 -w 500', $decoded);
        $this->assertStringContainsString('$client.ConnectAsync($ip, 22)', $decoded);
    }

    public function test_ping_sweep_lists_hosts_above_55_in_a_24_subnet(): void
    {
        $ssh = $this->createMock(SSH2::class);
        $ssh->method('exec')->willReturn("192.168.10.5\n192.168.10.200\n");

        $resolver = $this->createMock(WindowsHostResolver::class);
        $resolver->method('resolve')->willReturn('192.168.150.87');

        $discoverer = new RoutedSubnetDiscoverer($resolver, $ssh);

        $reflection = new \ReflectionClass($discoverer);
        $pingMethod = $reflection->getMethod('pingSweep');
        $pingMethod->setAccessible(true);

        $entries = $pingMethod->invoke($discoverer, $ssh, '192.168.10', 255);

        // Hosts above the old .55 cutoff must be kept — full /24 discovery.
        $this->assertSame(['192.168.10.5', '192.168.10.200'], $entries);
    }

    public function test_skips_subnets_directly_connected_to_scanner_host(): void
    {
        RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 10]);
        RoutedSubnet::create(['subnet' => '192.168.150', 'max_host' => 55]);

        config([
            'services.arp_scanner.ssh_username' => 'test-user',
            'services.arp_scanner.ssh_password' => 'test-password',
        ]);

        $ssh = $this->createMock(SSH2::class);
        $ssh->method('exec')->willReturnCallback(function ($cmd) {
            $cmd = (string) $cmd;

            if (str_contains($cmd, 'Get-NetIPAddress')) {
                return '[{"IPAddress":"192.168.150.87","PrefixLength":24}]';
            }

            if (str_contains($cmd, 'nbtstat')) {
                return '';
            }

            return "192.168.10.5\n";
        });
        $ssh->method('login')->willReturn(true);

        $resolver = $this->createMock(WindowsHostResolver::class);
        $resolver->method('resolve')->willReturn('192.168.150.87');

        $discoverer = new RoutedSubnetDiscoverer($resolver, $ssh);

        $entries = $discoverer->discover();

        // 192.168.150 is directly connected to the scanner host → skipped so the
        // normal ARP discovery can handle it. Only 192.168.10 is routed/swept.
        $this->assertCount(1, $entries);
        $this->assertSame('192.168.10.5', $entries[0]['ip_address']);
        $this->assertSame(true, $entries[0]['_is_routed']);
    }

    public function test_subnet_is_directly_connected_within_larger_prefix(): void
    {
        $discoverer = new RoutedSubnetDiscoverer($this->createMock(WindowsHostResolver::class));

        $reflection = new \ReflectionClass($discoverer);
        $method = $reflection->getMethod('subnetIsDirectlyConnected');
        $method->setAccessible(true);

        // Host is directly connected to 192.168.0.0/16, so 192.168.10 is local.
        $localNetworks = [['ip' => ip2long('192.168.5.20'), 'prefix' => 16]];
        $this->assertTrue($method->invoke($discoverer, '192.168.10', $localNetworks));
        $this->assertFalse($method->invoke($discoverer, '10.0.5', $localNetworks));

        // A /24 interface network does not contain neighboring /24 subnets.
        $local24 = [['ip' => ip2long('192.168.150.87'), 'prefix' => 24]];
        $this->assertTrue($method->invoke($discoverer, '192.168.150', $local24));
        $this->assertFalse($method->invoke($discoverer, '192.168.10', $local24));
    }

    public function test_directly_connected_networks_parses_interface_json(): void
    {
        $ssh = $this->createMock(SSH2::class);
        $ssh->method('exec')->willReturn(
            '[{"IPAddress":"192.168.150.87","PrefixLength":24},{"IPAddress":"10.0.5.10","PrefixLength":16}]'
        );

        $discoverer = new RoutedSubnetDiscoverer($this->createMock(WindowsHostResolver::class), $ssh);

        $reflection = new \ReflectionClass($discoverer);
        $method = $reflection->getMethod('directlyConnectedNetworks');
        $method->setAccessible(true);

        $networks = $method->invoke($discoverer, $ssh);

        $this->assertSame([
            ['ip' => ip2long('192.168.150.87'), 'prefix' => 24],
            ['ip' => ip2long('10.0.5.10'), 'prefix' => 16],
        ], $networks);
    }
}
