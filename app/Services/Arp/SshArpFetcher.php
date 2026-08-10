<?php

namespace App\Services\Arp;

use Exception;
use phpseclib3\Net\SSH2;

class SshArpFetcher
{
    const COMPUTER_USERNAME = 'IT ADMIN';

    public function __construct(
        protected ArpOutputParser $parser,
        protected WindowsHostResolver $hostResolver,
        protected ?SSH2 $ssh = null,
    ) {}

    /**
     * @return array{output: string, entries: array, ran_at: string, source: string}
     *
     * @throws Exception On connection failure, authentication error, or empty result.
     */
    public function fetch(string $timestamp): array
    {
        $hostIp = $this->hostResolver->resolve();

        if (empty($hostIp)) {
            throw new Exception(
                'Cannot locate the Windows host. Set ARP_SCANNER_SSH_HOST in .env '
                .'or ensure WSL /etc/resolv.conf contains a nameserver entry.'
            );
        }

        $ssh = $this->ssh ?? new SSH2($hostIp);
        $ssh->setTimeout(10);

        if (! $this->authenticate($ssh, $hostIp)) {
            throw new Exception(
                "ARP scanner SSH authentication failed for {$hostIp}. "
                .'Check ARP_SCANNER_SSH_USERNAME/ARP_SCANNER_SSH_PASSWORD or COMPUTER_PASSWORDS.'
            );
        }

        $encodedCommand = base64_encode(iconv('UTF-8', 'UTF-16LE', 'arp -a'));
        $rawOutput = trim($ssh->exec("powershell -NoProfile -EncodedCommand {$encodedCommand}"));
        $rawOutput = str_replace("\xEF\xBB\xBF", '', $rawOutput);

        if (empty($rawOutput)) {
            throw new Exception("ARP scan via SSH returned empty output from {$hostIp}.");
        }

        return [
            'output' => $rawOutput,
            'entries' => $this->parser->parse($rawOutput, config('services.arp_scanner.main_ip')),
            'ran_at' => $timestamp,
            'source' => 'windows-ssh-arp',
        ];
    }

    /**
     * Attempt to authenticate against the Windows host.
     *
     * Tries the explicitly configured ARP scanner credentials first (if set),
     * then falls back to the COMPUTER_PASSWORDS list with the default
     * Windows username — mirroring ComputerSpecService::getSpecs().
     */
    protected function authenticate(SSH2 $ssh, string $hostIp): bool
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
