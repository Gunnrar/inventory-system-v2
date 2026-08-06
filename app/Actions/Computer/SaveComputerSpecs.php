<?php

namespace App\Actions\Computer;

use App\Models\Computer;
use App\Models\ProductAssignment;
use App\Services\ComputerSpecService;

class SaveComputerSpecs
{
    public function __construct(private ComputerSpecService $service) {}

    public function handle(string $ip, string $username = '', string $password = ''): array
    {
        $data = $this->service->getSpecs($ip, $username, $password);

        // Create or retrieve the computer record
        $computer = $this->createComputer($data, $ip);

        // Clear existing product assignments for this computer so scanning updates hardware profile without creating duplicates
        ProductAssignment::where('computer_id', $computer->id)->delete();

        // Create products and assign them to the computer
        foreach ($data as $spec => $value) {

            match ($spec) {
                'BIOS' => $this->assignSingleProduct($computer, $spec, $value),
                'Motherboard' => $this->assignSingleProduct($computer, $spec, $value),
                'CPU' => $this->assignSingleProduct($computer, $spec, $value),
                'RAM' => $this->assignRamSticks($computer, $value),
                'Storage' => $this->assignStorageDrives($computer, $value),
                'GPU' => $this->assignGpus($computer, $value),
                'Monitor' => $this->assignMonitors($computer, $value),
                'OperatingSystem' => $this->assignSingleProduct($computer, $spec, $value),
                'Computer', 'System', 'Network', 'Status' => null,
                default => null,
            };
        }

        // Mark the computer as successfully scanned
        $computer->update(['scan_status' => 'scanned']);

        // Return the collected computer specifications
        return $data;
    }

    private function assignSingleProduct(Computer $computer, string $spec, mixed $value): void
    {
        // For CPU, extract the first item from the flat array
        if ($spec === 'CPU' && is_array($value) && isset($value[0])) {
            $value = $value[0];
        }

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

    private function assignMonitors(Computer $computer, array $monitorList): void
    {
        // Normalize to array of monitors
        if (isset($monitorList['Name'])) {
            $monitorList = [$monitorList];
        }

        foreach ($monitorList as $monitor) {
            $monitorName = $monitor['Name'] ?? null;
            $monitorSerial = $monitor['SerialNumber'] ?? null;

            if (empty($monitorName) || strtolower($monitorName) === 'unknown' || strtolower($monitorName) === 'n/a') {
                continue;
            }

            $product = $this->service->createProduct('Monitor', ['Name' => $monitorName]);

            if (! $product) {
                continue;
            }

            ProductAssignment::create([
                'computer_id' => $computer->id,
                'product_id' => $product->id,
                'serial_number' => (! empty($monitorSerial) && strtolower($monitorSerial) !== 'unknown') ? $monitorSerial : null,
            ]);
        }
    }

    private function assignRamSticks(Computer $computer, array $ramData): void
    {
        // New flat array format: [{"Name":"TEAMGROUP-UD4-3200 8 GB","SerialNumber":"..."}]
        $sticks = $ramData;

        if (isset($sticks[0]) && is_array($sticks[0])) {
            foreach ($sticks as $stick) {
                $ramName = trim($stick['Name'] ?? '');
                $serial = trim($stick['SerialNumber'] ?? '');

                if (empty($ramName) || strtolower($ramName) === 'n/a') {
                    continue;
                }

                $product = $this->service->createProduct('RAM', ['Name' => $ramName]);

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
    }

    private function assignStorageDrives(Computer $computer, array $storageData): void
    {
        // New flat array format: [{"Name":"Samsung SSD 970 EVO Plus 500GB","SerialNumber":"..."}]
        $drives = $storageData;

        if (isset($drives[0]) && is_array($drives[0])) {
            foreach ($drives as $drive) {
                $model = trim($drive['Name'] ?? '');
                $serial = trim($drive['SerialNumber'] ?? '');

                if (empty($model) || strtolower($model) === 'n/a') {
                    continue;
                }

                $product = $this->service->createProduct('Storage', ['Name' => $model]);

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
        // New format has IPAddress and MACAddress in Computer section
        $mac = $data['Computer']['MACAddress']
            ?? $data['Network']['MAC'][0]
            ?? $data['Network']['MAC']
            ?? null;

        if (is_array($mac)) {
            $mac = $mac[0] ?? null;
        }

        if (! empty($mac)) {
            $mac = str_replace('-', ':', strtolower(trim($mac)));
        }

        // Use IP from data if available, otherwise fallback to parameter
        $ipAddress = $data['Computer']['IPAddress']
            ?? $data['Network']['IPv4']
            ?? $ip;

        $scannedName = trim($data['Computer']['Name'] ?? '');

        // Find existing computer by MAC, scanned IP, or original job IP (fallback)
        $computer = null;
        if (! empty($mac) && $mac !== '00:00:00:00:00:00') {
            $computer = Computer::where('mac_address', $mac)->first();
        }
        if (! $computer && ! empty($ipAddress)) {
            $computer = Computer::where('ip_address', $ipAddress)->first();
        }
        // Final fallback: use the original IP the job was dispatched with
        if (! $computer && $ip !== $ipAddress && ! empty($ip)) {
            $computer = Computer::where('ip_address', $ip)->first();
        }

        $name = (! empty($scannedName) && strtolower($scannedName) !== 'unknown')
            ? $scannedName
            : ($computer->name ?? 'PC-WORKSTATION-'.sprintf('%02d', (int) last(explode('.', $ipAddress))));

        if ($computer) {
            $updates = [
                'name' => $name,
                'ip_address' => $ipAddress,
            ];
            if (! empty($mac) && $mac !== '00:00:00:00:00:00') {
                $updates['mac_address'] = $mac;
            }
            $computer->update($updates);

            return $computer;
        }

        return Computer::create([
            'mac_address' => $mac ?: '00:00:00:00:00:00',
            'ip_address' => $ipAddress,
            'name' => $name,
        ]);
    }
}
