<?php

namespace App\Services\Arp;

use Exception;
use Illuminate\Support\Facades\Http;

class HttpArpFetcher
{
    public function __construct(
        protected ArpOutputParser $parser,
    ) {}

    /**
     * @return array{output: string, entries: array, ran_at: string, source: string}|null
     *                                                                                    Returns null (never throws) so the caller can fall back to SSH.
     */
    public function fetch(string $timestamp): ?array
    {
        if (config('services.arp_scanner.disable_http', false)) {
            return null;
        }

        $url = (string) config('services.arp_scanner.http_url', 'http://host.docker.internal:8787');
        $timeout = (int) config('services.arp_scanner.http_timeout', 3);
        $token = config('services.arp_scanner.http_token');

        // Normalize so we always hit the /arp endpoint, regardless of whether
        // the configured URL has a trailing slash or already includes /arp.
        if (str_ends_with($url, '/')) {
            $url = rtrim($url, '/');
        }
        if (! str_ends_with($url, '/arp')) {
            $url .= '/arp';
        }

        try {
            $request = Http::timeout($timeout)->acceptJson();

            if (! empty($token)) {
                $request = $request->withHeaders([
                    'X-ARP-Token' => $token,
                    'Authorization' => 'Bearer '.$token,
                ]);
            }

            $response = $request->get($url);
        } catch (Exception $e) {
            logger()->warning('ARP: HTTP scanner unreachable, falling back to SSH', [
                'error' => $e->getMessage(),
            ]);

            return null;
        }

        if (! $response->successful()) {
            logger()->warning('ARP: HTTP scanner returned error, falling back to SSH', [
                'status' => $response->status(),
            ]);

            return null;
        }

        $data = $response->json();
        $rawOutput = $data['raw_output'] ?? '';

        $entries = $rawOutput !== ''
            ? $this->parser->parse($rawOutput, config('services.arp_scanner.main_ip'))
            : ($data['entries'] ?? []);

        return [
            'output' => $rawOutput,
            'entries' => $entries,
            'ran_at' => $data['scanned_at'] ?? $timestamp,
            'source' => 'http-scanner',
        ];
    }
}
