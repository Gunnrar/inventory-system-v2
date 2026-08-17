<?php

namespace App\Services\Arp;

use App\Models\RoutedSubnet;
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
            $entries = array_merge($entries, $this->discoverSubnet($ssh, $subnet['subnet'], $subnet['max_host']));
        }

        logger()->info('Routed subnet discovery complete', [
            'subnets' => array_column($subnets, 'subnet'),
            'discovered' => array_column($entries, 'ip_address'),
        ]);

        return $entries;
    }

    /**
     * Routed subnet configuration comes entirely from the database (RoutedSubnet).
     * Each record carries its own subnet prefix and max host (0..255), so the old
     * ARP_SCANNER_ROUTED_SUBNETS / ARP_SCANNER_ROUTED_MAX_HOST env vars are no
     * longer read here.
     *
     * Only returns subnets where enabled=true (allowing users to skip certain
     * subnets during full scans without deleting configuration).
     *
     * @return array<int, array{subnet: string, max_host: int}>
     */
    public function configuredSubnets(): array
    {
        return RoutedSubnet::query()
            ->where('enabled', true)
            ->orderBy('id')
            ->get()
            ->map(fn (RoutedSubnet $subnet) => [
                'subnet' => $this->normalizeSubnet($subnet->subnet),
                'max_host' => (int) $subnet->max_host,
            ])
            ->filter(fn (array $config) => $config['subnet'] !== '')
            ->values()
            ->all();
    }

    public function normalizeSubnet(string $subnet): string
    {
        $subnet = trim($subnet);
        $subnet = preg_replace('/\.x$/i', '', $subnet);
        $subnet = rtrim($subnet, '.');

        $parts = explode('.', $subnet);

        return implode('.', array_slice($parts, 0, 3));
    }

    /**
     * Determine the IPv4 networks the Windows scanner host is currently directly
     * connected to by inspecting its own interface configuration via PowerShell.
     *
     * @return array<int, array{ip: int, prefix: int}>
     */
    protected function directlyConnectedNetworks(SSH2 $ssh): array
    {
        $command = <<<POWERSHELL
Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { \$_.IPAddress -notmatch '^127\.' } |
    Select-Object IPAddress, PrefixLength |
    ConvertTo-Json -Compress
POWERSHELL;

        $encoded = base64_encode(iconv('UTF-8', 'UTF-16LE', $command));

        $raw = trim((string) $ssh->exec("powershell -NoProfile -EncodedCommand {$encoded}"));
        $raw = str_replace("\xEF\xBB\xBF", '', $raw);

        if ($raw === '') {
            return [];
        }

        $decoded = json_decode($raw, true);

        if (! is_array($decoded)) {
            return [];
        }

        // ConvertTo-Json emits a single object (not an array) for one result.
        if (isset($decoded['IPAddress'])) {
            $decoded = [$decoded];
        }

        $networks = [];

        foreach ($decoded as $interface) {
            $ip = $interface['IPAddress'] ?? null;
            $prefix = $interface['PrefixLength'] ?? null;

            if ($ip === null || $prefix === null || ! is_numeric($prefix)) {
                continue;
            }

            $long = ip2long((string) $ip);
            $prefix = (int) $prefix;

            if ($long === false || $prefix < 0 || $prefix > 32) {
                continue;
            }

            $networks[] = ['ip' => $long, 'prefix' => $prefix];
        }

        return $networks;
    }

    /**
     * A configured subnet is a /24 prefix by construction (e.g. 192.168.10), so
     * it is directly connected when it falls inside any of the scanner host's
     * local interface networks (e.g. 192.168.0.0/16 or 10.0.5.0/24).
     *
     * @param  array<int, array{ip: int, prefix: int}>  $localNetworks
     */
    protected function subnetIsDirectlyConnected(string $subnet, array $localNetworks): bool
    {
        $subnetLong = ip2long($subnet.'.0');

        if ($subnetLong === false) {
            return false;
        }

        foreach ($localNetworks as $network) {
            $mask = (~0 << (32 - $network['prefix'])) & 0xFFFFFFFF;

            if (($subnetLong & $mask) === ($network['ip'] & $mask)) {
                return true;
            }
        }

        return false;
    }

    public function connect(): SSH2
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

    public function discoverSubnet(SSH2 $ssh, string $subnet, int $maxHost): array
    {
        $responsiveIps = $this->pingSweep($ssh, $subnet, $maxHost);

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

    protected function pingSweep(SSH2 $ssh, string $subnet, int $maxHost): array
    {
        // Concurrently probe the entire routed subnet range in parallel using
        // asynchronous .NET tasks:
        //
        // 1. Parallel ICMP SendPingAsync (500ms timeout) probes all hosts simultaneously.
        // 2. Parallel TCP/22 ConnectAsync (500ms timeout) probes any ICMP-blocked hosts.
        //
        // This drops a full /24 scan (255 hosts) from ~4 minutes to ~1-2 seconds.
        $command = <<<POWERSHELL
\$tasks = [System.Collections.Generic.List[object]]::new()
\$pings = [System.Collections.Generic.List[object]]::new()

for (\$i = 0; \$i -le {$maxHost}; \$i++) {
    \$ip = "{$subnet}.\$i"
    \$p = [System.Net.NetworkInformation.Ping]::new()
    \$pings.Add(\$p)
    \$tasks.Add([PSCustomObject]@{ IP = \$ip; Task = \$p.SendPingAsync(\$ip, 500) })
}

\$null = [System.Threading.Tasks.Task]::WaitAll(\$tasks.Task)

\$found = [System.Collections.Generic.List[string]]::new()
\$unresponsive = [System.Collections.Generic.List[string]]::new()

foreach (\$item in \$tasks) {
    if (\$item.Task.Status -eq [System.Threading.Tasks.TaskStatus]::RanToCompletion -and \$item.Task.Result.Status -eq [System.Net.NetworkInformation.IPStatus]::Success) {
        \$found.Add(\$item.IP)
    } else {
        \$unresponsive.Add(\$item.IP)
    }
}

foreach (\$p in \$pings) { \$p.Dispose() }

# TCP/22 fallback — ICMP blocked but SSH reachable (e.g. firewalled Windows hosts)
if (\$unresponsive.Count -gt 0) {
    \$tcpItems = [System.Collections.Generic.List[object]]::new()
    foreach (\$uip in \$unresponsive) {
        \$client = [System.Net.Sockets.TcpClient]::new()
        \$tcpItems.Add([PSCustomObject]@{ IP = \$uip; Client = \$client; Task = \$client.ConnectAsync(\$uip, 22) })
    }

    \$tcpTasks = \$tcpItems | ForEach-Object { \$_.Task }
    \$null = [System.Threading.Tasks.Task]::WaitAll(\$tcpTasks, 500)

    foreach (\$item in \$tcpItems) {
        if (\$item.Client.Connected) {
            \$found.Add(\$item.IP)
        }
        \$item.Client.Close()
        \$item.Client.Dispose()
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
