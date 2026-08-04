<?php

namespace App\Models;

class ComputerSpec
{
    public ?string $computer_name = null;

    public ?string $username = null;

    public ?string $department = null;

    public ?string $ip_address = null;

    public ?string $mac_address = null;

    public ?string $os_name = null;

    public ?string $cpu_name = null;

    public ?int $cpu_cores = null;

    public ?int $cpu_threads = null;

    public ?float $ram_capacity = null;

    public ?string $gpu_name = null;

    public ?float $storage_capacity = null;

    public array $monitors = [];

    public array $raw_json = [];

    public static function fromArray(array $data): self
    {
        $spec = new self;

        foreach ([
            'computer_name',
            'username',
            'department',
            'ip_address',
            'mac_address',
            'os_name',
            'cpu_name',
            'cpu_cores',
            'cpu_threads',
            'ram_capacity',
            'gpu_name',
            'storage_capacity',
            'monitors',
            'raw_json',
        ] as $property) {
            if (array_key_exists($property, $data)) {
                $spec->{$property} = $data[$property];
            }
        }

        return $spec;
    }

    public function isMacValid(): bool
    {
        $mac = strtolower(trim($this->mac_address ?? ''));

        if ($mac === '' || $mac === 'n/a') {
            return false;
        }

        return $mac !== '00:00:00:00:00:00' && $mac !== 'ff:ff:ff:ff:ff:ff';
    }

    public function normalizedMacAddress(): ?string
    {
        return $this->isMacValid() ? strtolower(trim($this->mac_address ?? '')) : null;
    }

    public function hasEmployee(): bool
    {
        $username = trim($this->username ?? '');
        if ($username === '') {
            return false;
        }

        return ! in_array(strtolower($username), ['n/a', 'unknown', 'system user'], true);
    }

    public function hasDepartment(): bool
    {
        $department = trim($this->department ?? '');
        if ($department === '') {
            return false;
        }

        return ! in_array(strtolower($department), ['n/a', 'unknown'], true);
    }

    public function hasRawJson(): bool
    {
        return ! empty($this->raw_json);
    }

    public function hasMonitors(): bool
    {
        return ! empty($this->monitors);
    }

    public function totalRam(): float
    {
        return $this->ram_capacity ?? 0.0;
    }

    public function totalStorage(): float
    {
        return $this->storage_capacity ?? 0.0;
    }
}
