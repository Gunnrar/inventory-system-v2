<?php

namespace App\Services;

use App\Models\Computer;
use App\Models\ComputerSpec;
use App\Models\Department;
use App\Models\Employee;
use App\Models\MemoryCard;
use App\Models\Product;
use App\Models\ProductAssignment;
use App\Models\Storage;
use Illuminate\Support\Facades\Log;

/**
 * Responsible for syncing a ComputerSpec and its raw_json payload into the
 * normalized database tables (departments, employees, computers, products,
 * product_assignments, memory_cards, storage).
 *
 * This service is the single owner of the normalization workflow.
 */
class ComputerSpecSyncService
{
    /**
     * Take a ComputerSpec and sync it into the rest of the database.
     *
     * Returns the upserted Computer model, or null if the MAC is missing/invalid.
     */
    public function syncComputerSpec(ComputerSpec $spec): ?Computer
    {
        Log::debug('ComputerSpecSyncService started', [
            'computer_name' => $spec->computer_name,
            'mac_address_raw' => $spec->mac_address,
            'has_raw_json' => $spec->hasRawJson(),
        ]);

        $employeeId = $this->syncEmployee($spec);
        $computer = $this->syncComputer($spec, $employeeId);

        if (! $computer) {
            return null;
        }

        $raw = $spec->raw_json;

        $this->syncBios($raw, $computer);
        $this->syncMotherboard($raw, $computer);
        $this->syncCpu($spec->cpu_name, $raw, $computer);
        $this->syncGpu($raw, $computer);
        $this->syncOperatingSystem($raw, $computer);
        $this->syncRam($raw, $computer);
        $this->syncStorage($raw, $computer);
        $this->syncMonitors($raw, $computer);

        Log::debug('ComputerSpecSyncService completed');

        return $computer;
    }

    private function syncEmployee(ComputerSpec $spec): ?int
    {
        if (! $spec->hasEmployee()) {
            return null;
        }

        $empName = trim($spec->username ?? '');
        $deptName = trim($spec->department ?? '');
        $deptId = null;
        if (! empty($deptName) && strtolower($deptName) !== 'n/a' && strtolower($deptName) !== 'unknown') {
            $dept = Department::firstOrCreate(['name' => $deptName]);
            $deptId = $dept->id;
        }

        $employee = Employee::firstOrCreate(
            ['name' => $empName],
            ['department_id' => $deptId]
        );

        if ($deptId && $employee->department_id !== $deptId) {
            $employee->update(['department_id' => $deptId]);
        }

        return $employee->id;
    }

    private function syncComputer(ComputerSpec $spec, ?int $employeeId): ?Computer
    {
        if (! $spec->isMacValid()) {
            return null;
        }

        $raw = $spec->raw_json;

        $mac = $spec->normalizedMacAddress();

        $computerName = trim($raw['Computer']['Name'] ?? $spec->computer_name ?? '');
        if (empty($computerName)) {
            $computerName = 'PC-'.strtoupper(substr($mac, -5));
        }

        $computerData = [
            'name' => $computerName,
            'ip_address' => (! empty($spec->ip_address) && strtolower($spec->ip_address) !== 'n/a') ? $spec->ip_address : null,
            'scan_status' => 'scanned',
        ];
        if ($employeeId) {
            $computerData['employee_id'] = $employeeId;
        }

        return Computer::updateOrCreate(
            ['mac_address' => $mac],
            $computerData
        );
    }

    private function assignProduct(Computer $computer, ?Product $product, ?string $serialNumber = null): void
    {
        if (! $product) {
            return;
        }

        ProductAssignment::firstOrCreate([
            'product_id' => $product->id,
            'computer_id' => $computer->id,
            'serial_number' => $serialNumber,
        ]);
    }

    private function normalizeSerial(?string $serial, ?string $spec = null): ?string
    {
        if ($serial === null) {
            return ($spec === 'Motherboard') ? 'None' : null;
        }

        $trimmed = trim($serial);
        if ($trimmed === '' || strtolower($trimmed) === 'n/a' || strtolower($trimmed) === 'none' || preg_match('/^0+$/', $trimmed) || preg_match('/^\d+$/', $trimmed)) {
            return ($spec === 'Motherboard') ? 'None' : null;
        }

        return $trimmed;
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private function syncBios(array $raw, Computer $computer): void
    {
        $biosName = trim($raw['BIOS']['Name'] ?? $raw['BIOS']['Manufacturer'] ?? '');
        if (empty($biosName) || strtolower($biosName) === 'unknown') {
            return;
        }

        $biosProduct = Product::firstOrCreate(['name' => $biosName, 'type' => 'BIOS']);
        $this->assignProduct($computer, $biosProduct);
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private function syncMotherboard(array $raw, Computer $computer): void
    {
        $mbProductName = trim($raw['Motherboard']['Name'] ?? $raw['Motherboard']['Product'] ?? '');
        if (empty($mbProductName) || strtolower($mbProductName) === 'unknown') {
            return;
        }

        $mbSerial = trim($raw['Motherboard']['SerialNumber'] ?? '');
        $mbProduct = Product::firstOrCreate(['name' => $mbProductName, 'type' => 'Motherboard']);
        $this->assignProduct($computer, $mbProduct, $this->normalizeSerial($mbSerial, 'Motherboard'));
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private function syncCpu(?string $cpuName, array $raw, Computer $computer): void
    {
        $cpuData = $raw['CPU'] ?? null;
        if ($cpuData && is_array($cpuData) && isset($cpuData[0])) {
            $cpuData = $cpuData[0];
        }

        $cpuName = trim($cpuName ?? ($cpuData['Name'] ?? ''));
        if (empty($cpuName) || $cpuName === 'Awaiting Agent Scan' || strtolower($cpuName) === 'unknown') {
            return;
        }

        $cpuSerial = trim($cpuData['SerialNumber'] ?? '');
        $cpuProduct = Product::firstOrCreate(['name' => $cpuName, 'type' => 'CPU']);
        $this->assignProduct($computer, $cpuProduct, $this->normalizeSerial($cpuSerial, 'CPU'));
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private function syncGpu(array $raw, Computer $computer): void
    {
        $gpuList = $raw['GPU'] ?? [];
        if (! is_array($gpuList)) {
            return;
        }

        if (isset($gpuList['Name'])) {
            $gpuList = [$gpuList];
        }

        foreach ($gpuList as $gpu) {
            if (! is_array($gpu)) {
                continue;
            }

            $gpuName = trim($gpu['Name'] ?? '');
            if (empty($gpuName) || strtolower($gpuName) === 'n/a' || strtolower($gpuName) === 'unknown') {
                continue;
            }

            $gpuSerial = trim($gpu['SerialNumber'] ?? '');
            $gpuProduct = Product::firstOrCreate(['name' => $gpuName, 'type' => 'GPU']);
            $this->assignProduct($computer, $gpuProduct, $this->normalizeSerial($gpuSerial, 'GPU'));
        }
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private function syncOperatingSystem(array $raw, Computer $computer): void
    {
        $osName = trim($raw['OperatingSystem']['Name'] ?? '');
        if (empty($osName) || strtolower($osName) === 'unknown' || strtolower($osName) === 'n/a') {
            return;
        }

        $osProduct = Product::firstOrCreate(['name' => $osName, 'type' => 'OS']);
        $this->assignProduct($computer, $osProduct);
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private function syncRam(array $raw, Computer $computer): void
    {
        $ramSticks = $raw['RAM'] ?? [];
        if (! is_array($ramSticks) || ! isset($ramSticks[0]) || ! is_array($ramSticks[0])) {
            return;
        }

        foreach ($ramSticks as $stick) {
            if (! is_array($stick)) {
                continue;
            }

            $ramName = trim($stick['Name'] ?? '');
            if (empty($ramName) || strtolower($ramName) === 'n/a') {
                continue;
            }

            $ramSerial = trim($stick['SerialNumber'] ?? '');
            $ramProd = Product::firstOrCreate(['name' => $ramName, 'type' => 'RAM']);
            $this->assignProduct($computer, $ramProd, $this->normalizeSerial($ramSerial, 'RAM'));
            MemoryCard::firstOrCreate([
                'computer_id' => $computer->id,
                'product_id' => $ramProd->id,
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private function syncStorage(array $raw, Computer $computer): void
    {
        $drives = $raw['Storage'] ?? [];
        if (! is_array($drives) || ! isset($drives[0]) || ! is_array($drives[0])) {
            return;
        }

        foreach ($drives as $drive) {
            if (! is_array($drive)) {
                continue;
            }

            $driveModel = trim($drive['Name'] ?? '');
            if (empty($driveModel) || strtolower($driveModel) === 'n/a') {
                continue;
            }

            $driveSerial = trim($drive['SerialNumber'] ?? '');
            $driveProd = Product::firstOrCreate(['name' => $driveModel, 'type' => 'Storage']);
            $this->assignProduct($computer, $driveProd, $this->normalizeSerial($driveSerial, 'Storage'));
            Storage::firstOrCreate([
                'computer_id' => $computer->id,
                'product_id' => $driveProd->id,
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $raw
     */
    private function syncMonitors(array $raw, Computer $computer): void
    {
        $monitors = $raw['Monitor'] ?? [];
        if (! is_array($monitors) || ! isset($monitors[0]) || ! is_array($monitors[0])) {
            return;
        }

        foreach ($monitors as $monitor) {
            if (! is_array($monitor)) {
                continue;
            }

            $monitorName = trim($monitor['Name'] ?? '');
            if (empty($monitorName) || strtolower($monitorName) === 'n/a') {
                continue;
            }

            $monitorSerial = trim($monitor['SerialNumber'] ?? '');
            $monitorProd = Product::firstOrCreate(['name' => $monitorName, 'type' => 'Monitor']);
            $this->assignProduct($computer, $monitorProd, $this->normalizeSerial($monitorSerial, 'Monitor'));
        }
    }
}
