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
     * Whitelisted computers (is_whitelisted = true, meaning they've
     * returned specs successfully at least once) are dispatched before
     * non-whitelisted ones. This is a pure ordering change — every
     * in-scope, non-suppressed IP is still dispatched, whitelisted ones
     * just get queued first so known-good machines report back sooner.
     * The existing normal-before-routed priority is preserved within each
     * whitelist group.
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
        $dispatched = 0;
        $scopeRanges = $this->statusResolver->scopeRanges($scanScope);
        $scopeLimited = ! empty($scopeRanges) || ! empty($this->statusResolver->scopeSubnets($scanScope));

        // Mark existing, in-scope, non-suppressed computers as pending so
        // the dashboard immediately reflects that a rescan is in progress.
        // Out-of-scope computers must be left completely untouched (see
        // syncMissingInScopeComputers()'s contract below), so this can't
        // be a blanket update once a scope is active.
        $pendingQuery = Computer::query()
            ->whereNotIn('scan_status', ['not_a_computer', 'excluded']);

        if ($scopeLimited) {
            $pendingQuery->get()->each(function (Computer $computer) use ($scanScope) {
                $ip = trim((string) ($computer->ip_address ?? ''));
                if ($ip !== '' && $this->statusResolver->isInScope($ip, $scanScope)) {
                    $computer->update(['scan_status' => 'pending']);
                }
            });
        } else {
            $pendingQuery->update(['scan_status' => 'pending']);
        }

        // Normalize + dedupe every entry up front, dropping anything
        // invalid or out of scope, before any DB lookups happen.
        $seenPairs = [];
        $normalizedEntries = [];

        // Collect every distinct in-scope host discovered this scan so existing
        // computers can be marked 'pending' with a single bulk query instead of
        // an N+1 set of lookups/updates per host.
        $pendingIps = [];
        $pendingMacs = [];

        // Routed-subnet entries (tagged by RoutedSubnetDiscoverer) may
        // legitimately have no MAC because ARP cannot resolve across a
        // router. Allow those through; traditional ARP entries always
        // require a MAC.
        foreach ($entries as $entry) {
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

            // Track the host so we can bulk-mark existing computers as pending
            // in one update after the loop (avoids per-host N+1 queries).
            if ($normalized['ip'] !== '') {
                $pendingIps[] = $normalized['ip'];
            }
            if ($normalized['mac'] !== '') {
                $pendingMacs[] = $normalized['mac'];
            }
            $normalized['_is_routed'] = $isRouted;
            $normalizedEntries[] = $normalized;
        }

        if (empty($normalizedEntries)) {
            $this->syncMissingInScopeComputers($entries, $scanScope);

            return $dispatched;
        }

        // Batch-load every relevant computer in one query instead of one
        // lookup per entry, keyed by both mac and ip for fast matching.
        $ips = array_column($normalizedEntries, 'ip');
        $macs = array_filter(array_column($normalizedEntries, 'mac'));

        $computers = Computer::query()
            ->where(function ($query) use ($ips, $macs) {
                $query->whereIn('ip_address', $ips);
                if (! empty($macs)) {
                    $query->orWhereIn('mac_address', $macs);
                }
            })
            ->get();

        $byMac = $computers->keyBy('mac_address');
        $byIp = $computers->keyBy('ip_address');

        $findComputer = function (string $ip, string $mac) use ($byMac, $byIp) {
            if ($mac !== '' && $byMac->has($mac)) {
                return $byMac->get($mac);
            }

            return $byIp->get($ip);
        };

        // Sort into: whitelisted-normal, whitelisted-routed,
        // non-whitelisted-normal, non-whitelisted-routed. Suppressed
        // entries (not_a_computer / excluded) are dropped here.
        $whitelistedNormal = [];
        $whitelistedRouted = [];
        $otherNormal = [];
        $otherRouted = [];

        foreach ($normalizedEntries as $normalized) {
            $computer = $findComputer($normalized['ip'], $normalized['mac']);

            if ($computer && in_array($computer->scan_status, ['not_a_computer', 'excluded'], true)) {
                continue;
            }

            $isWhitelisted = $computer !== null && $computer->is_whitelisted;
            $isRouted = $normalized['_is_routed'];

            if ($isWhitelisted && ! $isRouted) {
                $whitelistedNormal[] = $normalized;
            } elseif ($isWhitelisted) {
                $whitelistedRouted[] = $normalized;
            } elseif (! $isRouted) {
                $otherNormal[] = $normalized;
            } else {
                $otherRouted[] = $normalized;
            }
        }

        $orderedEntries = array_merge($whitelistedNormal, $whitelistedRouted, $otherNormal, $otherRouted);

        foreach ($orderedEntries as $normalized) {
            GetComputerSpecsJob::dispatch($normalized['ip'], $normalized['mac']);

            $dispatched++;
        }

        // Mark existing computers as pending in a single bulk update, then mark
        // in-scope computers that were not discovered this scan as failed.
        $this->markExistingComputersAsPending($pendingIps, $pendingMacs);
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

        // Precompute the discovered IPs/MACs into hash sets so the per-computer
        // check below is O(1) instead of an O(entries) scan for every computer.
        $discoveredIps = [];
        $discoveredMacs = [];
        foreach ($entries as $entry) {
            $ip = trim((string) ($entry['ip_address'] ?? ''));
            if ($ip !== '') {
                $discoveredIps[$ip] = true;
            }

            $mac = $this->statusResolver->normalizeMac($entry['mac_address'] ?? null);
            if ($mac !== '' && $mac !== '00:00:00:00:00:00') {
                $discoveredMacs[$mac] = true;
            }
        }

        // Load all computers once, resolve which in-scope ones were not
        // discovered, and fail them all with a single bulk update.
        $idsToFail = [];
        foreach (Computer::query()->get(['id', 'ip_address', 'mac_address']) as $computer) {
            $ip = trim((string) ($computer->ip_address ?? ''));
            if ($ip === '') {
                continue;
            }

            // Only act on computers that were actually part of the current scan scope
            if (! $this->statusResolver->isInScope($ip, $scanScope)) {
                continue;
            }

            // Was it discovered in this scan?
            if ($this->wasDiscovered($ip, $computer->mac_address, $discoveredIps, $discoveredMacs)) {
                continue;
            }

            $idsToFail[] = $computer->id;
        }

        if (! empty($idsToFail)) {
            Computer::whereIn('id', $idsToFail)->update(['scan_status' => 'failed']);
        }
    }

    /**
     * O(1) membership check against the discovered-IP/MAC hash sets built from
     * this scan's entries.
     *
     * @param  array<string, true>  $discoveredIps
     * @param  array<string, true>  $discoveredMacs
     */
    protected function wasDiscovered(
        string $ip,
        ?string $mac,
        array $discoveredIps,
        array $discoveredMacs
    ): bool {
        if (isset($discoveredIps[$ip])) {
            return true;
        }

        $normalizedMac = $this->statusResolver->normalizeMac($mac);

        return $normalizedMac !== ''
            && $normalizedMac !== '00:00:00:00:00:00'
            && isset($discoveredMacs[$normalizedMac]);
    }

    /**
     * Mark the stored computers that match any discovered host as 'pending' with
     * a single bulk UPDATE (mirrors the original fast behaviour) so the
     * dashboard shows them as scanning without an N+1 per-host query.
     *
     * @param  array<int, string>  $ips
     * @param  array<int, string>  $macs
     */
    protected function markExistingComputersAsPending(array $ips, array $macs): void
    {
        if (empty($ips) && empty($macs)) {
            return;
        }

        $query = Computer::query();

        if (! empty($macs)) {
            $query->whereIn('mac_address', array_values(array_unique($macs)));
        }

        if (! empty($ips)) {
            $query->orWhereIn('ip_address', array_values(array_unique($ips)));
        }

        $query->update(['scan_status' => 'pending']);
    }
}
