<?php

namespace App\Http\Controllers;

use App\Models\Computer;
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

        // ── Retrieve ARP table (HTTP preferred, SSH fallback) ───────────────
        try {
            $result = $this->arpScannerService->getArpTable();
        } catch (Exception $e) {
            logger()->warning('ARP: scanner failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => $e->getMessage(),
            ], $e->getCode() >= 400 ? $e->getCode() : 503);
        }

        // Parse and store ARP results into the database
        $entries = $result['entries'];
        $seenPairs = [];

        foreach ($entries as $entry) {
            $ip = trim($entry['ip_address'] ?? '');
            $mac = str_replace('-', ':', strtolower(trim($entry['mac_address'] ?? '')));

            if (empty($ip) || empty($mac) || $mac === '00:00:00:00:00:00' || $mac === 'ff:ff:ff:ff:ff:ff' || str_starts_with($mac, '01:00:5e')) {
                continue;
            }

            // Skip duplicate (ip, mac) pairs within same scan
            $pairKey = $ip.'|'.$mac;
            if (isset($seenPairs[$pairKey])) {
                continue;
            }
            $seenPairs[$pairKey] = true;

            // Check if MAC or IP already exists (handle both dash and colon formats)
            $macWithDashes = str_replace(':', '-', $mac);
            $existing = ComputerSpec::where('mac_address', $mac)
                ->orWhere('mac_address', $macWithDashes)
                ->first();

            if (! $existing) {
                $existing = ComputerSpec::where('ip_address', $ip)->first();
            }

            if ($existing) {
                // If it exists, update IP or MAC if they changed, preserving other fields
                $updates = [];

                if ($existing->mac_address !== $mac) {
                    $updates['mac_address'] = $mac;
                }

                if ($existing->ip_address !== $ip) {
                    $updates['ip_address'] = $ip;
                }

                // Only fill in placeholder values if they are currently empty/placeholder
                $currentName = $existing->computer_name;
                $currentCpu = $existing->cpu_name;
                $currentOs = $existing->os_name;

                if (empty($currentName) || str_starts_with($currentName, 'PC-WORKSTATION')) {
                    $updates['computer_name'] = 'PC-WORKSTATION-'.sprintf('%02d', (int) last(explode('.', $ip)));
                }

                if (empty($currentCpu) || $currentCpu === 'Awaiting Agent Scan') {
                    $updates['cpu_name'] = $currentCpu;
                }

                if (empty($currentOs) || $currentOs === 'Network Device') {
                    $updates['os_name'] = $currentOs;
                }

                if (! empty($updates)) {
                    $existing->update($updates);
                }

                continue;
            }

            $ipLastOctet = last(explode('.', $ip));

            // Also sync to computers table
            Computer::updateOrCreate(
                ['mac_address' => $mac],
                [
                    'ip_address' => $ip,
                    'computer_name' => 'PC-WORKSTATION-'.sprintf('%02d', (int) $ipLastOctet),
                ]
            );

            // Create a new placeholder record if it doesn't exist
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
