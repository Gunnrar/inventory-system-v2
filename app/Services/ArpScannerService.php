<?php

namespace App\Services;

use Exception;
use Illuminate\Support\Facades\Http;
use phpseclib3\Net\SSH2;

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
    public function getArpTable(): array
    {
        $timestamp = now()->format('Y-m-d H:i:s');

        // Check if HTTP scanner host is explicitly disabled
        $httpHost = 'http://host.docker.internal:8787/arp';
        $disabled = config('services.arp_scanner.disable_http', false);

        if (! $disabled) {
            // 1. Try HTTP scanner endpoint first
            try {
                $response = Http::timeout(3)
                    ->acceptJson()
                    ->get($httpHost);

                if ($response->successful()) {
                    $data = $response->json();
                    $rawOutput = $data['raw_output'] ?? '';
                    $mainIp = config('services.arp_scanner.main_ip');

                    if (! empty($rawOutput)) {
                        $entries = $this->parseArpEntries($rawOutput, $mainIp);
                    } else {
                        $entries = $data['entries'] ?? [];
                    }

                    return [
                        'output' => $rawOutput,
                        'entries' => $entries,
                        'ran_at' => $data['scanned_at'] ?? $timestamp,
                        'source' => 'http-scanner',
                    ];
                }

                // HTTP responded with error status (e.g. 503) - fall back to SSH
                logger()->warning('ARP: HTTP scanner returned error, falling back to SSH', [
                    'status' => $response->status(),
                ]);
            } catch (Exception $e) {
                // Connection failed: fall back to SSH (host not reachable)
                logger()->warning('ARP: HTTP scanner unreachable, falling back to SSH', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        // 2. Fallback to SSH (also primary when HTTP disabled)
        return $this->getArpTableViaSsh($timestamp);
    }

    /**
     * SSH into the Windows host, run arp -a, and return the parsed table.
     *
     * @return array{output: string, entries: array, ran_at: string, source: string}
     *
     * @throws Exception On connection failure, authentication error, or empty result.
     */
    protected function getArpTableViaSsh(string $timestamp): array
    {
        $hostIp = $this->resolveWindowsHostIp();
        $username = config('services.arp_scanner.ssh_username');
        $password = config('services.arp_scanner.ssh_password');

        if (empty($hostIp)) {
            throw new Exception(
                'Cannot locate the Windows host. Set ARP_SCANNER_SSH_HOST in .env '
                .'or ensure WSL /etc/resolv.conf contains a nameserver entry.'
            );
        }

        if (empty($username) || empty($password)) {
            throw new Exception(
                'ARP scanner SSH credentials are not configured. '
                .'Set ARP_SCANNER_SSH_USERNAME and ARP_SCANNER_SSH_PASSWORD in .env.'
            );
        }

        // PowerShell command: just run arp -a
        $psCommand = 'arp -a';

        // Encode as UTF-16LE Base64 for PowerShell -EncodedCommand
        $encodedCommand = base64_encode(iconv('UTF-8', 'UTF-16LE', $psCommand));

        // SSH into the Windows host
        $ssh = new SSH2($hostIp);
        $ssh->setTimeout(10);

        if (! $ssh->login($username, $password)) {
            throw new Exception(
                "ARP scanner SSH authentication failed for {$username}@{$hostIp}. "
                .'Check ARP_SCANNER_SSH_USERNAME and ARP_SCANNER_SSH_PASSWORD.'
            );
        }

        // Execute arp -a via PowerShell
        $rawOutput = $ssh->exec("powershell -NoProfile -EncodedCommand {$encodedCommand}");
        $rawOutput = trim($rawOutput);

        if (empty($rawOutput)) {
            throw new Exception(
                "ARP scan via SSH returned empty output from {$hostIp}."
            );
        }

        // Remove any UTF-8 BOM PowerShell might inject
        $rawOutput = str_replace("\xEF\xBB\xBF", '', $rawOutput);

        // Parse the ARP entries
        $mainIp = config('services.arp_scanner.main_ip');
        $entries = $this->parseArpEntries($rawOutput, $mainIp);

        return [
            'output' => $rawOutput,
            'entries' => $entries,
            'ran_at' => $timestamp,
            'source' => 'windows-ssh-arp',
        ];
    }

    // ── Host detection (SSH fallback only) ────────────────────────────────────

    /**
     * Resolve the Windows host IP address from the WSL environment.
     *
     * In WSL the Windows host is always the DNS resolver, so /etc/resolv.conf
     * contains its IP as the nameserver.  Falls back to the
     * services.arp_scanner.ssh_host config value for non-WSL / Docker setups.
     */
    protected function resolveWindowsHostIp(): ?string
    {
        // 1. Explicit config wins
        $explicit = config('services.arp_scanner.ssh_host');
        if (! empty($explicit)) {
            return $explicit;
        }

        // 2. WSL: nameserver in /etc/resolv.conf IS the Windows host
        if (file_exists('/etc/resolv.conf')) {
            $contents = file_get_contents('/etc/resolv.conf');
            if (preg_match('/nameserver\s+([^\s#]+)/', $contents, $matches)) {
                return trim($matches[1]);
            }
        }

        // 3. Docker / Linux: try default gateway
        if (file_exists('/proc/net/route')) {
            $lines = explode("\n", file_get_contents('/proc/net/route'));
            foreach ($lines as $line) {
                $parts = preg_split('/\s+/', trim($line));
                if (count($parts) >= 3 && $parts[1] === '00000000') {
                    $hexIp = $parts[2];
                    if (strlen($hexIp) === 8) {
                        $octets = str_split($hexIp, 2);

                        return hexdec($octets[3]).'.'.
                               hexdec($octets[2]).'.'.
                               hexdec($octets[1]).'.'.
                               hexdec($octets[0]);
                    }
                }
            }
        }

        return null;
    }

    // ── Parsing (same regex as ArpService) ─────────────────────────────────────

    /**
     * Parse Windows `arp -a` output into structured entries.
     *
     * Optionally filters results to only include entries from the section
     * corresponding to the specified $targetInterface IP.
     */
    public function parseArpEntries(string $rawOutput, ?string $targetInterface = null): array
    {
        $targetInterface = $targetInterface ? trim($targetInterface) : null;
        $entries = [];
        $currentInterface = null;

        foreach (explode("\n", $rawOutput) as $line) {
            $line = trim($line);

            // Detect interface section headers, e.g.:
            // Interface: 192.168.150.203 --- 0x2
            if (preg_match('/Interface:\s*(?<interface_ip>\d{1,3}(?:\.\d{1,3}){3})/i', $line, $interfaceMatches)) {
                $currentInterface = $interfaceMatches['interface_ip'];

                continue;
            }

            // If a target interface is specified and we are currently parsing a different interface section, skip lines
            if ($targetInterface !== null && $currentInterface !== null && $currentInterface !== $targetInterface) {
                continue;
            }

            if (preg_match(
                '/^(?<ip>\d{1,3}(?:\.\d{1,3}){3})\s+(?<mac>[0-9a-fA-F]{2}(?:[-:][0-9a-fA-F]{2}){5})\s+(?<type>\S+)/',
                $line,
                $matches
            )) {
                $ip = $matches['ip'];
                $mac = str_replace('-', ':', strtolower($matches['mac']));

                // Skip broadcast (ff:ff:ff:ff:ff:ff) and multicast (01:00:5e:*) addresses
                if ($mac === 'ff:ff:ff:ff:ff:ff' || str_starts_with($mac, '01:00:5e')) {
                    continue;
                }

                $entries[] = [
                    'ip_address' => $ip,
                    'mac_address' => $mac,
                    'type' => strtolower($matches['type']),
                ];
            }
        }

        return $entries;
    }
}
