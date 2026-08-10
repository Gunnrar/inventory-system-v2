<?php

namespace Tests\Unit;

use App\Services\Arp\WindowsHostResolver;
use Tests\TestCase;

class WindowsHostResolverTest extends TestCase
{
    public function test_uses_explicit_config_when_set(): void
    {
        config(['services.arp_scanner.ssh_host' => '192.168.150.87']);

        $resolver = new WindowsHostResolver;

        $this->assertSame('192.168.150.87', $resolver->resolve());
    }

    public function test_uses_docker_host_when_running_in_docker(): void
    {
        config(['services.arp_scanner.ssh_host' => null]);

        // Simulate Docker by setting the DOCKER_HOST env var.
        putenv('DOCKER_HOST=tcp://127.0.0.1:2375');

        $resolver = new WindowsHostResolver;

        $this->assertSame('host.docker.internal', $resolver->resolve());

        putenv('DOCKER_HOST');
    }

    public function test_uses_resolv_conf_when_not_in_docker(): void
    {
        config(['services.arp_scanner.ssh_host' => null]);
        putenv('DOCKER_HOST');

        // Simulate a non-Docker environment by overriding the detection.
        $resolver = new class extends WindowsHostResolver
        {
            protected function isRunningInDocker(): bool
            {
                return false;
            }

            protected function fromResolvConf(): ?string
            {
                return '192.168.150.1';
            }
        };

        $this->assertSame('192.168.150.1', $resolver->resolve());
    }
}
