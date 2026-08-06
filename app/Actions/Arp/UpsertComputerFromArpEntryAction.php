<?php

namespace App\Actions\Arp;

use App\Models\Computer;

class UpsertComputerFromArpEntryAction
{
    public function execute(string $ip, string $mac): Computer
    {
        $existing = Computer::where('mac_address', $mac)->first()
            ?? Computer::where('ip_address', $ip)->first();

        if ($existing) {
            return $this->updateExisting($existing, $ip, $mac);
        }

        return Computer::create([
            'mac_address' => $mac,
            'ip_address' => $ip,
            'name' => $this->generateName($ip),
            'scan_status' => 'pending',
        ]);
    }

    protected function updateExisting(Computer $existing, string $ip, string $mac): Computer
    {
        $updates = [];

        if ($existing->mac_address !== $mac) {
            $updates['mac_address'] = $mac;
        }

        if ($existing->ip_address !== $ip) {
            $updates['ip_address'] = $ip;
        }

        // Only overwrite name if it's still a placeholder or something changed
        if (! empty($updates) || empty($existing->name) || str_starts_with($existing->name, 'PC-WORKSTATION')) {
            $updates['name'] = $this->generateName($ip);
        }

        $updates['scan_status'] = 'pending';

        $existing->update($updates);

        return $existing;
    }

    protected function generateName(string $ip): string
    {
        $lastOctet = (int) last(explode('.', $ip));

        return 'PC-WORKSTATION-'.sprintf('%02d', $lastOctet);
    }
}
