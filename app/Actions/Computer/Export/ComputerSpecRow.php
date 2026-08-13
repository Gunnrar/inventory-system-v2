<?php

namespace App\Actions\Computer\Export;

use App\Models\Computer;
use Illuminate\Support\Collection;

class ComputerSpecRow
{
    public const COLUMNS = [
        'IP Address', 'MAC Address', 'Computer Name',
        'Employee', 'Department',
        'CPU', 'CPU Serial',
        'Ram Count', 'RAM', 'RAM Serials',
        'Storage Count', 'Storage', 'Storage Serials',
        'GPU Count', 'GPU', 'GPU Serials',
        'Monitor Count', 'Monitor', 'Monitor Serials',
        'BIOS', 'BIOS Serial',
        'Last Updated',
    ];

    /**
     * @return array<int, mixed>
     */
    public function extract(Computer $computer): array
    {
        $assignments = $computer->productAssignments;

        $cpu = $this->findFirst($assignments, 'cpu');
        $ram = $this->findAll($assignments, 'ram');
        $gpu = $this->findAll($assignments, 'gpu');
        $monitor = $this->findAll($assignments, 'monitor');
        $storage = $this->findAll($assignments, 'storage');
        $bios = $this->findFirst($assignments, 'bios');

        $emp = $computer->employee;
        $dept = $emp?->department;

        return [
            $computer->ip_address,
            $computer->mac_address,
            $computer->name,
            $emp?->name,
            $dept?->name,
            $cpu?->product?->name,
            $cpu?->serial_number,
            $ram->count(),
            $this->joinNames($ram),
            $this->joinSerials($ram),
            $storage->count(),
            $this->joinNames($storage),
            $this->joinSerials($storage),
            $gpu->count(),
            $this->joinNames($gpu),
            $this->joinSerials($gpu),
            $monitor->count(),
            $this->joinNames($monitor),
            $this->joinSerials($monitor),
            $bios?->product?->name,
            $bios?->serial_number,
            $computer->updated_at?->timezone('Asia/Manila')->format('Y-m-d H:i:s'),
        ];
    }

    protected function findAssignment(Collection $assignments, string $type)
    {
        return $assignments->first(function ($a) use ($type) {
            return $a->product !== null && strtolower($a->product->type) === $type;
        });
    }

    protected function findFirst(Collection $assignments, string $type)
    {
        return $assignments->first(fn ($a) => $a->product !== null && strtolower($a->product->type) === $type);
    }

    protected function findAll(Collection $assignments, string $type): Collection
    {
        return $assignments->filter(fn ($a) => $a->product !== null && strtolower($a->product->type) === $type)->values();
    }

    protected function joinNames(Collection $assignments): string
    {
        return $assignments->map(fn ($a) => $a->product?->name)->filter()->implode('; ');
    }

    protected function joinSerials(Collection $assignments): string
    {
        return $assignments->map(fn ($a) => $a->serial_number ?: 'N/A')->implode('; ');
    }
}
