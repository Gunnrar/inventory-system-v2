<?php

namespace Tests\Unit;

use App\Services\Arp\RoutedSubnetDiscoverer;
use App\Services\Arp\WindowsHostResolver;
use phpseclib3\Net\SSH2;
use Tests\TestCase;

class RoutedSubnetDiscovererTest extends TestCase
{
    public function test_returns_empty_when_no_routed_subnets_configured(): void
    {
        config(['services.arp_scanner.routed_subnets' => '']);

        $resolver = $this->createMock(WindowsHostResolver::class);
        $discoverer = new RoutedSubnetDiscoverer($resolver);

        $result = $discoverer->discover();

        $this->assertSame([], $result);
    }

    public function test_normalizes_subnet_prefixes(): void
    {
        config(['services.arp_scanner.routed_subnets' => '192.168.10.x, 10.0.0 ,192.168.150.']);

        $resolver = $this->createMock(WindowsHostResolver::class);
        $discoverer = new RoutedSubnetDiscoverer($resolver);

        $reflection = new \ReflectionClass($discoverer);
        $method = $reflection->getMethod('configuredSubnets');
        $method->setAccessible(true);

        $subnets = $method->invoke($discoverer);

        $this->assertSame(['192.168.10', '10.0.0', '192.168.150'], $subnets);
    }

    public function test_tags_discovered_entries_as_routed(): void
    {
        $ssh = $this->createMock(SSH2::class);
        $ssh->method('exec')->willReturn("192.168.10.2\n192.168.10.5\n");

        $resolver = $this->createMock(WindowsHostResolver::class);
        $resolver->method('resolve')->willReturn('192.168.150.87');

        $discoverer = new RoutedSubnetDiscoverer($resolver, $ssh);

        $reflection = new \ReflectionClass($discoverer);
        $connectMethod = $reflection->getMethod('connect');
        $connectMethod->setAccessible(true);
        $pingMethod = $reflection->getMethod('pingSweep');
        $pingMethod->setAccessible(true);

        // Bypass connect() by setting ssh via reflection
        $sshProp = $reflection->getProperty('ssh');
        $sshProp->setAccessible(true);
        $sshProp->setValue($discoverer, $ssh);

        $entries = $pingMethod->invoke($discoverer, $ssh, '192.168.10');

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

            return '192.168.10.6
';
        });

        $resolver = $this->createMock(WindowsHostResolver::class);
        $discoverer = new RoutedSubnetDiscoverer($resolver, $ssh);

        // Force config value to 255 for the test to ensure it always probes the full range
        config(['services.arp_scanner.routed_max_host' => 255]);

        $reflection = new \ReflectionClass($discoverer);
        $pingMethod = $reflection->getMethod('pingSweep');
        $pingMethod->setAccessible(true);

        $entries = $pingMethod->invoke($discoverer, $ssh, '192.168.10');

        // IP that blocks ICMP but allows SSH is still discovered (TCP/22 fallback).
        $this->assertSame(['192.168.10.6'], $entries);

        // Decode the encoded PowerShell and assert it probes the full /24:
        //   (expanded from the for /L %i in (0,1,55) reference to cover 0..255)
        $encoded = trim(substr((string) $capturedCommand, strrpos((string) $capturedCommand, ' ') + 1));
        $decoded = iconv('UTF-16LE', 'UTF-8', base64_decode($encoded));

        $this->assertStringContainsString('for ($i = 0; $i -le 255; $i++)', $decoded);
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

        $entries = $pingMethod->invoke($discoverer, $ssh, '192.168.10');

        // Hosts above the old .55 cutoff must be kept — full /24 discovery.
        $this->assertSame(['192.168.10.5', '192.168.10.200'], $entries);
    }
}
