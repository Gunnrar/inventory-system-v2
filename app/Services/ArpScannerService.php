<?php

namespace App\Services;

use App\Services\Arp\ArpOutputParser;
use App\Services\Arp\HttpArpFetcher;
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

        return $this->httpFetcher->fetch($timestamp) ?? $this->sshFetcher->fetch($timestamp);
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
