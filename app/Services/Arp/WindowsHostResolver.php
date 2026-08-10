<?php

namespace App\Services\Arp;

class WindowsHostResolver
{
    public function resolve(): ?string
    {
        return $this->fromConfig()
            ?? $this->fromDockerHost()
            ?? $this->fromResolvConf()
            ?? $this->fromDefaultGateway();
    }

    protected function fromConfig(): ?string
    {
        $explicit = config('services.arp_scanner.ssh_host');

        return ! empty($explicit) ? $explicit : null;
    }

    /**
     * When running inside Docker Desktop on Windows, the Docker host is the
     * Windows machine itself. host.docker.internal resolves to the host from
     * within the container, so SSH to it reaches the Windows host that runs
     * arp -a natively.
     */
    protected function fromDockerHost(): ?string
    {
        if ($this->isRunningInDocker()) {
            return 'host.docker.internal';
        }

        return null;
    }

    protected function isRunningInDocker(): bool
    {
        // Docker Desktop sets this env var inside containers.
        if (getenv('DOCKER_HOST') !== false) {
            return true;
        }

        // Check for the Docker cgroup marker (present in most containers).
        if (file_exists('/proc/1/cgroup')) {
            $cgroup = @file_get_contents('/proc/1/cgroup');

            if ($cgroup !== false && str_contains($cgroup, 'docker')) {
                return true;
            }
        }

        // Fallback: presence of the Docker-specific resolv.conf marker.
        if (file_exists('/etc/resolv.conf')) {
            $contents = @file_get_contents('/etc/resolv.conf');

            if ($contents !== false && str_contains($contents, '127.0.0.11')) {
                return true;
            }
        }

        return false;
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
