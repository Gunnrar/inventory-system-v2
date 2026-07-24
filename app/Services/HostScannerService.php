<?php

namespace App\Services;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Symfony\Component\Process\Process;

class HostScannerService
{
    /**
     * Get Computer Specifications from Windows host hardware.
     */
    public function getComputerSpecs(): array
    {
        $timestamp = now()->format('Y-m-d H:i:s');
        $scriptPath = base_path('tools/host-scanner/Get-ComputerSpecs.ps1');

        $specsData = null;
        $source = 'windows';

        // 1. Try host scanner HTTP service first (for Docker containers communicating with host)
        try {
            $url = $this->getHostScannerUrl().'/specs';
            $token = config('services.host_scanner.token');
            $request = Http::acceptJson()->timeout(5);
            if ($token) {
                $request = $request->withToken($token);
            }
            $response = $request->get($url);

            if ($response->successful()) {
                $decoded = $response->json();
                if (is_array($decoded) && ! $this->isVirtualOrContainer($decoded)) {
                    $specsData = $decoded;
                    $source = 'windows-service';
                }
            }
        } catch (\Throwable $e) {
            // Host HTTP scanner service unavailable
        }

        // 2. Try Windows PowerShell directly via UNC path if running in WSL host environment
        if (is_null($specsData)) {
            $rawSpecs = $this->runPowershellScript($scriptPath);
            if ($rawSpecs) {
                $specsData = $rawSpecs;
                $source = 'windows-powershell';
            }
        }

        // 3. Fallback: convert path to Windows UNC via wslpath -w and call powershell.exe
        if (is_null($specsData)) {
            $uncPath = $this->getWslWindowsPath($scriptPath);
            if ($uncPath) {
                $rawSpecs = $this->runPowershellScriptByPath($uncPath);
                if ($rawSpecs) {
                    $specsData = $rawSpecs;
                    $source = 'wsl-powershell-unc';
                }
            }
        }

        // 4. Fallback: Linux /proc system specifications for container / Linux environments
        if (is_null($specsData)) {
            $specsData = $this->getLinuxSpecs();
            $source = 'linux-system';
        }

        // Gather all ARP entries to populate computer specs for all network devices
        $arpData = $this->getARP();
        $arpEntries = $arpData['entries'] ?? [];

        $allSpecsList = [];
        $seenMacs = [];
        $seenIps = [];

        // Primary host spec
        $localIp = $specsData['Network']['IPv4'] ?? null;
        $localMac = strtolower($specsData['Network']['MAC'] ?? '');

        if ($localMac && $localMac !== 'n/a') {
            $seenMacs[$localMac] = true;
        }
        if ($localIp && $localIp !== 'n/a') {
            $seenIps[$localIp] = true;
        }

        $allSpecsList[] = $specsData;

        // Generate spec records for each unique device found in ARP scan
        foreach ($arpEntries as $entry) {
            $ip = trim($entry['ip_address'] ?? '');
            $mac = strtolower(trim($entry['mac_address'] ?? ''));

            if (empty($ip) || empty($mac) || $mac === '00:00:00:00:00:00') {
                continue;
            }

            if (isset($seenMacs[$mac]) || isset($seenIps[$ip])) {
                continue;
            }

            $seenMacs[$mac] = true;
            $seenIps[$ip] = true;

            $ipLastOctet = last(explode('.', $ip));
            $allSpecsList[] = [
                'Computer' => [
                    'Name' => 'PC-WORKSTATION-'.sprintf('%02d', (int) $ipLastOctet),
                ],
                'Motherboard' => [
                    'Product' => 'Network Device',
                ],
                'CPU' => [
                    'Name' => 'Awaiting Agent Scan',
                    'Cores' => null,
                    'Threads' => null,
                ],
                'RAM' => [],
                'Storage' => null,
                'GPU' => [
                    'Name' => 'N/A',
                ],
                'OperatingSystem' => [
                    'Name' => 'Network Device',
                ],
                'Network' => [
                    'IPv4' => $ip,
                    'MAC' => $mac,
                ],
                'Status' => 'Active Network Device (Run inventory_collector.ps1 for full hardware details)',
            ];
        }

        // Store raw JSON temporarily
        $this->saveScan('computer_specs.json', [
            'timestamp' => $timestamp,
            'source' => $source,
            'data' => $allSpecsList,
        ]);

        return [
            'specs' => $allSpecsList,
            'source' => $source,
            'scanned_at' => $timestamp,
        ];
    }

    /**
     * Get ARP Snapshot from Windows host, with fallback handling.
     */
    public function getARP(): array
    {
        $timestamp = now()->format('Y-m-d H:i:s');
        $rawOutput = '';
        $entries = [];
        $source = 'windows';

        // 1. Try host scanner HTTP service first
        try {
            $request = Http::acceptJson()->timeout(5);
            $token = config('services.host_scanner.token');
            if ($token) {
                $request = $request->withToken($token);
            }
            $response = $request->get($this->getHostScannerUrl().'/arp');

            if ($response->successful()) {
                $rawOutput = $response->json('raw_output', '');
                $entries = $response->json('entries', []);
                $timestamp = $response->json('scanned_at', $timestamp);
                if (empty($entries) && ! empty($rawOutput)) {
                    $entries = $this->parseArpEntries($rawOutput);
                }
                $source = 'windows-service';
            } elseif ($response->status() === 503) {
                return [
                    'error' => 'The Windows host scanner could not retrieve the ARP table.',
                ];
            }
        } catch (\Throwable $e) {
            // Host scanner service unavailable
        }

        // 2. Try powershell.exe arp -a directly from WSL host
        if (empty($rawOutput)) {
            try {
                $process = new Process(['powershell.exe', '-ExecutionPolicy', 'Bypass', '-Command', 'arp -a']);
                $process->setTimeout(10);
                $process->run();

                if ($process->isSuccessful()) {
                    $rawOutput = trim($process->getOutput());
                    if (! empty($rawOutput)) {
                        $entries = $this->parseArpEntries($rawOutput);
                        $source = 'windows-powershell';
                    }
                }
            } catch (\Throwable $e) {
                // Windows execution failed
            }
        }

        // 2.5 Check cached/stored host_arp.txt snapshot if in Docker container
        if (empty($rawOutput) && File::exists(storage_path('app/scans/host_arp.txt'))) {
            try {
                $rawOutput = trim(File::get(storage_path('app/scans/host_arp.txt')));
                if (! empty($rawOutput)) {
                    $entries = $this->parseArpEntries($rawOutput);
                    $source = 'host-arp-snapshot';
                }
            } catch (\Throwable $e) {
                // Ignore read failure
            }
        }

        // 3. Fallback: WSL / Linux ip neighbor or /proc/net/arp
        if (empty($rawOutput)) {
            $source = 'linux-fallback';
            try {
                $process = new Process(['ip', 'neighbor']);
                $process->setTimeout(5);
                $process->run();

                if ($process->isSuccessful() && ! empty(trim($process->getOutput()))) {
                    $rawOutput = trim($process->getOutput());
                    $entries = $this->parseIpNeighborEntries($rawOutput);
                }
            } catch (\Throwable $e) {
                // ip neighbor failed or command missing
            }

            if (empty($rawOutput) && File::exists('/proc/net/arp')) {
                try {
                    $rawOutput = trim(File::get('/proc/net/arp'));
                    if (! empty($rawOutput)) {
                        $entries = $this->parseProcNetArp($rawOutput);
                        $source = 'linux-proc-arp';
                    }
                } catch (\Throwable $e) {
                    // /proc/net/arp read failed
                }
            }
        }

        if (empty($rawOutput)) {
            $rawOutput = 'No ARP entries found.';
        }

        // Deduplicate ARP entries by MAC and IP address
        $uniqueEntries = [];
        $seenMacs = [];
        $seenIps = [];

        foreach ($entries as $entry) {
            $ip = trim($entry['ip_address'] ?? '');
            $mac = strtolower(str_replace('-', ':', trim($entry['mac_address'] ?? '')));

            if (empty($ip) || empty($mac) || $mac === '00:00:00:00:00:00' || $mac === 'ff:ff:ff:ff:ff:ff') {
                continue;
            }

            // Ignore multicast / broadcast addresses (224.x, 239.x, .255, 01:00:5e)
            if (str_starts_with($mac, '01:00:5e') || str_starts_with($ip, '224.') || str_starts_with($ip, '239.') || str_ends_with($ip, '.255')) {
                continue;
            }

            if (isset($seenMacs[$mac]) || isset($seenIps[$ip])) {
                continue;
            }

            $seenMacs[$mac] = true;
            $seenIps[$ip] = true;
            $uniqueEntries[] = [
                'ip_address' => $ip,
                'mac_address' => $mac,
                'type' => $entry['type'] ?? 'dynamic',
            ];
        }

        $entries = $uniqueEntries;

        // Store raw JSON temporarily
        $this->saveScan('arp.json', [
            'timestamp' => $timestamp,
            'source' => $source,
            'data' => [
                'raw_output' => $rawOutput,
                'entries' => $entries,
            ],
        ]);

        return [
            'output' => $rawOutput,
            'entries' => $entries,
            'ran_at' => $timestamp,
            'source' => $source,
        ];
    }

    /**
     * Check if hardware specs payload represents a virtual machine / Docker container.
     */
    protected function isVirtualOrContainer(array $specsData): bool
    {
        $computerName = strtolower(trim($specsData['Computer']['Name'] ?? ''));
        $motherboard = strtolower(trim($specsData['Motherboard']['Product'] ?? ''));

        // Check 12-char hex Docker container IDs (e.g. 1cb3fb046fcc)
        if (preg_match('/^[0-9a-f]{12}$/', $computerName)) {
            return true;
        }

        if (str_contains($computerName, 'wsl') || str_contains($computerName, 'docker')) {
            return true;
        }

        if (str_contains($motherboard, 'virtual') || str_contains($motherboard, 'wsl') || str_contains($motherboard, 'docker') || str_contains($motherboard, 'kvm') || str_contains($motherboard, 'qemu')) {
            return true;
        }

        return false;
    }

    /**
     * Execute a PowerShell script file via powershell.exe.
     */
    protected function runPowershellScript(string $scriptPath): ?array
    {
        try {
            if (File::exists($scriptPath)) {
                $uncPath = $this->getWslWindowsPath($scriptPath);
                if ($uncPath) {
                    return $this->runPowershellScriptByPath($uncPath);
                }

                $scriptContent = File::get($scriptPath);
                $process = new Process(['powershell.exe', '-ExecutionPolicy', 'Bypass', '-Command', $scriptContent]);
                $process->setTimeout(15);
                $process->run();

                if ($process->isSuccessful()) {
                    $output = trim($process->getOutput());
                    $decoded = json_decode($output, true);
                    if (is_array($decoded)) {
                        return $decoded;
                    }
                }
            }
        } catch (\Throwable $e) {
            // Execution failed
        }

        return null;
    }

    /**
     * Execute powershell.exe -ExecutionPolicy Bypass -File <Windows accessible path>.
     */
    protected function runPowershellScriptByPath(string $windowsPath): ?array
    {
        try {
            $process = new Process(['powershell.exe', '-ExecutionPolicy', 'Bypass', '-File', $windowsPath]);
            $process->setTimeout(15);
            $process->run();

            if ($process->isSuccessful()) {
                $output = trim($process->getOutput());
                $decoded = json_decode($output, true);
                if (is_array($decoded)) {
                    return $decoded;
                }
            }
        } catch (\Throwable $e) {
            // Execution failed
        }

        return null;
    }

    /**
     * Convert Linux path to Windows UNC path using wslpath -w.
     */
    protected function getWslWindowsPath(string $linuxPath): ?string
    {
        try {
            $process = new Process(['wslpath', '-w', $linuxPath]);
            $process->run();
            if ($process->isSuccessful()) {
                $unc = trim($process->getOutput());
                if (! empty($unc)) {
                    return $unc;
                }
            }
        } catch (\Throwable $e) {
            // wslpath unavailable
        }

        return null;
    }

    /**
     * Save raw scan data temporarily to storage/app/scans/
     */
    protected function saveScan(string $filename, array $payload): void
    {
        try {
            $directory = storage_path('app/scans');
            if (! File::exists($directory)) {
                File::makeDirectory($directory, 0755, true);
            }

            File::put($directory.'/'.$filename, json_encode($payload, JSON_PRETTY_PRINT));
        } catch (\Throwable $e) {
            // Ignore file save failures during scan
        }
    }

    /**
     * Parse Windows arp -a output into structured entries.
     */
    protected function parseArpEntries(string $rawOutput): array
    {
        $entries = [];
        $lines = explode("\n", $rawOutput);

        foreach ($lines as $line) {
            $line = trim($line);
            if (preg_match('/^(?<ip>\d{1,3}(?:\.\d{1,3}){3})\s+(?<mac>[0-9a-fA-F]{2}(?:[-:][0-9a-fA-F]{2}){5})\s+(?<type>\S+)/', $line, $matches)) {
                $entries[] = [
                    'ip_address' => $matches['ip'],
                    'mac_address' => str_replace('-', ':', strtolower($matches['mac'])),
                    'type' => $matches['type'],
                ];
            }
        }

        return $entries;
    }

    /**
     * Parse Linux ip neighbor output into structured entries.
     */
    protected function parseIpNeighborEntries(string $rawOutput): array
    {
        $entries = [];
        $lines = explode("\n", $rawOutput);

        foreach ($lines as $line) {
            $line = trim($line);
            if (preg_match('/^(?<ip>\d{1,3}(?:\.\d{1,3}){3}).*?lladdr\s+(?<mac>[0-9a-fA-F]{2}(?::[0-9a-fA-F]{2}){5})/', $line, $matches)) {
                $entries[] = [
                    'ip_address' => $matches['ip'],
                    'mac_address' => strtolower($matches['mac']),
                    'type' => 'dynamic',
                ];
            }
        }

        return $entries;
    }

    /**
     * Parse Linux /proc/net/arp output into structured entries.
     */
    protected function parseProcNetArp(string $rawOutput): array
    {
        $entries = [];
        $lines = explode("\n", $rawOutput);

        foreach ($lines as $line) {
            $line = trim($line);
            if (preg_match('/^(?<ip>\d{1,3}(?:\.\d{1,3}){3})\s+\S+\s+\S+\s+(?<mac>[0-9a-fA-F]{2}(?::[0-9a-fA-F]{2}){5})/', $line, $matches)) {
                if ($matches['mac'] !== '00:00:00:00:00:00') {
                    $entries[] = [
                        'ip_address' => $matches['ip'],
                        'mac_address' => strtolower($matches['mac']),
                        'type' => 'dynamic',
                    ];
                }
            }
        }

        return $entries;
    }

    /**
     * Gather Linux system specifications from /proc and environment.
     */
    protected function getLinuxSpecs(): array
    {
        $hostname = gethostname() ?: 'Linux-Host';

        // OS Name
        $osName = 'Linux';
        if (File::exists('/etc/os-release')) {
            $osRelease = File::get('/etc/os-release');
            if (preg_match('/PRETTY_NAME="([^"]+)"/', $osRelease, $m)) {
                $osName = $m[1];
            }
        }

        // CPU Name, Cores, Threads
        $cpuName = 'Generic Processor';
        $cpuCores = 1;
        $cpuThreads = 1;
        if (File::exists('/proc/cpuinfo')) {
            $cpuinfo = File::get('/proc/cpuinfo');
            if (preg_match('/model name\s+:\s+(.+)/i', $cpuinfo, $m)) {
                $cpuName = trim($m[1]);
            }
            $processors = preg_match_all('/^processor\s+:/m', $cpuinfo);
            if ($processors) {
                $cpuThreads = $processors;
                $cpuCores = max(1, (int) round($cpuThreads / 2));
            }
        }

        // RAM Capacity (GB)
        $ramCapacity = 0.0;
        if (File::exists('/proc/meminfo')) {
            $meminfo = File::get('/proc/meminfo');
            if (preg_match('/MemTotal:\s+(\d+)\s+kB/i', $meminfo, $m)) {
                $ramCapacity = round(((float) $m[1]) / (1024 * 1024), 2);
            }
        }

        // Storage Capacity (GB)
        $storageCapacity = 0.0;
        try {
            $dfTotal = disk_total_space('/');
            if ($dfTotal) {
                $storageCapacity = round($dfTotal / (1024 * 1024 * 1024), 2);
            }
        } catch (\Throwable $e) {
            // Ignored
        }

        // Network IP & MAC
        $ip = request()->ip() ?: (gethostbyname($hostname) ?: '127.0.0.1');
        $mac = null;
        if (File::exists('/sys/class/net/eth0/address')) {
            $mac = trim(File::get('/sys/class/net/eth0/address'));
        }

        return [
            'Computer' => [
                'Name' => $hostname,
            ],
            'Motherboard' => [
                'Product' => 'Linux System',
            ],
            'CPU' => [
                'Name' => $cpuName,
                'Cores' => $cpuCores,
                'Threads' => $cpuThreads,
            ],
            'RAM' => [
                [
                    'CapacityGB' => $ramCapacity,
                ],
            ],
            'Storage' => [
                'SizeGB' => $storageCapacity,
            ],
            'GPU' => [
                'Name' => 'N/A',
            ],
            'OperatingSystem' => [
                'Name' => $osName,
            ],
            'Network' => [
                'IPv4' => $ip,
                'MAC' => $mac ?: 'N/A',
            ],
        ];
    }

    /**
     * Resolve the host scanner base URL. If configured to host.docker.internal
     * but we are running in WSL or host.docker.internal is not resolvable,
     * swap it with the dynamic host IP.
     */
    protected function getHostScannerUrl(): string
    {
        $url = config('services.host_scanner.url');

        if (str_contains($url, 'host.docker.internal')) {
            $hostIp = @gethostbyname('host.docker.internal');
            if ($hostIp === 'host.docker.internal') {
                $dynamicIp = $this->getHostIp();
                if ($dynamicIp) {
                    $url = str_replace('host.docker.internal', $dynamicIp, $url);
                }
            }
        }

        return $url;
    }

    /**
     * Retrieve the Windows host IP address from WSL or Docker gateway.
     */
    protected function getHostIp(): ?string
    {
        // 1. Check if running inside WSL
        if (str_contains(strtolower(php_uname('r')), 'microsoft') || str_contains(strtolower(php_uname('v')), 'microsoft')) {
            if (File::exists('/etc/resolv.conf')) {
                $resolv = File::get('/etc/resolv.conf');
                if (preg_match('/nameserver\s+([^\s#]+)/', $resolv, $matches)) {
                    return trim($matches[1]);
                }
            }
        }

        // 2. Try default gateway from routing table (works in both Linux/WSL and Docker containers)
        try {
            $process = new Process(['ip', 'route']);
            $process->run();
            if ($process->isSuccessful()) {
                $output = $process->getOutput();
                if (preg_match('/default via\s+([^\s]+)/', $output, $matches)) {
                    return trim($matches[1]);
                }
            }
        } catch (\Throwable $e) {
            // ip command might be missing
        }

        // 3. Fallback to /proc/net/route if command fails
        if (File::exists('/proc/net/route')) {
            try {
                $lines = explode("\n", File::get('/proc/net/route'));
                foreach ($lines as $line) {
                    $parts = preg_split('/\s+/', trim($line));
                    if (count($parts) >= 3 && $parts[1] === '00000000') { // Default route
                        $hexIp = $parts[2];
                        if (strlen($hexIp) === 8) {
                            // Hex IP is in little endian (e.g. 010013AC -> 172.19.0.1)
                            $octets = str_split($hexIp, 2);
                            $ip = hexdec($octets[3]).'.'.hexdec($octets[2]).'.'.hexdec($octets[1]).'.'.hexdec($octets[0]);

                            return $ip;
                        }
                    }
                }
            } catch (\Throwable $e) {
                // Ignore proc read errors
            }
        }

        return null;
    }
}
