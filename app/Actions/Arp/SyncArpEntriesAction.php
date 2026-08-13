<?php

namespace App\Actions\Arp;

use App\Jobs\GetComputerSpecsJob;
use App\Models\Computer;

class SyncArpEntriesAction
{
    public function __construct(
        protected NormalizeArpEntryAction $normalizeArpEntry,
    ) {}

    /**
     * Mark existing computers as pending and dispatch a GetComputerSpecsJob
     * for each valid, unique ARP entry.
     *
     * Existing computers are set to 'pending' (gray on the dashboard) so they
     * show as being scanned. New computers are NOT created here — the job
     * creates the record only when the scan succeeds.
     *
     * @param  array<int, array<string, mixed>>  $entries
     * @return int Number of jobs dispatched
     */
    public function execute(array $entries): int
    {
        $seenPairs = [];
        $dispatched = 0;
        $foundIps = [];
        $foundMacs = [];

        // Mark all existing computers as pending so the dashboard immediately
        // reflects that a rescan is in progress.
        Computer::query()->update(['scan_status' => 'pending']);

        foreach ($entries as $entry) {
            // Routed-subnet entries (tagged by RoutedSubnetDiscoverer) may
            // legitimately have no MAC because ARP cannot resolve across a
            // router. Allow those through; traditional ARP entries always
            // require a MAC.
            $isRouted = ! empty($entry['_is_routed']);
            $normalized = $this->normalizeArpEntry->execute($entry, ! $isRouted);

            if ($normalized === null) {
                continue;
            }

            $pairKey = $normalized['ip'].'|'.$normalized['mac'];

            if (isset($seenPairs[$pairKey])) {
                continue;
            }
            $seenPairs[$pairKey] = true;

            // Mark an existing computer as pending (gray) so the dashboard
            // reflects that it is being rescanned. New computers are left
            // untouched — the job creates them after a successful scan.
            $this->markExistingAsPending($normalized['ip'], $normalized['mac']);

            // Track discovered IPs/MACs so we can mark absent devices as failed
            $foundIps[] = $normalized['ip'];
            $foundMacs[] = $normalized['mac'];

            GetComputerSpecsJob::dispatch($normalized['ip'], $normalized['mac']);

            $dispatched++;
        }

        // Dispatch scans for existing computers that were not present in
        // the ARP table by using their stored IP/MAC so unreachable
        // devices are still attempted and will be marked 'failed' by
        // the job's `failed()` handler if they cannot be reached.
        $query = Computer::query();

        if (! empty($foundIps)) {
            $query->whereNotIn('ip_address', array_values(array_unique($foundIps)));
        }

        if (! empty($foundMacs)) {
            $query->whereNotIn('mac_address', array_values(array_unique($foundMacs)));
        }

        $remaining = $query->get();

        foreach ($remaining as $computer) {
            // Only dispatch if we have an IP or MAC to try
            if (empty($computer->ip_address) && empty($computer->mac_address)) {
                continue;
            }

            GetComputerSpecsJob::dispatch($computer->ip_address ?? '', $computer->mac_address ?? '');
            $dispatched++;
        }

        return $dispatched;
    }

    /**
     * Mark existing computers that were not present in the latest ARP
     * table as 'failed' so offline / fake seeded devices no longer
     * appear as successfully scanned.
     */
    protected function markMissingAsFailed(array $foundIps, array $foundMacs): void
    {
        // If nothing was found, avoid marking everything as failed
        if (empty($foundIps) && empty($foundMacs)) {
            return;
        }

        $query = Computer::query();

        if (! empty($foundIps) && ! empty($foundMacs)) {
            $candidates = $query->whereNotIn('ip_address', array_values($foundIps))
                ->whereNotIn('mac_address', array_values($foundMacs))
                ->get();
        } elseif (! empty($foundIps)) {
            $candidates = $query->whereNotIn('ip_address', array_values($foundIps))->get();
        } else {
            $candidates = $query->whereNotIn('mac_address', array_values($foundMacs))->get();
        }

        foreach ($candidates as $computer) {
            $computer->update(['scan_status' => 'failed']);
        }
    }

    /**
     * If a Computer already exists for the given IP or MAC, set its
     * scan_status to 'pending' so the dashboard shows it as scanning.
     */
    protected function markExistingAsPending(string $ip, string $mac): void
    {
        $computer = Computer::where('mac_address', $mac)->first()
            ?? Computer::where('ip_address', $ip)->first();

        if ($computer) {
            $computer->update(['scan_status' => 'pending']);
        }
    }
}
