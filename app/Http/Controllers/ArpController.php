<?php

namespace App\Http\Controllers;

use App\Models\Computer;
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

        // Parse and store ARP results directly into the computers table
        $entries    = $result['entries'];
        $seenPairs  = [];

        foreach ($entries as $entry) {
            $ip  = trim($entry['ip_address'] ?? '');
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

            $ipLastOctet  = last(explode('.', $ip));
            $computerName = 'PC-WORKSTATION-'.sprintf('%02d', (int) $ipLastOctet);

            // Upsert into computers — preserve existing name if already set
            $existing = Computer::where('mac_address', $mac)->first()
                ?? Computer::where('ip_address', $ip)->first();

            if ($existing) {
                $updates = [];
                if ($existing->mac_address !== $mac) {
                    $updates['mac_address'] = $mac;
                }
                if ($existing->ip_address !== $ip) {
                    $updates['ip_address'] = $ip;
                }
                // Only overwrite name if it's still a placeholder
                if (! empty($updates) || empty($existing->name) || str_starts_with($existing->name, 'PC-WORKSTATION')) {
                    $updates['name'] = $computerName;
                }
                if (! empty($updates)) {
                    $existing->update($updates);
                }
            } else {
                Computer::create([
                    'mac_address' => $mac,
                    'ip_address'  => $ip,
                    'name'        => $computerName,
                ]);
            }
        }

        return response()->json($result);
    }
}
