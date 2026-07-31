<?php

namespace App\Actions\Computer;

use App\Models\Computer;
use App\Models\ProductAssignment;
use App\Services\ComputerSpecService;

class SaveComputerSpecs
{
    public function __construct(private ComputerSpecService $service) {}

    public function handle(string $ip, string $username, string $password): array
    {
        $data = $this->service->getSpecs($ip, $username, $password);

        // Create or retrieve the computer record
        $computer = $this->createComputer($data, $ip);

        // Create products and assign them to the computer
        foreach ($data as $spec => $value) {

            match ($spec) {
                'BIOS' => $this->assignSingleProduct($computer, $spec, $value),
                'Motherboard' => $this->assignSingleProduct($computer, $spec, $value),
                'CPU' => $this->assignSingleProduct($computer, $spec, $value),
                'RAM' => $this->assignRamSticks($computer, $value),
                'Storage' => $this->assignStorageDrives($computer, $value),
                'GPU' => $this->assignGpus($computer, $value),
                'OperatingSystem' => $this->assignSingleProduct($computer, $spec, $value),
                'Computer', 'System', 'Network', 'Status' => null,
                default => null,
            };
        }

        // Return the collected computer specifications
        return $data;
    }

    private function assignSingleProduct(Computer $computer, string $spec, mixed $value): void
    {
        $product = $this->service->createProduct($spec, $value);

        if (! $product) {
            return;
        }

        ProductAssignment::create([
            'computer_id' => $computer->id,
            'product_id' => $product->id,
            'serial_number' => $this->service->getSerialNumber($spec, $value),
        ]);
    }

    private function assignRamSticks(Computer $computer, array $ramData): void
    {
        $sticks = $ramData['Sticks'] ?? [];

        foreach ($sticks as $stick) {
            $partNumber = trim($stick['PartNumber'] ?? '');
            $serial = trim($stick['SerialNumber'] ?? '');
            $capacityGb = $stick['CapacityGB'] ?? null;

            if (empty($partNumber) || strtolower($partNumber) === 'n/a') {
                $partNumber = $capacityGb ? "RAM-{$capacityGb}GB" : 'Unknown RAM';
            }

            $product = $this->service->createProduct('RAM', ['PartNumber' => $partNumber]);

            if (! $product) {
                continue;
            }

            ProductAssignment::create([
                'computer_id' => $computer->id,
                'product_id' => $product->id,
                'serial_number' => (! empty($serial) && strtolower($serial) !== 'n/a') ? $serial : null,
            ]);
        }
    }

    private function assignStorageDrives(Computer $computer, array $storageData): void
    {
        $drives = $storageData['Drives'] ?? [];

        foreach ($drives as $drive) {
            $model = trim($drive['Model'] ?? '');
            $serial = trim($drive['SerialNumber'] ?? '');

            if (empty($model) || strtolower($model) === 'unknown') {
                continue;
            }

            $product = $this->service->createProduct('Storage', ['Model' => $model]);

            if (! $product) {
                continue;
            }

            ProductAssignment::create([
                'computer_id' => $computer->id,
                'product_id' => $product->id,
                'serial_number' => (! empty($serial) && strtolower($serial) !== 'n/a') ? $serial : null,
            ]);
        }
    }

    private function assignGpus(Computer $computer, array $gpuList): void
    {
        // Normalize to array of GPUs
        if (isset($gpuList['Name'])) {
            $gpuList = [$gpuList];
        }

        foreach ($gpuList as $gpu) {
            $gpuName = $gpu['Name'] ?? null;
            $gpuSerial = $gpu['SerialNumber'] ?? null;

            if (empty($gpuName) || strtolower($gpuName) === 'unknown' || strtolower($gpuName) === 'n/a') {
                continue;
            }

            $product = $this->service->createProduct('GPU', ['Name' => $gpuName]);

            if (! $product) {
                continue;
            }

            ProductAssignment::create([
                'computer_id' => $computer->id,
                'product_id' => $product->id,
                'serial_number' => (! empty($gpuSerial) && strtolower($gpuSerial) !== 'unknown') ? $gpuSerial : null,
            ]);
        }
    }

    private function createComputer(array $data, string $ip): Computer
    {
        $mac = $data['Network']['MAC'][0]
            ?? $data['Network']['MAC']
            ?? '00:00:00:00:00:00';

        if (is_array($mac)) {
            $mac = $mac[0] ?? '00:00:00:00:00:00';
        }

        $attributes = [
            'name' => $data['Computer']['Name']
                ?? 'PC-'.strtoupper(substr($mac, -5)),

            'ip_address' => $ip,
        ];

        return Computer::firstOrCreate(
            ['mac_address' => strtolower($mac)],
            $attributes
        );
    }
}
