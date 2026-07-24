<?php

namespace App\Http\Controllers;

use App\Models\ComputerSpec;
use App\Services\ArpScannerService;
use Exception;
use Illuminate\Http\JsonResponse;

class ArpController extends Controller
{
    public function __construct(
        protected ArpScannerService $arpScannerService,
    ) {}

    /** Proxy ARP data collected by the scanner service. */
    public function index(): JsonResponse
    {
        $result = null;

        // ── SSH into Windows host, run arp -a natively ─────────────────────
        // Pure PHP (phpseclib3) — no .ps1 files, no scheduler, no WSL ARP trap.
        try {
            $result = $this->arpScannerService->getArpTable();
        } catch (Exception $e) {
            logger()->warning('ARP: scanner failed', [
                'error' => $e->getMessage(),
            ]);
        }

        // Parse and store ARP results into the database
        $entries = $result['entries'] ?? [];

        foreach ($entries as $entry) {
            $ip = trim($entry['ip_address'] ?? '');
            $mac = strtolower(trim($entry['mac_address'] ?? ''));

            if (empty($ip) || empty($mac) || $mac === '00:00:00:00:00:00') {
                continue;
            }

            // Check if MAC or IP already exists
            $existing = ComputerSpec::where('mac_address', $mac)->first();

            if (! $existing) {
                $existing = ComputerSpec::where('ip_address', $ip)->first();
            }

            if ($existing) {
                // If it exists, update IP or MAC if they changed, but do not downgrade details
                $updates = [];

                if ($existing->mac_address !== $mac) {
                    $updates['mac_address'] = $mac;
                }

                if ($existing->ip_address !== $ip) {
                    $updates['ip_address'] = $ip;
                }

                if (! empty($updates)) {
                    $existing->update($updates);
                }

                continue;
            }

            // Create a new placeholder record if it doesn't exist
            $ipLastOctet = last(explode('.', $ip));

            ComputerSpec::create([
                'computer_name' => 'PC-WORKSTATION-'.sprintf('%02d', (int) $ipLastOctet),
                'username' => 'System User',
                'department' => 'IT',
                'ip_address' => $ip,
                'mac_address' => $mac,
                'os_name' => 'Network Device',
                'cpu_name' => 'Awaiting Agent Scan',
                'cpu_cores' => null,
                'cpu_threads' => null,
                'ram_capacity' => 0.0,
                'gpu_name' => 'N/A',
                'storage_capacity' => 0.0,
                'raw_json' => [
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
                ],
            ]);
        }

        return response()->json($result);
    }
}
