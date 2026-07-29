<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $computer_name
 * @property string|null $username
 * @property string|null $department
 * @property string|null $ip_address
 * @property string|null $mac_address
 * @property string|null $os_name
 * @property string|null $cpu_name
 * @property int|null $cpu_cores
 * @property int|null $cpu_threads
 * @property float|null $ram_capacity
 * @property string|null $gpu_name
 * @property float|null $storage_capacity
 * @property array|null $raw_json
 * @property string|null $employee_name
 * @property string|null $employee_department
 * @property Carbon|null $created_at
 * @property Carbon $updated_at
 */
class ComputerSpec extends Model
{
    use HasFactory;

    protected $table = 'computer_specs';

    protected $fillable = [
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
        'raw_json',
    ];

    protected $casts = [
        'raw_json' => 'array',
        'ram_capacity' => 'double',
        'storage_capacity' => 'double',
        'cpu_cores' => 'integer',
        'cpu_threads' => 'integer',
    ];

    /**
     * Bootstrap the model and add the saving and saved observer events.
     */
    protected static function booted()
    {
        static::saving(function ($spec) {
            $spec->fillFromRawJson();
        });

        static::saved(function ($spec) {
            $spec->syncToNormalizedDatabase();
        });
    }

    /**
     * Automatically extract missing values from raw_json before saving.
     */
    public function fillFromRawJson($overwrite = false)
    {
        $raw = $this->raw_json;
        if (empty($raw)) {
            return;
        }

        $fields = [
            'computer_name', 'username', 'ip_address', 'mac_address',
            'os_name', 'cpu_name', 'cpu_cores', 'cpu_threads', 'ram_capacity',
            'gpu_name', 'storage_capacity',
        ];

        foreach ($fields as $field) {
            $currentVal = $this->attributes[$field] ?? null;
            if ($overwrite || empty($currentVal) || $currentVal === 'N/A') {
                $resolved = $this->resolveFromRawJson($field);
                if ($resolved !== null && $resolved !== '') {
                    $this->attributes[$field] = $resolved;
                }
            }
        }
    }

    /**
     * Dynamically resolve field values from the raw JSON payload using heuristic rules.
     */
    public function resolveFromRawJson(string $field, mixed $raw = null, array $additional = [])
    {
        $raw = $raw ?? $this->raw_json;
        if (empty($raw) || ! is_array($raw)) {
            $raw = [];
        }

        $additional = array_merge([
            'x-computer-name' => null,
            'x-file-name' => null,
            'filename' => null,
            'computer_name' => null,
        ], array_change_key_case($additional, CASE_LOWER));

        switch ($field) {
            case 'computer_name':
                $candidates = [
                    'Computer.Name', 'System.Name', 'Host.Name',
                    'computer_name', 'computerName', 'hostname',
                    'host_name', 'machine_name', 'machineName', 'name',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val && is_string($val) && strtolower($val) !== 'unknown' && strtolower($val) !== 'none') {
                        return $val;
                    }
                }

                // Fallbacks from request context headers / query params
                if (! empty($additional['computer_name'])) {
                    return $additional['computer_name'];
                }
                if (! empty($additional['x-computer-name'])) {
                    return $additional['x-computer-name'];
                }
                if (! empty($additional['filename'])) {
                    return pathinfo($additional['filename'], PATHINFO_FILENAME);
                }
                if (! empty($additional['x-file-name'])) {
                    return pathinfo($additional['x-file-name'], PATHINFO_FILENAME);
                }

                return 'Imported SPEC-'.time();

            case 'username':
                $candidates = [
                    'Computer.User', 'Computer.Username', 'System.User',
                    'username', 'user', 'user_name', 'owner',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val && is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown') {
                        return $val;
                    }
                }

                return null;

            case 'ip_address':
                $candidates = [
                    'Network.IPAddress',
                    'Network.IPv4',
                    'Network.IP',
                    'IPAddress',
                    'ip_address',
                    'ipaddress',
                    'ip',
                    'ipv4',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val && is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown') {
                        return $val;
                    }
                }

                return null;

            case 'mac_address':
                $candidates = [
                    'Network.MAC', 'mac_address', 'macaddress', 'mac',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val && is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown') {
                        return $val;
                    }
                }

                return null;

            case 'os_name':
                $candidates = [
                    'OperatingSystem.Name', 'OperatingSystem.Caption',
                    'os_name', 'osname', 'os', 'operating_system', 'operatingsystem',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val && is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown') {
                        return $val;
                    }
                }

                return null;

            case 'cpu_name':
                $candidates = [
                    'CPU.Name', 'cpu_name', 'cpuname', 'cpu', 'processor', 'processor_name',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val && is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown') {
                        return $val;
                    }
                }

                return null;

            case 'cpu_cores':
                $candidates = [
                    'CPU.NumberOfCores', 'CPU.Cores', 'cpu_cores', 'cores', 'numberofcores', 'NumberOfCores',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val !== null && is_numeric($val) && (int) $val > 0) {
                        return (int) $val;
                    }
                }

                return null;

            case 'cpu_threads':
                $candidates = [
                    'CPU.NumberOfLogicalProcessors', 'CPU.Threads', 'cpu_threads', 'threads', 'numberoflogicalprocessors', 'NumberOfLogicalProcessors',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val !== null && is_numeric($val) && (int) $val > 0) {
                        return (int) $val;
                    }
                }

                return null;

            case 'gpu_name':
                $candidates = [
                    'GPU', 'gpu_name', 'gpuname', 'gpu', 'graphics',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val !== null) {
                        return $this->parseGpuName($val);
                    }
                }

                return null;

            case 'ram_capacity':
                $candidates = [
                    'Memory', 'ram_capacity', 'ramcapacity', 'ram', 'memory',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val !== null) {
                        return $this->parseRamCapacity($val);
                    }
                }

                return 0.0;

            case 'storage_capacity':
                $candidates = [
                    'Storage', 'storage_capacity', 'storagecapacity', 'storage', 'disk', 'disks',
                ];
                foreach ($candidates as $cand) {
                    $val = $this->getNestedValue($raw, $cand);
                    if ($val !== null) {
                        return $this->parseStorageCapacity($val);
                    }
                }

                return 0.0;
        }

        return null;
    }

    /**
     * Case-insensitive dot-notated array lookup helper.
     */
    private function getNestedValue(mixed $array, string $path)
    {
        if (! is_array($array)) {
            return null;
        }

        // Check if the exact path exists as a flat key first
        foreach ($array as $key => $val) {
            if (strcasecmp($key, $path) === 0) {
                return $val;
            }
        }

        // Otherwise split and traverse nested structures
        $segments = explode('.', $path);
        $current = $array;
        foreach ($segments as $segment) {
            if (! is_array($current)) {
                return null;
            }
            $found = false;
            foreach ($current as $key => $val) {
                if (strcasecmp($key, $segment) === 0) {
                    $current = $val;
                    $found = true;
                    break;
                }
            }
            if (! $found) {
                return null;
            }
        }

        return $current;
    }

    /**
     * Parse RAM capacity which can be an array of stick objects or a single value.
     */
    private function parseRamCapacity(mixed $value)
    {
        if (is_array($value)) {
            if (isset($value['Sticks']) && is_array($value['Sticks'])) {
                $value = $value['Sticks'];
            } elseif (isset($value['Details']) && is_array($value['Details'])) {
                $value = $value['Details'];
            } elseif (isset($value['sticks']) && is_array($value['sticks'])) {
                $value = $value['sticks'];
            }

            $total = 0.0;
            foreach ($value as $key => $item) {
                if (is_string($key) && in_array(strtolower($key), ['count', 'total', 'status'])) {
                    continue;
                }

                if (is_array($item)) {
                    $itemVal = $this->getNestedValue($item, 'CapacityGB')
                        ?? $this->getNestedValue($item, 'Capacity')
                        ?? $this->getNestedValue($item, 'capacity')
                        ?? $this->getNestedValue($item, 'SizeGB')
                        ?? $this->getNestedValue($item, 'size')
                        ?? 0;
                    $total += $this->parseCapacityValue($itemVal);
                } elseif (is_numeric($item) || is_string($item)) {
                    $total += $this->parseCapacityValue($item);
                }
            }

            return $total;
        }

        return $this->parseCapacityValue($value);
    }

    /**
     * Parse storage capacity which can be an array of disk objects or a single value.
     */
    private function parseStorageCapacity(mixed $value)
    {
        if (is_array($value)) {
            if (isset($value['Drives']) && is_array($value['Drives'])) {
                $value = $value['Drives'];
            } elseif (isset($value['Disks']) && is_array($value['Disks'])) {
                $value = $value['Disks'];
            } elseif (isset($value['drives']) && is_array($value['drives'])) {
                $value = $value['drives'];
            }

            $total = 0.0;
            foreach ($value as $key => $item) {
                if (is_string($key) && in_array(strtolower($key), ['count', 'total', 'status'])) {
                    continue;
                }

                if (is_array($item)) {
                    $itemVal = $this->getNestedValue($item, 'SizeGB')
                        ?? $this->getNestedValue($item, 'CapacityGB')
                        ?? $this->getNestedValue($item, 'size')
                        ?? $this->getNestedValue($item, 'capacity')
                        ?? 0;
                    $total += $this->parseCapacityValue($itemVal);
                } elseif (is_numeric($item) || is_string($item)) {
                    $total += $this->parseCapacityValue($item);
                }
            }

            return $total;
        }

        return $this->parseCapacityValue($value);
    }

    /**
     * Core converter of numeric values or size-annotated strings into GB.
     */
    private function parseCapacityValue(mixed $val)
    {
        if (is_numeric($val)) {
            $num = (float) $val;
        } elseif (is_string($val)) {
            preg_match('/([\d\.]+)\s*(TB|GB|MB|KB|B|bytes|gigabytes|megabytes|terabytes)?/i', $val, $matches);
            if (! empty($matches[1])) {
                $num = (float) $matches[1];
                $unit = isset($matches[2]) ? strtolower($matches[2]) : 'gb';
                if (strpos($unit, 'tb') !== false || strpos($unit, 'terabytes') !== false) {
                    return $num * 1024.0;
                }
                if (strpos($unit, 'mb') !== false || strpos($unit, 'megabytes') !== false) {
                    return $num / 1024.0;
                }
                if (strpos($unit, 'kb') !== false) {
                    return $num / (1024.0 * 1024.0);
                }
                if (strpos($unit, 'b') !== false && strpos($unit, 'gb') === false) {
                    return $num / (1024.0 * 1024.0 * 1024.0);
                }

                return $num;
            }

            return 0.0;
        } else {
            return 0.0;
        }

        // Heuristic fallback scale detection
        if ($num > 1000000000) {
            return $num / (1024.0 * 1024.0 * 1024.0);
        } elseif ($num > 10000) {
            return $num / 1024.0;
        }

        return $num;
    }

    /**
     * Parse GPU name which can be an array of GPU objects or strings, or a simple string.
     */
    private function parseGpuName(mixed $value)
    {
        if (is_array($value)) {
            $names = [];
            foreach ($value as $item) {
                if (is_array($item)) {
                    $name = $this->getNestedValue($item, 'Name')
                        ?? $this->getNestedValue($item, 'name')
                        ?? $this->getNestedValue($item, 'model')
                        ?? null;
                    if ($name && is_string($name)) {
                        $names[] = $name;
                    }
                } elseif (is_string($item)) {
                    $names[] = $item;
                }
            }

            return implode(', ', $names);
        }

        return is_string($value) ? $value : null;
    }

    // --- Dynamic Self-Healing Accessors ---

    public function getComputerNameAttribute(mixed $value)
    {
        if (empty($value) || $value === 'N/A') {
            return $this->resolveFromRawJson('computer_name') ?? $value;
        }

        return $value;
    }

    public function getUsernameAttribute(mixed $value)
    {
        if (empty($value) || $value === 'N/A') {
            return $this->resolveFromRawJson('username') ?? $value;
        }

        return $value;
    }

    public function getIpAddressAttribute(mixed $value)
    {
        if (empty($value) || $value === 'N/A') {
            return $this->resolveFromRawJson('ip_address') ?? $value;
        }

        return $value;
    }

    public function getMacAddressAttribute(mixed $value)
    {
        if (empty($value) || $value === 'N/A') {
            return $this->resolveFromRawJson('mac_address') ?? $value;
        }

        return $value;
    }

    public function getOsNameAttribute(mixed $value)
    {
        if (empty($value) || $value === 'N/A') {
            return $this->resolveFromRawJson('os_name') ?? $value;
        }

        return $value;
    }

    public function getCpuNameAttribute(mixed $value)
    {
        if (empty($value) || $value === 'N/A') {
            return $this->resolveFromRawJson('cpu_name') ?? $value;
        }

        return $value;
    }

    public function getCpuCoresAttribute(mixed $value)
    {
        if (empty($value)) {
            return $this->resolveFromRawJson('cpu_cores') ?? $value;
        }

        return $value;
    }

    public function getCpuThreadsAttribute(mixed $value)
    {
        if (empty($value)) {
            return $this->resolveFromRawJson('cpu_threads') ?? $value;
        }

        return $value;
    }

    public function getRamCapacityAttribute(mixed $value)
    {
        if (empty($value) || $value == 0 || $value == 0.0) {
            return $this->resolveFromRawJson('ram_capacity') ?? $value;
        }

        return $value;
    }

    public function getGpuNameAttribute(mixed $value)
    {
        if (empty($value) || $value === 'N/A') {
            return $this->resolveFromRawJson('gpu_name') ?? $value;
        }

        return $value;
    }

    public function getStorageCapacityAttribute(mixed $value)
    {
        if (empty($value) || $value == 0 || $value == 0.0) {
            return $this->resolveFromRawJson('storage_capacity') ?? $value;
        }

        return $value;
    }

    /**
     * Sync the raw_json payload and computer specs into normalized database tables
     * (computers, products, memory_cards, storage).
     */
    /**
     * Sync the raw_json payload and computer specs into normalized database tables
     * (computers, products, product_assignments, memory_cards, storage).
     */
    public function syncToNormalizedDatabase(): void
    {
        // 0. Sync Employee & Department into normalized tables
        $empName = trim($this->username ?? '');
        $deptName = trim($this->department ?? '');

        $employeeId = null;
        if (! empty($empName) && strtolower($empName) !== 'n/a' && strtolower($empName) !== 'unknown') {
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

            $employeeId = $employee->id;
        }

        $mac = strtolower(trim($this->mac_address ?? ''));
        if (empty($mac) || $mac === 'n/a' || $mac === '00:00:00:00:00:00' || $mac === 'ff:ff:ff:ff:ff:ff') {
            return;
        }

        /** @var array<string, mixed> $raw */
        $raw = is_array($this->raw_json) ? $this->raw_json : [];

        $computerData = [
            'ip_address' => $this->ip_address ?: '127.0.0.1',
        ];
        if ($employeeId) {
            $computerData['employee_id'] = $employeeId;
        }

        $computer = Computer::updateOrCreate(
            ['mac_address' => $mac],
            $computerData
        );

        $assignProduct = function (?Product $product, ?string $serialNumber = null) use ($computer) {
            if (! $product) {
                return;
            }
            ProductAssignment::firstOrCreate(
                [
                    'product_id' => $product->id,
                    'computer_id' => $computer->id,
                ],
                [
                    'serial_number' => $serialNumber,
                ]
            );
        };

        // 1. BIOS
        $biosSerial = trim($raw['BIOS']['SerialNumber'] ?? '');
        $biosName = trim(($raw['BIOS']['Manufacturer'] ?? '').' '.($biosSerial ?: ''));
        if (! empty($biosName) && $biosName !== 'None') {
            $biosProduct = Product::firstOrCreate(['name' => $biosName], ['type' => 'BIOS']);
            $assignProduct($biosProduct, $biosSerial ?: null);
        }

        // 2. Motherboard
        $mbSerial = trim($raw['Motherboard']['SerialNumber'] ?? '');
        $mbName = trim(($raw['Motherboard']['Manufacturer'] ?? '').' '.($raw['Motherboard']['Product'] ?? ''));
        if (! empty($mbName) && $mbName !== 'None') {
            $mbProduct = Product::firstOrCreate(['name' => $mbName], ['type' => 'Motherboard']);
            $assignProduct($mbProduct, $mbSerial ?: null);
        }

        // 3. CPU
        $cpuName = trim($this->cpu_name ?? $raw['CPU']['Name'] ?? '');
        if (! empty($cpuName) && $cpuName !== 'Awaiting Agent Scan') {
            $cpuProduct = Product::firstOrCreate(['name' => $cpuName], ['type' => 'CPU']);
            $assignProduct($cpuProduct);
        }

        // 4. GPU
        $gpuRaw = is_array($raw['GPU'] ?? null) ? ($raw['GPU'][0] ?? $raw['GPU']) : [];
        $gpuName = trim($this->gpu_name ?? $gpuRaw['Name'] ?? '');
        if (! empty($gpuName) && $gpuName !== 'N/A') {
            $gpuProduct = Product::firstOrCreate(['name' => $gpuName], ['type' => 'GPU']);
            $assignProduct($gpuProduct);
        }

        // 5. RAM Sticks
        $ramSticks = $raw['RAM']['Sticks'] ?? [];
        if (is_array($ramSticks)) {
            foreach ($ramSticks as $stick) {
                if (! is_array($stick)) {
                    continue;
                }
                $ramName = trim(($stick['PartNumber'] ?? 'RAM Stick').' '.($stick['CapacityGB'] ?? '').'GB '.($stick['BankLabel'] ?? ''));
                $ramSerial = trim($stick['SerialNumber'] ?? '');
                if (! empty($ramName)) {
                    $ramProd = Product::firstOrCreate(['name' => $ramName], ['type' => 'RAM']);
                    $assignProduct($ramProd, $ramSerial ?: null);
                    MemoryCard::firstOrCreate([
                        'computer_id' => $computer->id,
                        'product_id' => $ramProd->id,
                    ]);
                }
            }
        }

        // 6. Storage Drives
        $drives = $raw['Storage']['Drives'] ?? [];
        if (is_array($drives)) {
            foreach ($drives as $drive) {
                if (! is_array($drive)) {
                    continue;
                }
                $driveName = trim(($drive['Model'] ?? 'Storage Drive').' '.($drive['SizeGB'] ?? '').'GB ('.($drive['MediaType'] ?? 'SSD').')');
                $driveSerial = trim($drive['SerialNumber'] ?? '');
                if (! empty($driveName)) {
                    $driveProd = Product::firstOrCreate(['name' => $driveName], ['type' => 'Storage']);
                    $assignProduct($driveProd, $driveSerial ?: null);
                    Storage::firstOrCreate([
                        'computer_id' => $computer->id,
                        'product_id' => $driveProd->id,
                    ]);
                }
            }
        }
    }
}
