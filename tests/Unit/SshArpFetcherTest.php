<?php

namespace Tests\Unit;

use App\Services\Arp\ArpOutputParser;
use App\Services\Arp\SshArpFetcher;
use App\Services\Arp\WindowsHostResolver;
use phpseclib3\Net\SSH2;
use Tests\TestCase;

class SshArpFetcherTest extends TestCase
{
    public function test_authenticates_with_explicit_arp_scanner_credentials(): void
    {
        config([
            'services.arp_scanner.ssh_username' => 'scan-user',
            'services.arp_scanner.ssh_password' => 'scan-pass',
            'app.computer_passwords' => ['fallback-pass'],
        ]);

        $ssh = $this->createMock(SSH2::class);
        $ssh->expects($this->once())
            ->method('login')
            ->with('scan-user', 'scan-pass')
            ->willReturn(true);

        $ssh->expects($this->once())
            ->method('exec')
            ->willReturn("Interface: 192.168.150.203 --- 0x2\n192.168.150.1 00-11-22-33-44-55 dynamic\n");

        $resolver = $this->createMock(WindowsHostResolver::class);
        $resolver->method('resolve')->willReturn('192.168.150.87');

        $fetcher = new SshArpFetcher(new ArpOutputParser, $resolver, $ssh);

        $result = $fetcher->fetch('2026-08-07 14:00:00');

        $this->assertSame('windows-ssh-arp', $result['source']);
        $this->assertCount(1, $result['entries']);
    }

    public function test_falls_back_to_computer_passwords_when_arp_credentials_unset(): void
    {
        config([
            'services.arp_scanner.ssh_username' => null,
            'services.arp_scanner.ssh_password' => null,
            'app.computer_passwords' => ['@Dmin12345', 'golden12345@'],
        ]);

        $ssh = $this->createMock(SSH2::class);
        $ssh->expects($this->exactly(2))
            ->method('login')
            ->willReturnCallback(function ($username, $password) {
                $this->assertSame('IT ADMIN', $username);

                return $password === 'golden12345@';
            });

        $ssh->expects($this->once())
            ->method('exec')
            ->willReturn("Interface: 192.168.150.203 --- 0x2\n192.168.150.1 00-11-22-33-44-55 dynamic\n");

        $resolver = $this->createMock(WindowsHostResolver::class);
        $resolver->method('resolve')->willReturn('192.168.150.87');

        $fetcher = new SshArpFetcher(new ArpOutputParser, $resolver, $ssh);

        $result = $fetcher->fetch('2026-08-07 14:00:00');

        $this->assertSame('windows-ssh-arp', $result['source']);
        $this->assertCount(1, $result['entries']);
    }

    public function test_throws_when_all_authentication_attempts_fail(): void
    {
        config([
            'services.arp_scanner.ssh_username' => null,
            'services.arp_scanner.ssh_password' => null,
            'app.computer_passwords' => ['wrong-pass'],
        ]);

        $ssh = $this->createMock(SSH2::class);
        $ssh->expects($this->once())
            ->method('login')
            ->with('IT ADMIN', 'wrong-pass')
            ->willReturn(false);

        $resolver = $this->createMock(WindowsHostResolver::class);
        $resolver->method('resolve')->willReturn('192.168.150.87');

        $fetcher = new SshArpFetcher(new ArpOutputParser, $resolver, $ssh);

        $this->expectException(\Exception::class);
        $this->expectExceptionMessage('ARP scanner SSH authentication failed');

        $fetcher->fetch('2026-08-07 14:00:00');
    }
}
