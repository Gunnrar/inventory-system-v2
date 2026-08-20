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
            // Mark an existing computer as pending (gray) so the dashboard
            // reflects that it is being rescanned. New computers are left
            // untouched — the job creates them after a successful scan.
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
