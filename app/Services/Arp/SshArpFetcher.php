<?php

namespace App\Services\Arp;

use App\Services\Arp\Concerns\AuthenticatesSsh;
use Exception;
use phpseclib3\Net\SSH2;

class SshArpFetcher
{
    use AuthenticatesSsh;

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

        try {
            $ssh = $this->ssh ?? new SSH2($hostIp);
            $ssh->setTimeout(10);
            $ssh->enableQuietMode();

            if (! $this->authenticateSsh($ssh)) {
                throw new Exception(
                    "ARP scanner SSH authentication failed for {$hostIp}. "
                    .'Check ARP_SCANNER_SSH_USERNAME/ARP_SCANNER_SSH_PASSWORD or COMPUTER_PASSWORDS.'
                );
            }
        } catch (Exception $e) {
            // Re-wrap raw phpseclib connection errors (e.g. "Cannot connect to
            // 192.168.20.6:22. Error 110. Operation timed out") into an
            // actionable message. Auth failures we threw ourselves are re-raised untouched.
            if (! str_contains($e->getMessage(), 'Cannot connect to')) {
                throw $e;
            }

            throw new Exception(
                "Could not reach the ARP scanner host over SSH ({$hostIp}:22). "
                .'Verify OpenSSH Server is installed and running on the Windows host, an inbound '
                .'firewall rule allows TCP 22, and the auto-detected/configured host is the machine '
                .'you actually scan. '.$e->getMessage()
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
}
