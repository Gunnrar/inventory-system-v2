<?php

namespace App\Http\Controllers;

use App\Jobs\GetComputerSpecsJob;
use App\Models\Computer;
use App\Services\ArpScannerService;
use Exception;
use Illuminate\Http\JsonResponse;

class ArpController extends Controller
{
    public function __construct(
        protected ArpScannerService $arpScannerService
    ) {}

    /** Proxy ARP data collected by the scanner service. */
    public function index(): JsonResponse
    {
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

        $this->syncArpEntries($result['entries']);

        return response()->json($result);
    }

    /**
     * Sync discovered ARP table entries with Computer records and dispatch spec jobs.
     *
     * @param  array<int, array<string, mixed>>  $entries
     */
    protected function syncArpEntries(array $entries): int
    {
        $seenPairs = [];
        $synced = 0;

        foreach ($entries as $entry) {
            $normalized = $this->normalizeArpEntry($entry);

            if ($normalized === null) {
                continue;
            }

            $pairKey = $normalized['ip'].'|'.$normalized['mac'];

            if (isset($seenPairs[$pairKey])) {
                continue;
            }
            $seenPairs[$pairKey] = true;

            $this->upsertComputerFromArpEntry($normalized['ip'], $normalized['mac']);

            GetComputerSpecsJob::dispatch($normalized['ip'], $normalized['mac']);

            $synced++;
        }

        return $synced;
    }

    /**
     * @param  array<string, mixed>  $entry
     * @return array{ip: string, mac: string}|null
     */
    protected function normalizeArpEntry(array $entry): ?array
    {
        $ip = trim($entry['ip_address'] ?? '');
        $mac = str_replace('-', ':', strtolower(trim($entry['mac_address'] ?? '')));

        if (empty($ip) || empty($mac) || in_array($mac, ['00:00:00:00:00:00', 'ff:ff:ff:ff:ff:ff'], true) || str_starts_with($mac, '01:00:5e')) {
            return null;
        }

        return ['ip' => $ip, 'mac' => $mac];
    }

    protected function upsertComputerFromArpEntry(string $ip, string $mac): Computer
    {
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

            if (! empty($updates) || empty($existing->name) || str_starts_with($existing->name, 'PC-WORKSTATION')) {
                $lastOctet = (int) last(explode('.', $ip));
                $updates['name'] = 'PC-WORKSTATION-'.sprintf('%02d', $lastOctet);
            }

            if (! empty($updates)) {
                $existing->update($updates);
            }

            return $existing;
        }

        $lastOctet = (int) last(explode('.', $ip));

        return Computer::create([
            'mac_address' => $mac,
            'ip_address' => $ip,
            'name' => 'PC-WORKSTATION-'.sprintf('%02d', $lastOctet),
        ]);
    }
}
