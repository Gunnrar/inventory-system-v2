<?php

namespace App\Services;

use App\Services\Arp\ArpOutputParser;
use App\Services\Arp\HttpArpFetcher;
use App\Services\Arp\RoutedSubnetDiscoverer;
use App\Services\Arp\SshArpFetcher;
use Exception;

/**
 * Retrieve the Windows host ARP table via HTTP scanner endpoint (preferred)
 * or SSH fallback.
 *
 * Primary path: HTTP call to host scanner service on the Windows host.
 * Fallback:    Direct SSH + PowerShell if HTTP endpoint is unavailable.
 */
class ArpScannerService
{
    /**
     * Retrieve ARP table from the Windows host.
     *
     * Tries HTTP scanner first, then falls back to SSH.
     *
     * @return array{output: string, entries: array, ran_at: string, source: string, scan_scope: array<string, mixed>|null}
     *
     * @throws Exception On connection failure, authentication error, or empty result.
     */
    public function __construct(
        protected HttpArpFetcher $httpFetcher,
        protected SshArpFetcher $sshFetcher,
        protected ArpOutputParser $parser,
        protected ComputerStatusResolver $statusResolver,
    ) {}

    /**
     * @return array{output: string, entries: array, ran_at: string, source: string, scan_scope: array<string, mixed>|null}
     *
     * @throws Exception On connection failure, authentication error, or empty result.
     */
    public function getArpTable(): array
    {
        $timestamp = now()->format('Y-m-d H:i:s');

        // Prefer HTTP scanner first, fall back to SSH for directly-connected
        // subnets (e.g. 192.168.150.x). Routed subnets (e.g. 192.168.10.x)
        // cannot appear in ARP at all, so we actively discover them via the
        // RoutedSubnetDiscoverer and merge the results.
        $arpResult = $this->httpFetcher->fetch($timestamp) ?? $this->sshFetcher->fetch($timestamp);

        $routedEntries = app(RoutedSubnetDiscoverer::class)->discover();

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
        $directSubnets = array_values(array_unique(array_filter(array_map(
            fn (array $entry): string => $this->statusResolver->normalizeSubnetPrefix($entry['ip_address'] ?? ''),
            $arpResult['entries']
        ))));
        $directRanges = array_map(
            fn (string $subnet): array => ['subnet' => $subnet, 'max_host' => 255],
            $directSubnets
        );

        // Direct ARP subnets get max_host = 255 (Rule 4, 8)
        $rangeLookup = [];
        foreach ($directRanges as $range) {
            $rangeLookup[$range['subnet']] = $range;
        }
        // Configured routed subnets get configured max_host unless already covered by direct ARP
        foreach ($configuredRanges as $range) {
            $subnet = $range['subnet'];
            if (! isset($rangeLookup[$subnet])) {
                $rangeLookup[$subnet] = $range;
            }
        }

        return [
            'output' => $arpResult['output'],
            'entries' => $deduped,
            'ran_at' => $timestamp,
            'source' => $arpResult['source'].'+routed',
            'scan_scope' => [
                'type' => 'full',
                'subnets' => array_values(array_unique(array_merge($directSubnets, $configuredSubnets))),
                'ranges' => array_values($rangeLookup),
                'direct_arp' => ! empty($directSubnets),
            ],
        ];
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
