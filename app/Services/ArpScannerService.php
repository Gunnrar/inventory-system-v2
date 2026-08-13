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
     * @return array{output: string, entries: array, ran_at: string, source: string}
     *
     * @throws Exception On connection failure, authentication error, or empty result.
     */
    public function __construct(
        protected HttpArpFetcher $httpFetcher,
        protected SshArpFetcher $sshFetcher,
        protected ArpOutputParser $parser,
    ) {}

    /**
     * @return array{output: string, entries: array, ran_at: string, source: string}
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

        return [
            'output' => $arpResult['output'],
            'entries' => $deduped,
            'ran_at' => $timestamp,
            'source' => $arpResult['source'].'+routed',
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
