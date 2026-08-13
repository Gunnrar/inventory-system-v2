<?php

namespace App\Actions\Arp;

class NormalizeArpEntryAction
{
    protected const IGNORED_MACS = [
        '00:00:00:00:00:00',
        'ff:ff:ff:ff:ff:ff',
    ];

    protected const MULTICAST_PREFIX = '01:00:5e';

    /**
     * @param  array<string, mixed>  $entry
     * @return array{ip: string, mac: string}|null
     */
    public function execute(array $entry, bool $requireMac = true): ?array
    {
        $ip = trim($entry['ip_address'] ?? '');
        $mac = str_replace('-', ':', strtolower(trim($entry['mac_address'] ?? '')));

        if ($this->isInvalid($ip, $mac, $requireMac)) {
            return null;
        }

        return ['ip' => $ip, 'mac' => $mac];
    }

    protected function isInvalid(string $ip, string $mac, bool $requireMac): bool
    {
        if (empty($ip)) {
            return true;
        }

        if ($requireMac && empty($mac)) {
            return true;
        }

        if (in_array($mac, self::IGNORED_MACS, true)) {
            return true;
        }

        if ($mac !== '' && str_starts_with($mac, self::MULTICAST_PREFIX)) {
            return true;
        }

        return false;
    }
}
