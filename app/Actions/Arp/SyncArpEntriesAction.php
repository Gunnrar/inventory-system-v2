<?php

namespace App\Actions\Arp;

use App\Jobs\GetComputerSpecsJob;
use App\Models\Computer;
use App\Services\ComputerStatusResolver;

class SyncArpEntriesAction
{
    public function __construct(
        protected NormalizeArpEntryAction $normalizeArpEntry,
        protected ComputerStatusResolver $statusResolver,
    ) {}

    /**
     * Mark existing computers as pending and dispatch a GetComputerSpecsJob
     * for each valid, unique ARP entry that falls inside the scan scope.
     *
     * In-scope existing computers not present in discovery are marked failed.
     * Devices outside the current scan scope are left completely untouched.
     *
     * @param  array<int, array<string, mixed>>  $entries
     * @param  array<string, mixed>  $scanScope
     * @return int Number of jobs dispatched
     */
    public function execute(array $entries, array $scanScope = []): int
    {
        $seenPairs = [];
        $dispatched = 0;
        $scopeRanges = $this->statusResolver->scopeRanges($scanScope);
        $scopeLimited = ! empty($scopeRanges) || ! empty($this->statusResolver->scopeSubnets($scanScope));

        // Prioritize normal ARP entries before routed-subnet entries
        $normalEntries = [];
        $routedEntries = [];

        foreach ($entries as $entry) {
            if (! empty($entry['_is_routed'])) {
                $routedEntries[] = $entry;
            } else {
                $normalEntries[] = $entry;
            }
        }

        $orderedEntries = array_merge($normalEntries, $routedEntries);

        foreach ($orderedEntries as $entry) {
            // Routed-subnet entries (tagged by RoutedSubnetDiscoverer) may
            // legitimately have no MAC because ARP cannot resolve across a
            // router. Allow those through; traditional ARP entries always
            // require a MAC.
            $isRouted = ! empty($entry['_is_routed']);
            $normalized = $this->normalizeArpEntry->execute($entry, ! $isRouted);

            if ($normalized === null) {
                continue;
            }

            if ($scopeLimited && ! $this->statusResolver->isInScope($normalized['ip'], $scanScope)) {
                continue;
            }

            $pairKey = $normalized['ip'].'|'.$normalized['mac'];

            if (isset($seenPairs[$pairKey])) {
                continue;
            }
            $seenPairs[$pairKey] = true;

            // Mark existing computer as pending during scan
            $this->markExistingAsPending($normalized['ip'], $normalized['mac']);

            GetComputerSpecsJob::dispatch($normalized['ip'], $normalized['mac']);

            $dispatched++;
        }

        // Mark existing computers that were inside scan scope but not discovered as failed
        $this->syncMissingInScopeComputers($entries, $scanScope);

        return $dispatched;
    }

    /**
     * For all existing computers in the database:
     * - If outside current scan scope: preserve existing state (do not modify).
     * - If inside current scan scope: if not discovered, mark scan_status as 'failed'.
     *
     * @param  array<int, array<string, mixed>>  $entries
     * @param  array<string, mixed>  $scanScope
     */
    protected function syncMissingInScopeComputers(array $entries, array $scanScope): void
    {
        if (empty($scanScope)) {
            return;
        }

        $ranges = $this->statusResolver->scopeRanges($scanScope);
        $subnets = $this->statusResolver->scopeSubnets($scanScope);

        if (empty($ranges) && empty($subnets)) {
            return;
        }

        Computer::all()->each(function (Computer $computer) use ($entries, $scanScope) {
            $ip = trim((string) ($computer->ip_address ?? ''));
            if ($ip === '') {
                return;
            }

            // Only act on computers that were actually part of the current scan scope
            if (! $this->statusResolver->isInScope($ip, $scanScope)) {
                return;
            }

            // Was it discovered in this scan?
            if (! $this->statusResolver->isDiscovered($ip, $computer->mac_address, $entries)) {
                $computer->update(['scan_status' => 'failed']);
            }
        });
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
