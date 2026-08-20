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

        // If the returned payload indicates an error or lacks a valid MAC
        // address, or otherwise contains no meaningful hardware data, treat
        // the scan as unreliable and surface an exception so the job
        // machinery can mark the computer as failed.
        $macAddress = $data['Computer']['MACAddress'] ?? null;
        $hasError = isset($data['Error']);

        // Inspect core hardware fields for at least one meaningful value
        $biosSerial = trim($data['BIOS']['SerialNumber'] ?? '');
        $motherSerial = trim($data['Motherboard']['SerialNumber'] ?? '');
        $cpuList = $data['CPU'] ?? [];
        $hasCpu = false;
        if (is_array($cpuList)) {
            foreach ($cpuList as $c) {
                if (is_array($c) && ! empty(trim($c['Name'] ?? '')) && strtolower(trim($c['Name'] ?? '')) !== 'unknown') {
                    $hasCpu = true;
                    break;
                }
            }
        }

        $hasOther = $hasCpu
            || $biosSerial !== ''
            || $motherSerial !== ''
            || (! empty($data['RAM']))
            || (! empty($data['Storage']))
            || (! empty($data['GPU']))
            || (! empty($data['Monitor']));

        if ($hasError || empty($macAddress) || $macAddress === 'N/A' || ! $hasOther) {
            throw new \Exception('Unreliable scan result: missing/invalid MAC or no detectable hardware');
        }

        // Create or retrieve the computer record
        $computer = $this->createComputer($data, $ip);

        // Create products and assign them to the computer.
        // Single-instance components are upserted (repointed) per type, while
        // multi-instance components are reconciled as a set. Assignments are
        // only modified when a reliable scan result is available — unknown or
        // empty results leave the existing assignments untouched.
        foreach ($data as $spec => $value) {
            match ($spec) {
                'BIOS' => $this->upsertSingleProduct($computer, $spec, $value),
                'Motherboard' => $this->upsertSingleProduct($computer, $spec, $value),
                'CPU' => $this->upsertSingleProduct($computer, $spec, $value),
                'RAM' => $this->reconcileMultiInstance($computer, 'RAM', $value),
                'Storage' => $this->reconcileMultiInstance($computer, 'Storage', $value),
                'GPU' => $this->reconcileMultiInstance($computer, 'GPU', $value),
                'Monitor' => $this->reconcileMultiInstance($computer, 'Monitor', $value),
                'OperatingSystem' => $this->upsertSingleProduct($computer, $spec, $value),
                'Computer', 'System', 'Network', 'Status' => null,
                default => null,
            };
        }

        // Mark the computer as successfully scanned
        $computer->update([
            'scan_status' => 'scanned',
            'is_whitelisted' => true,
        ]);

        // Return the collected computer specifications
        return $data;
    }

    /**
     * Upsert a single-instance component assignment (CPU, BIOS, Motherboard, OS).
     *
     * If a valid component is detected, the existing assignment for this
     * computer + component type is repointed to the detected product. If no
     * assignment exists, a new one is created. If the detected value is
     * unknown/invalid, the existing assignment is left unchanged.
     */
    private function upsertSingleProduct(Computer $computer, string $spec, mixed $value): void
    {
        // For CPU, extract the first item from the flat array
        if ($spec === 'CPU' && is_array($value) && isset($value[0])) {
            $value = $value[0];
        }

        if (! is_array($value)) {
            return;
        }

        // If the component name is unknown/invalid, preserve the last known assignment
        $name = trim($value['Name'] ?? '');
        if (empty($name) || strtolower($name) === 'unknown' || strtolower($name) === 'n/a') {
            return;
        }

        $product = $this->service->createProduct($spec, $value);

        if (! $product) {
            return;
        }

        $serial = $this->service->getSerialNumber($spec, $value);

        // Find the existing assignment for this computer + component type
        $assignment = ProductAssignment::where('computer_id', $computer->id)
            ->whereHas('product', fn ($q) => $q->whereRaw('LOWER(type) = ?', [strtolower($product->type)]))
            ->first();

        if ($assignment) {
            $assignment->update([
                'product_id' => $product->id,
                'serial_number' => $serial,
            ]);

            return;
        }

        ProductAssignment::create([
            'computer_id' => $computer->id,
            'product_id' => $product->id,
            'serial_number' => $serial,
        ]);
    }

    /**
     * Reconcile a multi-instance component set (RAM, Storage, Monitor, GPU).
     *
     * Matches existing assignments to detected components (preferring serial
     * number, falling back to product model + count), updates matches, creates
     * new assignments for newly detected components, and removes assignments
     * for components no longer present. If no valid components are detected,
     * the existing assignments are left unchanged.
     */
    private function reconcileMultiInstance(Computer $computer, string $type, mixed $items): void
    {
        if (! is_array($items)) {
            return;
        }

        // Normalize a single associative item into a list
        if (isset($items['Name'])) {
            $items = [$items];
        }

        // Keep only valid detected components
        $validItems = array_values(array_filter($items, function ($item): bool {
            if (! is_array($item)) {
                return false;
            }

            $name = trim($item['Name'] ?? '');

            return ! empty($name) && strtolower($name) !== 'unknown' && strtolower($name) !== 'n/a';
        }));

        // If no valid components were detected, preserve the existing assignments
        if (empty($validItems)) {
            return;
        }

        // Load existing assignments for this computer + component type
        $existing = ProductAssignment::where('computer_id', $computer->id)
            ->whereHas('product', fn ($q) => $q->whereRaw('LOWER(type) = ?', [strtolower($type)]))
            ->get();

        $matchedIds = [];

        foreach ($validItems as $item) {
            $name = trim($item['Name'] ?? '');
            $serial = trim($item['SerialNumber'] ?? '');
            $serial = (! empty($serial) && strtolower($serial) !== 'unknown' && strtolower($serial) !== 'n/a')
                ? $serial
                : null;

            $product = $this->service->createProduct($type, ['Name' => $name]);

            if (! $product) {
                continue;
            }

            // Prefer matching by serial number when available
            $match = null;
            if ($serial) {
                $match = $existing->first(function ($a) use ($serial, $matchedIds): bool {
                    return ! in_array($a->id, $matchedIds, true)
                        && $a->serial_number === $serial;
                });
            }

            // Fallback: match by product model + count
            if (! $match) {
                $match = $existing->first(function ($a) use ($product, $matchedIds): bool {
                    return ! in_array($a->id, $matchedIds, true)
                        && $a->product_id === $product->id;
                });
            }

            if ($match) {
                $matchedIds[] = $match->id;
                $match->update([
                    'product_id' => $product->id,
                    'serial_number' => $serial,
                ]);
            } else {
                ProductAssignment::create([
                    'computer_id' => $computer->id,
                    'product_id' => $product->id,
                    'serial_number' => $serial,
                ]);
            }
        }

        // Remove existing assignments that were not matched (no longer present)
        $existing->each(function ($a) use ($matchedIds): void {
            if (! in_array($a->id, $matchedIds, true)) {
                $a->delete();
            }
        });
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
            : ($computer->name ?? $ipAddress);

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
