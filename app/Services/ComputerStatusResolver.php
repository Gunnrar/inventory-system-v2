<?php

namespace App\Services;

use App\Models\Computer;

class ComputerStatusResolver
{
    /**
     * Check whether an IPv4 address falls within the given scan scope.
     *
     * @param  array<string, mixed>  $scanScope
     */
    public function isInScope(string $ip, array $scanScope): bool
    {
        $normalized = trim($ip);
        if (! filter_var($normalized, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
            return false;
        }

        $prefix = $this->subnetPrefix($normalized);
        if ($prefix === '') {
            return false;
        }

        $ranges = $this->scopeRanges($scanScope);
        if (! empty($ranges)) {
            $host = $this->hostOctet($normalized);
            foreach ($ranges as $range) {
                if ($range['subnet'] === $prefix && $host <= (int) $range['max_host'] && $host >= 0) {
                    return true;
                }
            }

            return false;
        }

        $subnets = $this->scopeSubnets($scanScope);
        if (! empty($subnets)) {
            return in_array($prefix, $subnets, true);
        }

        return false;
    }

    /**
     * Check whether a computer or IP/MAC pair appears in the discovery entries.
     *
     * @param  array<int, array<string, mixed>>  $entries
     */
    public function isDiscovered(string $ip, ?string $mac, array $entries): bool
    {
        $targetIp = trim($ip);
        $targetMac = $this->normalizeMac($mac);

        foreach ($entries as $entry) {
            $entryMac = $this->normalizeMac($entry['mac_address'] ?? null);
            if ($targetMac !== '' && $entryMac !== '' && $targetMac !== '00:00:00:00:00:00' && $entryMac !== '00:00:00:00:00:00' && $targetMac === $entryMac) {
                return true;
            }

            $entryIp = trim((string) ($entry['ip_address'] ?? ''));
            if ($targetIp !== '' && $entryIp !== '' && $targetIp === $entryIp) {
                return true;
            }
        }

        return false;
    }

    /**
     * Resolve the deterministic status for a computer.
     *
     * @param  array<string, mixed>  $scanScope
     * @param  array<int, array<string, mixed>>  $discoveryEntries
     * @param  string|null  $currentScanStatus  Current scan_status ('scanned', 'failed', 'pending', null)
     * @param  bool|null  $previousReachableState  Previous reachability state if known
     * @return array{
     *     in_scope: bool,
     *     is_reachable: bool|null,
     *     online_status: string,
     *     spec_status: string
     * }
     */
    public function resolveStatus(
        string $ip,
        ?string $mac,
        array $scanScope,
        array $discoveryEntries,
        ?string $currentScanStatus = null,
        ?bool $previousReachableState = null
    ): array {
        $inScope = ! empty($scanScope) && $this->isInScope($ip, $scanScope);
        $discovered = $this->isDiscovered($ip, $mac, $discoveryEntries);

        if (empty($scanScope)) {
            $isReachable = $previousReachableState ?? null;
            $onlineStatus = $isReachable === true ? 'online' : ($isReachable === false ? 'offline' : ($currentScanStatus === 'pending' ? 'pending' : 'unknown'));
            $specStatus = $currentScanStatus ?? 'unknown';
        } elseif (! $inScope) {
            // Outside current scan scope -> PRESERVE EXISTING STATE (do not recalculate)
            $isReachable = $previousReachableState ?? null;
            $onlineStatus = $isReachable === true ? 'online' : ($isReachable === false ? 'offline' : ($currentScanStatus === 'pending' ? 'pending' : 'unknown'));
            $specStatus = $currentScanStatus ?? 'unknown';
        } else {
            // Inside scan scope
            if ($discovered) {
                $isReachable = true;
                if ($currentScanStatus === 'pending') {
                    $onlineStatus = 'pending';
                    $specStatus = 'pending';
                } else {
                    $onlineStatus = 'online';
                    $specStatus = $currentScanStatus === 'failed' ? 'failed' : 'scanned';
                }
            } else {
                // Scanned but NOT discovered -> unreachable (offline) and spec scan failed
                $isReachable = false;
                $onlineStatus = 'offline';
                $specStatus = 'failed';
            }
        }

        // Defensive guardrails:
        if ($inScope && $discovered) {
            // Reachable in current scan must never show offline
            if ($onlineStatus === 'offline') {
                $onlineStatus = 'online';
            }
        } elseif ($inScope) {
            // In scope but not discovered must show offline and failed spec status
            $onlineStatus = 'offline';
            $specStatus = 'failed';
        }

        return [
            'in_scope' => $inScope,
            'is_reachable' => $isReachable,
            'online_status' => $onlineStatus,
            'spec_status' => $specStatus,
        ];
    }

    public function subnetPrefix(string $ip): string
    {
        $trimmed = trim($ip);
        if (! filter_var($trimmed, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
            return '';
        }

        $parts = explode('.', $trimmed);

        return count($parts) >= 3 ? implode('.', [$parts[0], $parts[1], $parts[2]]) : '';
    }

    public function hostOctet(string $ip): int
    {
        $parts = explode('.', trim($ip));

        return count($parts) >= 4 ? (int) $parts[3] : 0;
    }

    public function normalizeSubnetPrefix(string $subnet): string
    {
        $trimmed = trim($subnet);
        $trimmed = preg_replace('/\.x$/i', '', $trimmed);
        $trimmed = rtrim($trimmed, '.');
        $parts = explode('.', $trimmed);

        return count($parts) >= 3 ? implode('.', array_slice($parts, 0, 3)) : $trimmed;
    }

    public function normalizeMac(?string $mac): string
    {
        if ($mac === null) {
            return '';
        }

        return str_replace('-', ':', strtolower(trim($mac)));
    }

    public function scopeSubnets(array $scanScope): array
    {
        if (empty($scanScope['subnets'])) {
            return [];
        }

        return array_values(array_unique(array_filter(array_map(
            fn ($subnet) => is_string($subnet) ? $this->normalizeSubnetPrefix($subnet) : '',
            (array) $scanScope['subnets']
        ))));
    }

    public function scopeRanges(array $scanScope): array
    {
        if (empty($scanScope['ranges'])) {
            return [];
        }

        return array_values(array_filter(array_map(function ($range) {
            if (! is_array($range)) {
                return null;
            }

            $subnet = trim((string) ($range['subnet'] ?? ''));
            if ($subnet === '') {
                return null;
            }

            $maxHost = (int) ($range['max_host'] ?? $range['end'] ?? 255);

            return [
                'subnet' => $this->normalizeSubnetPrefix($subnet),
                'max_host' => max(0, min(255, $maxHost)),
            ];
        }, (array) $scanScope['ranges'])));
    }
}
