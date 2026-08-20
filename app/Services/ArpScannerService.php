<?php

namespace App\Services;

use App\Services\Arp\ArpOutputParser;
use App\Services\Arp\HttpArpFetcher;
use App\Services\Arp\RoutedSubnetDiscoverer;
use App\Services\Arp\SshArpFetcher;
use Exception;

/**
 * Orchestrates a Full Scan.
 *
 * Full Scan derives its target list exclusively from the subnets configured in
 * the `routed_subnets` table (the database is the source of truth). The scanner
 * host's own directly-connected subnet(s) are NEVER promoted to scan targets
 * merely because they appear in `arp -a` — this keeps Full Scan portable when
 * the application runs on a server whose local network is unrelated to the
 * inventoried networks.
 *
 * ARP (`arp -a`) remains an available *discovery mechanism* for hosts that are
 * already within a configured subnet, but it is not used for target selection.
 */
class ArpScannerService
{
    public function __construct(
        protected HttpArpFetcher $httpFetcher,
        protected SshArpFetcher $sshFetcher,
        protected ArpOutputParser $parser,
        protected ComputerStatusResolver $statusResolver,
    ) {}

    /**
     * @return array{output: string, entries: array<int, array<string, mixed>>, ran_at: string, source: string, scan_scope: array<string, mixed>, no_targets?: bool, message?: string}
     */
    public function getArpTable(): array
    {
        $timestamp = now()->format('Y-m-d H:i:s');

        // The scan target list comes ONLY from the database-configured subnets
        // (each with its own configured max_host). The scanner host's local
        // subnet is deliberately excluded — Full Scan must not invent targets
        // from the machine it happens to run on.
        $discoverer = app(RoutedSubnetDiscoverer::class);
        $configuredRanges = array_values(array_map(
            fn (array $subnet): array => [
                'subnet' => $this->statusResolver->normalizeSubnetPrefix($subnet['subnet']),
                'max_host' => (int) $subnet['max_host'],
            ],
            $discoverer->configuredSubnets()
        ));
        $configuredSubnets = array_values(array_unique(array_map(
            fn (array $subnet): string => $subnet['subnet'],
            $configuredRanges
        )));

        // Full Scan requires at least one enabled configured subnet to act on.
        // If there are none, there is nothing to scan: stop here WITHOUT invoking
        // the expensive discovery mechanisms (HTTP/SSH ARP fetch + routed-subnet
        // probes) and WITHOUT producing entries for SyncArpEntriesAction to mark
        // as pending/failed. This is distinct from "subnets configured but the
        // scanner host is unreachable" (handled below), where a scan scope DOES
        // exist and discovery should still be attempted.
        if (empty($configuredRanges)) {
            return [
                'output' => '',
                'entries' => [],
                'ran_at' => $timestamp,
                'source' => 'none',
                'scan_scope' => [
                    'type' => 'full',
                    'subnets' => [],
                    'ranges' => [],
                ],
                'no_targets' => true,
                'message' => 'No enabled subnets are configured for scanning.',
            ];
        }

        // Direct ARP (arp -a) is a discovery mechanism, not a target list. It is
        // frequently unavailable on routed/production servers, so a failure here
        // must not abort the Full Scan — routed-subnet discovery continues below.
        $arpResult = $this->fetchDirectArpEntries($timestamp);

        // Probe every DB-configured subnet (ping sweep + TCP/22 fallback). This
        // is independent of direct ARP and may also be unreachable; treat that
        // as "nothing discovered here" rather than failing the whole scan.
        $routedEntries = $this->safeRoutedDiscovery();

        $merged = array_merge($arpResult['entries'], $routedEntries);

        // Deduplicate by ip|mac (mac may be '' for routed IP-only entries).
        $seen = [];
        $deduped = [];
        foreach ($merged as $entry) {
            $key = ($entry['ip_address'] ?? '').'|'.($entry['mac_address'] ?? '');
            if (isset($seen[$key])) {
                continue;
            }
            $seen[$key] = true;
            $deduped[] = $entry;
        }

        return [
            'output' => $arpResult['output'],
            'entries' => $deduped,
            'ran_at' => $timestamp,
            'source' => $arpResult['source'].'+routed',
            'scan_scope' => [
                'type' => 'full',
                'subnets' => $configuredSubnets,
                'ranges' => $configuredRanges,
            ],
        ];
    }

    /**
     * Retrieve the direct ARP table, returning an empty result when the scanner
     * host cannot be reached or `arp -a` is unavailable (instead of throwing,
     * which would abort the entire Full Scan).
     */
    protected function fetchDirectArpEntries(string $timestamp): array
    {
        try {
            return $this->httpFetcher->fetch($timestamp)
                ?? $this->sshFetcher->fetch($timestamp);
        } catch (Exception $e) {
            logger()->warning('ARP: direct ARP discovery unavailable; continuing with routed-subnet discovery only', [
                'error' => $e->getMessage(),
            ]);

            return [
                'output' => '',
                'entries' => [],
                'ran_at' => $timestamp,
                'source' => 'none',
            ];
        }
    }

    /**
     * Discover hosts on every configured routed subnet. Returns an empty list
     * if the scanner host cannot be reached, so a single unreachable host never
     * fails the whole scan.
     */
    protected function safeRoutedDiscovery(): array
    {
        try {
            return app(RoutedSubnetDiscoverer::class)->discover();
        } catch (Exception $e) {
            logger()->warning('ARP: routed-subnet discovery unavailable; continuing with available results only', [
                'error' => $e->getMessage(),
            ]);

            return [];
        }
    }

    /**
     * Kept for backward compatibility — some callers/tests may parse raw
     * output directly without going through a fetch.
     */
    public function parseArpEntries(string $rawOutput, ?string $targetInterface = null): array
    {
        return $this->parser->parse($rawOutput, $targetInterface);
    }
}
