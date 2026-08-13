<?php

namespace App\Services\Arp;

use App\Services\Arp\Concerns\AuthenticatesSsh;
use Exception;
use phpseclib3\Net\SSH2;

class RoutedSubnetDiscoverer
{
    use AuthenticatesSsh;

    public function __construct(
        protected WindowsHostResolver $hostResolver,
        protected ?SSH2 $ssh = null,
    ) {}

    public function discover(): array
    {
        $subnets = $this->configuredSubnets();

        if (empty($subnets)) {
            return [];
        }

        $ssh = $this->connect();

        $entries = [];

        foreach ($subnets as $subnet) {
            $entries = array_merge($entries, $this->discoverSubnet($ssh, $subnet));
        }

        logger()->info('Routed subnet discovery complete', [
            'subnets' => $subnets,
            'discovered' => array_column($entries, 'ip_address'),
        ]);

        return $entries;
    }

    protected function configuredSubnets(): array
    {
        $raw = config('services.arp_scanner.routed_subnets', '');

        return array_values(array_filter(array_map(
            fn ($subnet) => $this->normalizeSubnet((string) $subnet),
            explode(',', (string) $raw)
        )));
    }

    protected function normalizeSubnet(string $subnet): string
    {
        $subnet = trim($subnet);
        $subnet = preg_replace('/\.x$/i', '', $subnet);
        $subnet = rtrim($subnet, '.');

        $parts = explode('.', $subnet);

        return implode('.', array_slice($parts, 0, 3));
    }

    protected function connect(): SSH2
    {
        $hostIp = $this->hostResolver->resolve();

        if (empty($hostIp)) {
            throw new Exception(
                'Cannot locate the Windows host. Set ARP_SCANNER_SSH_HOST in .env '
                .'or ensure WSL /etc/resolv.conf contains a nameserver entry.'
            );
        }

        $ssh = $this->ssh ?? new SSH2($hostIp);

        // Keep PowerShell stderr/CLIXML separate from stdout so it cannot
        // pollute the output parsed by the discovery methods.
        $ssh->enableQuietMode();

        // A full /24 routed sweep (0..255) with time-bounded probes can take
        // several minutes, so the SSH exec timeout must be generous. Defaults
        // to 1800s (matches the nginx fastcgi_read_timeout).
        $ssh->setTimeout((int) config('services.arp_scanner.routed_timeout', 1800));

        if (! $this->authenticateSsh($ssh)) {
            throw new Exception(
                "Routed subnet discovery SSH authentication failed for {$hostIp}. "
                .'Check ARP_SCANNER_SSH_USERNAME/ARP_SCANNER_SSH_PASSWORD or COMPUTER_PASSWORDS.'
            );
        }

        return $ssh;
    }

    protected function discoverSubnet(SSH2 $ssh, string $subnet): array
    {
        $responsiveIps = $this->pingSweep($ssh, $subnet);

        $entries = [];

        foreach ($responsiveIps as $ip) {
            $entries[] = [
                'ip_address' => $ip,
                'mac_address' => $this->resolveMac($ssh, $ip),
                '_is_routed' => true,
            ];
        }

        return $entries;
    }

    protected function pingSweep(SSH2 $ssh, string $subnet): array
    {
        // Actively probe the routed subnet like the later approach:
        //
        //     for /L %i in (0,1,55) do @ping -n 1 -w 500 192.168.10.%i | find "TTL="
        //
        // ICMP (ping -> TTL=, via exit code 0) finds reachable hosts such as
        // 192.168.10.5; a fast, time-bounded TCP/22 check finds ICMP-blocked
        // but SSH-open hosts such as 192.168.10.6. Every probe is bounded, and
        // the range is configurable (ARP_SCANNER_ROUTED_MAX_HOST) so you can
        // scan just a small slice (e.g. .0..10) for quick results.
        $maxHost = (int) config('services.arp_scanner.routed_max_host', 255);
        $command = <<<POWERSHELL
\$found = @()
for (\$i = 0; \$i -le {$maxHost}; \$i++) {
    \$ip = "{$subnet}.\$i"

    # ICMP probe — mirrors: ping -n 1 -w 500 ... | find "TTL="
    ping -n 1 -w 500 \$ip | Out-Null
    if (\$LASTEXITCODE -eq 0) {
        \$found += \$ip
        continue
    }

    # TCP/22 fallback — ICMP blocked but SSH reachable (e.g. 192.168.10.6)
    \$client = New-Object System.Net.Sockets.TcpClient
    try {
        \$task = \$client.ConnectAsync(\$ip, 22)
        if (\$task.Wait(500) -eq \$true -and \$client.Connected) {
            \$found += \$ip
        }
    } catch {
        # connection refused / unreachable
    } finally {
        \$client.Close()
    }
}
\$found
POWERSHELL;
        $encoded = base64_encode(iconv('UTF-8', 'UTF-16LE', $command));

        $raw = trim((string) $ssh->exec("powershell -NoProfile -EncodedCommand {$encoded}"));

        if ($raw === '') {
            return [];
        }

        $ips = array_filter(array_map('trim', explode("\n", $raw)));

        return array_values(array_filter($ips, function ($ip) use ($subnet): bool {
            return filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false
                && str_starts_with($ip, $subnet.'.');
        }));
    }

    protected function resolveMac(SSH2 $ssh, string $ip): string
    {
        try {
            $command = "nbtstat -A {$ip}";
            $encoded = base64_encode(iconv('UTF-8', 'UTF-16LE', $command));

            $raw = trim((string) $ssh->exec("powershell -NoProfile -EncodedCommand {$encoded}"));

            if (preg_match('/([0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2}[:-][0-9a-fA-F]{2})/', $raw, $m)) {
                return str_replace('-', ':', strtolower($m[1]));
            }
        } catch (Exception $e) {
            logger()->warning('ARP: NetBIOS MAC resolution failed, continuing IP-only', [
                'ip' => $ip,
                'error' => $e->getMessage(),
            ]);
        }

        return '';
    }
}
