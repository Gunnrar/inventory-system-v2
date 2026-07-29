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
                    if ($val === null || $val === '') {
                        continue;
                    }
                    // Handle array of MACs (e.g. from SSH scan) — take the first physical one
                    if (is_array($val)) {
                        foreach ($val as $m) {
                            if (is_string($m) && ! empty($m) && strtolower($m) !== 'none' && strtolower($m) !== 'unknown') {
                                return $m;
                            }
                        }
                        continue;
                    }
                    if (is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown') {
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
     * (computers, products, product_assignments, memory_cards, storage).
     */
    public function syncToNormalizedDatabase(): void
    {
        \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase started', [
            'id' => $this->id,
            'computer_name' => $this->computer_name,
            'mac_address_raw' => $this->mac_address,
            'has_raw_json' => ! empty($this->raw_json),
        ]);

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
        \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase mac check', [
            'mac' => $mac,
            'will_skip' => empty($mac) || $mac === 'n/a' || $mac === '00:00:00:00:00:00' || $mac === 'ff:ff:ff:ff:ff:ff',
        ]);

        if (empty($mac) || $mac === 'n/a' || $mac === '00:00:00:00:00:00' || $mac === 'ff:ff:ff:ff:ff:ff') {
            return;
        }

        /** @var array<string, mixed> $raw */
        $raw = is_array($this->raw_json) ? $this->raw_json : [];

        \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase raw_json structure', [
            'keys' => array_keys($raw),
            'computer_name_raw' => $raw['Computer']['Name'] ?? 'NOT FOUND',
            'bios' => isset($raw['BIOS']),
            'motherboard' => isset($raw['Motherboard']),
            'cpu' => isset($raw['CPU']),
            'gpu' => isset($raw['GPU']),
            'os' => isset($raw['OperatingSystem']),
            'ram' => isset($raw['RAM']),
            'storage' => isset($raw['Storage']),
        ]);

        // Resolve computer name from raw_json
        $computerName = trim($raw['Computer']['Name'] ?? $this->computer_name ?? 'Unknown');

        $computerData = [
            'name' => $computerName,
            'ip_address' => $this->ip_address ?: '127.0.0.1',
        ];
        if ($employeeId) {
            $computerData['employee_id'] = $employeeId;
        }

        \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase creating/updating computer', [
            'mac' => $mac,
            'data' => $computerData,
        ]);

        $computer = Computer::updateOrCreate(
            ['mac_address' => $mac],
            $computerData
        );

        \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase computer result', [
            'computer_id' => $computer->id,
            'was_recently_created' => $computer->wasRecentlyCreated,
        ]);

        /**
         * Assign a product to this computer via product_assignments.
         *
         * For products with a serial number (e.g. RAM sticks, storage drives),
         * the serial is included in the unique match so each unique serial
         * gets its own assignment row. For products without a serial (e.g. CPU, GPU, OS),
         * the serial is null, which still allows only one assignment per product per computer.
         */
        $assignProduct = function (?Product $product, ?string $serialNumber = null) use ($computer) {
            if (! $product) {
                return;
            }
            ProductAssignment::firstOrCreate(
                [
                    'product_id' => $product->id,
                    'computer_id' => $computer->id,
                    'serial_number' => $serialNumber,
                ]
            );
        };

        /**
         * Normalize a serial number value.
         * Returns null for empty, whitespace-only, "N/A", or "None" values.
         */
        $normalizeSerial = function (?string $serial): ?string {
            if ($serial === null) {
                return null;
            }
            $trimmed = trim($serial);
            if ($trimmed === '' || strtolower($trimmed) === 'n/a' || strtolower($trimmed) === 'none') {
                return null;
            }
            return $trimmed;
        };

        /**
         * Find or create a product for a physical component identified by serial number.
         *
         * For serialized components (RAM, Storage), each unique serial gets its own
         * product record so that two physically distinct components with the same model
         * number are treated as separate products throughout the normalization process.
         *
         * If the same serial is found on a different computer, treat it as a hardware
         * move by updating the existing assignment's computer_id.
         *
         * If the serial is null/empty/N/A, fall back to non-serialized behavior
         * (one product per name+type) since there is no reliable way to distinguish
         * one identical component from another.
         */
        $findOrCreatePhysicalProduct = function (string $name, string $type, ?string $serial) use ($computer, $normalizeSerial) {
            $normalizedSerial = $normalizeSerial($serial);

            if ($normalizedSerial !== null) {
                // Look for an existing assignment with this serial number and product type
                $existingAssignment = ProductAssignment::where('serial_number', $normalizedSerial)
                    ->whereHas('product', fn ($q) => $q->where('type', $type))
                    ->first();

                if ($existingAssignment) {
                    // If the component moved to a different computer, update the assignment
                    if ($existingAssignment->computer_id !== $computer->id) {
                        $existingAssignment->update(['computer_id' => $computer->id]);
                    }
                    return $existingAssignment->product;
                }

                // No existing assignment — create a new product for this physical component
                return Product::create(['name' => $name, 'type' => $type]);
            }

            // No serial — fall back to non-serialized behavior (one product per name+type)
            return Product::firstOrCreate(['name' => $name, 'type' => $type]);
        };

        // 1. BIOS — use Manufacturer as product name, type = BIOS
        $biosManufacturer = trim($raw['BIOS']['Manufacturer'] ?? '');
        $biosSerial = trim($raw['BIOS']['SerialNumber'] ?? '');
        if (! empty($biosManufacturer) && strtolower($biosManufacturer) !== 'unknown') {
            $biosProduct = Product::firstOrCreate(
                ['name' => $biosManufacturer, 'type' => 'BIOS']
            );
            $assignProduct($biosProduct, $biosSerial ?: null);
            \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase BIOS product', [
                'product_id' => $biosProduct->id,
                'name' => $biosProduct->name,
            ]);
        }

        // 2. Motherboard — use Product as product name, type = Motherboard
        $mbProductName = trim($raw['Motherboard']['Product'] ?? '');
        $mbSerial = trim($raw['Motherboard']['SerialNumber'] ?? '');
        if (! empty($mbProductName) && strtolower($mbProductName) !== 'unknown') {
            $mbProduct = Product::firstOrCreate(
                ['name' => $mbProductName, 'type' => 'Motherboard']
            );
            $assignProduct($mbProduct, $mbSerial ?: null);
            \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase Motherboard product', [
                'product_id' => $mbProduct->id,
                'name' => $mbProduct->name,
            ]);
        }

        // 3. CPU — type = CPU
        $cpuName = trim($this->cpu_name ?? $raw['CPU']['Name'] ?? '');
        if (! empty($cpuName) && $cpuName !== 'Awaiting Agent Scan' && strtolower($cpuName) !== 'unknown') {
            $cpuProduct = Product::firstOrCreate(
                ['name' => $cpuName, 'type' => 'CPU']
            );
            $assignProduct($cpuProduct);
            \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase CPU product', [
                'product_id' => $cpuProduct->id,
                'name' => $cpuProduct->name,
            ]);
        }

        // 4. GPU — type = GPU; handle multiple GPUs
        $gpuList = $raw['GPU'] ?? [];
        if (is_array($gpuList)) {
            // Normalize to a list: if it's a single associative array, wrap it
            if (isset($gpuList['Name'])) {
                $gpuList = [$gpuList];
            }
            foreach ($gpuList as $gpu) {
                if (! is_array($gpu)) {
                    continue;
                }
                $gpuName = trim($gpu['Name'] ?? '');
                if (! empty($gpuName) && strtolower($gpuName) !== 'n/a' && strtolower($gpuName) !== 'unknown') {
                    $gpuProduct = Product::firstOrCreate(
                        ['name' => $gpuName, 'type' => 'GPU']
                    );
                    $assignProduct($gpuProduct);
                    \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase GPU product', [
                        'product_id' => $gpuProduct->id,
                        'name' => $gpuProduct->name,
                    ]);
                }
            }
        }

        // 5. Operating System — type = OS
        $osName = trim($raw['OperatingSystem']['Name'] ?? '');
        if (! empty($osName) && strtolower($osName) !== 'unknown' && strtolower($osName) !== 'n/a') {
            $osProduct = Product::firstOrCreate(
                ['name' => $osName, 'type' => 'OS']
            );
            $assignProduct($osProduct);
            \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase OS product', [
                'product_id' => $osProduct->id,
                'name' => $osProduct->name,
            ]);
        }

        // 6. RAM Sticks — type = RAM; each stick is its own assignment with unique serial
        $ramSticks = $raw['RAM']['Sticks'] ?? [];
        if (is_array($ramSticks)) {
            foreach ($ramSticks as $i => $stick) {
                if (! is_array($stick)) {
                    continue;
                }
                $ramPartNumber = trim($stick['PartNumber'] ?? '');
                $ramSerial = trim($stick['SerialNumber'] ?? '');
                if (empty($ramPartNumber) || strtolower($ramPartNumber) === 'n/a') {
                    continue;
                }
                $ramProd = $findOrCreatePhysicalProduct($ramPartNumber, 'RAM', $ramSerial);
                $assignProduct($ramProd, $normalizeSerial($ramSerial));
                MemoryCard::firstOrCreate([
                    'computer_id' => $computer->id,
                    'product_id' => $ramProd->id,
                ]);
                \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase RAM product', [
                    'index' => $i,
                    'product_id' => $ramProd->id,
                    'name' => $ramProd->name,
                    'serial' => $ramSerial,
                ]);
            }
        }

        // 7. Storage Drives — type = Storage; each drive is its own assignment with unique serial
        $drives = $raw['Storage']['Drives'] ?? [];
        if (is_array($drives)) {
            foreach ($drives as $i => $drive) {
                if (! is_array($drive)) {
                    continue;
                }
                $driveModel = trim($drive['Model'] ?? '');
                $driveSerial = trim($drive['SerialNumber'] ?? '');
                if (empty($driveModel) || strtolower($driveModel) === 'n/a') {
                    continue;
                }
                $driveProd = $findOrCreatePhysicalProduct($driveModel, 'Storage', $driveSerial);
                $assignProduct($driveProd, $normalizeSerial($driveSerial));
                Storage::firstOrCreate([
                    'computer_id' => $computer->id,
                    'product_id' => $driveProd->id,
                ]);
                \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase Storage product', [
                    'index' => $i,
                    'product_id' => $driveProd->id,
                    'name' => $driveProd->name,
                    'serial' => $driveSerial,
                ]);
            }
        }

        \Illuminate\Support\Facades\Log::debug('syncToNormalizedDatabase completed successfully');
    }
}
