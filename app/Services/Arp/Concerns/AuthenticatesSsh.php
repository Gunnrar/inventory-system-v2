<?php

namespace App\Services\Arp\Concerns;

use phpseclib3\Net\SSH2;

trait AuthenticatesSsh
{
    protected const COMPUTER_USERNAME = 'IT ADMIN';

    /**
     * Attempt to authenticate against the Windows host.
     *
     * Tries the explicitly configured ARP scanner credentials first (if set),
     * then falls back to the COMPUTER_PASSWORDS list with the default
     * Windows username — mirroring ComputerSpecService::getSpecs().
     */
    protected function authenticateSsh(SSH2 $ssh): bool
    {
        $username = config('services.arp_scanner.ssh_username');
        $password = config('services.arp_scanner.ssh_password');

        // 1. Prefer explicit ARP scanner credentials when both are configured.
        if (! empty($username) && ! empty($password)) {
            if ($ssh->login($username, $password)) {
                return true;
            }
        }

        // 2. Fall back to the shared COMPUTER_PASSWORDS list.
        $authUsername = $username ?: self::COMPUTER_USERNAME;

        foreach (config('app.computer_passwords') as $comPassword) {
            if ($ssh->login($authUsername, $comPassword)) {
                return true;
            }
        }

        return false;
    }
}
