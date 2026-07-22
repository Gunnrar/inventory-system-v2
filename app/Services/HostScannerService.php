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
            $url = config('services.host_scanner.url') . '/specs';
            $token = config('services.host_scanner.token');
            $request = Http::acceptJson()->timeout(5);
            if ($token) {
                $request = $request->withToken($token);
            }
            $response = $request->get($url);

            if ($response->successful()) {
                $decoded = $response->json();
                if (is_array($decoded) && !$this->isVirtualOrContainer($decoded)) {
                    $specsData = $decoded;
                    $source = 'windows-service';
                }
            }
        } catch (\Throwable $e) {
            // Host HTTP scanner service unavailable
        }

        // 2. Try Windows PowerShell directly via UNC path if running in WSL host environment
        if (is_null($specsData)) {
            $specsData = $this->runPowershellScript($scriptPath);
            if ($specsData && !$this->isVirtualOrContainer($specsData)) {
                $source = 'windows-powershell';
            } else {
                $specsData = null;
            }
        }

        // 3. Fallback: convert path to Windows UNC via wslpath -w and call powershell.exe
        if (is_null($specsData)) {
            $uncPath = $this->getWslWindowsPath($scriptPath);
            if ($uncPath) {
                $specsData = $this->runPowershellScriptByPath($uncPath);
                if ($specsData && !$this->isVirtualOrContainer($specsData)) {
                    $source = 'wsl-powershell-unc';
                } else {
                    $specsData = null;
                }
            }
        }

        if (is_null($specsData)) {
            return [
                'error' => 'Unable to retrieve Windows host computer specifications. Ensure HostScanner service or powershell.exe is running on the host.',
            ];
        }

        // Store raw JSON temporarily
        $this->saveScan('computer_specs.json', [
            'timestamp' => $timestamp,
            'source' => $source,
            'data' => $specsData,
        ]);

        return $specsData;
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
            $response = $request->get(config('services.host_scanner.url') . '/arp');

            if ($response->successful()) {
                $rawOutput = $response->json('raw_output', '');
                $entries = $response->json('entries', []);
                $source = 'windows-service';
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
                    if (!empty($rawOutput)) {
                        $entries = $this->parseArpEntries($rawOutput);
                        $source = 'windows-powershell';
                    }
                }
            } catch (\Throwable $e) {
                // Windows execution failed
            }
        }

        // 3. Fallback: WSL / Linux ip neighbor
        if (empty($rawOutput)) {
            $source = 'wsl-fallback';
            try {
                $process = new Process(['ip', 'neighbor']);
                $process->setTimeout(5);
                $process->run();

                if ($process->isSuccessful()) {
                    $rawOutput = trim($process->getOutput());
                    $entries = $this->parseIpNeighborEntries($rawOutput);
                }
            } catch (\Throwable $e) {
                $rawOutput = 'No ARP entries found.';
            }
        }

        if (empty($rawOutput)) {
            $rawOutput = 'No ARP entries found.';
        }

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
                if (!empty($unc)) {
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
            if (!File::exists($directory)) {
                File::makeDirectory($directory, 0755, true);
            }

            File::put($directory . '/' . $filename, json_encode($payload, JSON_PRETTY_PRINT));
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
}
