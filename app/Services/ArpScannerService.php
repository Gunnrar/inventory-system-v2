<?php

namespace App\Services;

use Exception;
use phpseclib3\Net\SSH2;

/**
 * Retrieve the Windows host ARP table over SSH, bypassing WSL's limited
 * virtual-network view entirely.
 *
 * Mirrors the approach used by ComputerSpecService:
 *  1. SSH into the Windows host (the WSL gateway / nameserver IP).
 *  2. Run `arp -a` via PowerShell on the Windows host.
 *  3. Parse the output into structured entries.
 *
 * No shell commands on the PHP side — pure phpseclib3 SSH + base64-encoded
 * PowerShell commands. No HostScanner.ps1 dependency.
 */
class ArpScannerService
{
    /**
     * SSH into the Windows host, run arp -a, and return the parsed table.
     *
     * @param  string|null  $hostIp  Windows host IP (auto-detected from
     *                               /etc/resolv.conf if omitted).
     * @param  string|null  $username  Windows SSH username (config or
     *                                 env ARP_SCANNER_SSH_USERNAME).
     * @param  string|null  $password  Windows SSH password (config or
     *                                 env ARP_SCANNER_SSH_PASSWORD).
     * @return array{output: string, entries: array, ran_at: string, source: string}
     *
     * @throws Exception On connection failure, authentication error, or empty result.
     */
    public function getArpTable(
        ?string $hostIp = null,
        ?string $username = null,
        ?string $password = null,
    ): array {
        $timestamp = now()->format('Y-m-d H:i:s');

        $hostIp   ??= $this->resolveWindowsHostIp();
        $username ??= config('services.arp_scanner.ssh_username', env('ARP_SCANNER_SSH_USERNAME'));
        $password ??= config('services.arp_scanner.ssh_password', env('ARP_SCANNER_SSH_PASSWORD'));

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

        // ── 1. PowerShell command ──────────────────────────────────────────
        // Just run arp -a. Simple, fast, no WMI/CIM needed.
        $psCommand = 'arp -a';

        // ── 2. Encode as UTF-16LE Base64 for PowerShell -EncodedCommand ────
        $encodedCommand = base64_encode(iconv('UTF-8', 'UTF-16LE', $psCommand));

        // ── 3. SSH into the Windows host ────────────────────────────────────
        $ssh = new SSH2($hostIp);
        $ssh->setTimeout(10);

        if (! $ssh->login($username, $password)) {
            throw new Exception(
                "ARP scanner SSH authentication failed for {$username}@{$hostIp}. "
                .'Check ARP_SCANNER_SSH_USERNAME and ARP_SCANNER_SSH_PASSWORD.'
            );
        }

        // ── 4. Execute arp -a via PowerShell ──────────────────────────────
        $rawOutput = $ssh->exec("powershell -NoProfile -EncodedCommand {$encodedCommand}");
        $rawOutput = trim($rawOutput);

        if (empty($rawOutput)) {
            throw new Exception(
                "ARP scan via SSH returned empty output from {$hostIp}."
            );
        }

        // Remove any UTF-8 BOM PowerShell might inject
        $rawOutput = str_replace("\xEF\xBB\xBF", '', $rawOutput);

        // ── 5. Parse the ARP entries ───────────────────────────────────────
        $entries = $this->parseArpEntries($rawOutput);

        return [
            'output'  => $rawOutput,
            'entries' => $entries,
            'ran_at'  => $timestamp,
            'source'  => 'windows-ssh-arp',
        ];
    }

    // ── Host detection ────────────────────────────────────────────────────────

    /**
     * Resolve the Windows host IP address from the WSL environment.
     *
     * In WSL the Windows host is always the DNS resolver, so /etc/resolv.conf
     * contains its IP as the nameserver.  Fall back to the ARP_SCANNER_SSH_HOST
     * env var for non-WSL / Docker setups.
     */
    protected function resolveWindowsHostIp(): ?string
    {
        // 1. Explicit config wins
        $explicit = config('services.arp_scanner.ssh_host', env('ARP_SCANNER_SSH_HOST'));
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
                        return hexdec($octets[3]) . '.' .
                               hexdec($octets[2]) . '.' .
                               hexdec($octets[1]) . '.' .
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
     */
    protected function parseArpEntries(string $rawOutput): array
    {
        $entries = [];
        foreach (explode("\n", $rawOutput) as $line) {
            $line = trim($line);
            if (preg_match(
                '/^(?<ip>\d{1,3}(?:\.\d{1,3}){3})\s+(?<mac>[0-9a-fA-F]{2}(?:[-:][0-9a-fA-F]{2}){5})\s+(?<type>\S+)/',
                $line,
                $matches
            )) {
                $ip   = $matches['ip'];
                $mac  = str_replace('-', ':', strtolower($matches['mac']));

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