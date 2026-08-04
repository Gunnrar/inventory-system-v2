<?php

namespace App\Services\Arp;

class WindowsHostResolver
{
    public function resolve(): ?string
    {
        return $this->fromConfig()
            ?? $this->fromResolvConf()
            ?? $this->fromDefaultGateway();
    }

    protected function fromConfig(): ?string
    {
        $explicit = config('services.arp_scanner.ssh_host');

        return ! empty($explicit) ? $explicit : null;
    }

    protected function fromResolvConf(): ?string
    {
        if (! file_exists('/etc/resolv.conf')) {
            return null;
        }

        $contents = file_get_contents('/etc/resolv.conf');

        if (preg_match('/nameserver\s+([^\s#]+)/', $contents, $matches)) {
            return trim($matches[1]);
        }

        return null;
    }

    protected function fromDefaultGateway(): ?string
    {
        if (! file_exists('/proc/net/route')) {
            return null;
        }

        foreach (explode("\n", file_get_contents('/proc/net/route')) as $line) {
            $parts = preg_split('/\s+/', trim($line));

            if (count($parts) < 3 || $parts[1] !== '00000000' || strlen($parts[2]) !== 8) {
                continue;
            }

            $octets = str_split($parts[2], 2);

            return hexdec($octets[3]).'.'.hexdec($octets[2]).'.'.hexdec($octets[1]).'.'.hexdec($octets[0]);
        }

        return null;
    }
}
