<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;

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

    private function getFieldConfig(): array
    {
        return [
            'computer_name' => [
                'candidates' => [
                    'Computer.Name', 'System.Name', 'Host.Name',
                    'computer_name', 'computerName', 'hostname',
                    'host_name', 'machine_name', 'machineName', 'name',
                ],
                'validate' => fn ($val) => is_string($val) && strtolower($val) !== 'unknown' && strtolower($val) !== 'none',
                'fallback' => 'importer',
            ],
            'username' => [
                'candidates' => [
                    'Computer.User', 'Computer.Username', 'System.User',
                    'username', 'user', 'user_name', 'owner',
                ],
                'validate' => fn ($val) => is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown',
            ],
            'ip_address' => [
                'candidates' => [
                    'Network.IPAddress', 'Network.IPv4', 'Network.IP',
                    'IPAddress', 'ip_address', 'ipaddress', 'ip', 'ipv4',
                ],
                'validate' => fn ($val) => is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown',
            ],
            'mac_address' => [
                'candidates' => ['Network.MAC', 'mac_address', 'macaddress', 'mac'],
                'validate' => fn ($val) => $this->validateMacAddress($val),
            ],
            'os_name' => [
                'candidates' => [
                    'OperatingSystem.Name', 'OperatingSystem.Caption',
                    'os_name', 'osname', 'os', 'operating_system', 'operatingsystem',
                ],
                'validate' => fn ($val) => is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown',
            ],
            'cpu_name' => [
                'candidates' => ['CPU.Name', 'cpu_name', 'cpuname', 'cpu', 'processor', 'processor_name'],
                'validate' => fn ($val) => is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown',
            ],
            'cpu_cores' => [
                'candidates' => ['CPU.NumberOfCores', 'CPU.Cores', 'cpu_cores', 'cores', 'numberofcores', 'NumberOfCores'],
                'validate' => fn ($val) => $val !== null && is_numeric($val) && (int) $val > 0,
                'cast' => 'int',
            ],
            'cpu_threads' => [
                'candidates' => ['CPU.NumberOfLogicalProcessors', 'CPU.Threads', 'cpu_threads', 'threads', 'numberoflogicalprocessors', 'NumberOfLogicalProcessors'],
                'validate' => fn ($val) => $val !== null && is_numeric($val) && (int) $val > 0,
                'cast' => 'int',
            ],
            'gpu_name' => [
                'candidates' => ['GPU', 'gpu_name', 'gpuname', 'gpu', 'graphics', 'Monitor'],
                'validate' => fn ($val) => $val !== null,
                'parse' => fn ($val, $key) => $key === 'Monitor' ? $this->parseMonitorNames($val) : $this->parseGpuName($val),
            ],
            'ram_capacity' => [
                'candidates' => ['Memory', 'ram_capacity', 'ramcapacity', 'ram', 'memory', 'RAM'],
                'validate' => fn ($val) => $val !== null,
                'parse' => fn ($val) => $this->parseRamCapacity($val),
                'default' => 0.0,
            ],
            'storage_capacity' => [
                'candidates' => ['Storage', 'storage_capacity', 'storagecapacity', 'storage', 'disk', 'disks'],
                'validate' => fn ($val) => $val !== null,
                'parse' => fn ($val) => $this->parseStorageCapacity($val),
                'default' => 0.0,
            ],
        ];
    }

    private function getAdditionalContext(): array
    {
        return [
            'x-computer-name' => null,
            'x-file-name' => null,
            'filename' => null,
            'computer_name' => null,
        ];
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

        $additional = array_merge($this->getAdditionalContext(), array_change_key_case($additional, CASE_LOWER));

        $config = $this->getFieldConfig()[$field] ?? null;
        if (! $config) {
            return null;
        }

        foreach ($config['candidates'] as $candidate) {
            $val = $this->getNestedValue($raw, $candidate);
            if (isset($config['validate']) && ! ($config['validate'])($val)) {
                continue;
            }

            if (isset($config['parse'])) {
                return ($config['parse'])($val, $candidate);
            }

            if (isset($config['cast'])) {
                return ($config['cast'] === 'int') ? (int) $val : $val;
            }

            return $val;
        }

        if ($field === 'computer_name') {
            return $this->resolveComputerName($additional);
        }

        return $config['default'] ?? null;
    }

    private function resolveComputerName(array $additional): string
    {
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
    }

    private function validateMacAddress(mixed $val): bool
    {
        if ($val === null || $val === '') {
            return false;
        }

        if (is_array($val)) {
            foreach ($val as $m) {
                if (is_string($m) && ! empty($m) && strtolower($m) !== 'none' && strtolower($m) !== 'unknown') {
                    return true;
                }
            }

            return false;
        }

        return is_string($val) && strtolower($val) !== 'none' && strtolower($val) !== 'unknown';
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
            // New flat array format: [{"Name":"TEAMGROUP-UD4-3200 8 GB","SerialNumber":"..."}]
            if (isset($value[0]) && is_array($value[0])) {
                $total = 0.0;
                foreach ($value as $item) {
                    $name = $this->getNestedValue($item, 'Name')
                        ?? $this->getNestedValue($item, 'name')
                        ?? '';
                    $total += $this->parseCapacityValue($name);
                }

                return $total;
            }
        }

        return $this->parseCapacityValue($value);
    }

    /**
     * Parse storage capacity which can be an array of disk objects or a single value.
     */
    private function parseStorageCapacity(mixed $value)
    {
        if (is_array($value)) {
            // New flat array format: [{"Name":"Samsung SSD 970 EVO Plus 500GB","SerialNumber":"..."}]
            if (isset($value[0]) && is_array($value[0])) {
                $total = 0.0;
                foreach ($value as $item) {
                    $name = $this->getNestedValue($item, 'Name')
                        ?? $this->getNestedValue($item, 'name')
                        ?? '';
                    $total += $this->parseCapacityValue($name);
                }

                return $total;
            }
        }

        return $this->parseCapacityValue($value);
    }

    /**
     * Core converter of numeric values or size-annotated strings into GB.
     */
    private function parseCapacityValue(mixed $val): float
    {
        if (is_numeric($val)) {
            $num = (float) $val;
        } elseif (is_string($val)) {
            preg_match('/([\d\.]+)\s*(TB|GB|MB|KB|B|bytes|gigabytes|megabytes|terabytes)?/i', $val, $matches);
            if (empty($matches[1])) {
                return 0.0;
            }

            $num = (float) $matches[1];
            $unit = strtolower($matches[2] ?? 'gb');

            if (str_contains($unit, 'tb') || str_contains($unit, 'terabytes')) {
                return $num * 1024.0;
            }
            if (str_contains($unit, 'mb') || str_contains($unit, 'megabytes')) {
                return $num / 1024.0;
            }
            if (str_contains($unit, 'kb')) {
                return $num / (1024.0 * 1024.0);
            }
            if (str_contains($unit, 'b') && ! str_contains($unit, 'gb')) {
                return $num / (1024.0 * 1024.0 * 1024.0);
            }

            return $num;
        } else {
            return 0.0;
        }

        // Heuristic fallback: detect scale from magnitude
        if ($num > 1000000000) {
            return $num / (1024.0 * 1024.0 * 1024.0);
        }
        if ($num > 10000) {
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

    /**
     * Parse Monitor names from array of monitor objects.
     */
    private function parseMonitorNames(mixed $value): ?string
    {
        if (is_array($value)) {
            $names = [];
            foreach ($value as $item) {
                if (is_array($item)) {
                    $name = $this->getNestedValue($item, 'Name')
                        ?? $this->getNestedValue($item, 'name')
                        ?? null;
                    if ($name && is_string($name)) {
                        $names[] = $name;
                    }
                } elseif (is_string($item)) {
                    $names[] = $item;
                }
            }

            return ! empty($names) ? implode(', ', $names) : null;
        }

        return null;
    }

    // --- Dynamic Self-Healing Accessors ---

    public function getComputerNameAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'computer_name');
    }

    public function getUsernameAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'username');
    }

    public function getIpAddressAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'ip_address');
    }

    public function getMacAddressAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'mac_address');
    }

    public function getOsNameAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'os_name');
    }

    public function getCpuNameAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'cpu_name');
    }

    public function getCpuCoresAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'cpu_cores', treatNaAsMissing: false);
    }

    public function getCpuThreadsAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'cpu_threads', treatNaAsMissing: false);
    }

    public function getRamCapacityAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'ram_capacity', treatZeroAsMissing: true);
    }

    public function getGpuNameAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'gpu_name');
    }

    public function getStorageCapacityAttribute(mixed $value)
    {
        return $this->selfHeal($value, 'storage_capacity', treatZeroAsMissing: true);
    }

    private function selfHeal(mixed $value, string $field, bool $treatNaAsMissing = true, bool $treatZeroAsMissing = false): mixed
    {
        $isEmpty = empty($value);
        $isNa = $treatNaAsMissing && $value === 'N/A';
        $isZero = $treatZeroAsMissing && ($value == 0 || $value == 0.0);

        if ($isEmpty || $isNa || $isZero) {
            return $this->resolveFromRawJson($field) ?? $value;
        }

        return $value;
    }

    /**
     * Sync the raw_json payload and computer specs into normalized database tables
     * (computers, products, product_assignments, memory_cards, storage).
     */
    public function syncToNormalizedDatabase(): void
    {
        Log::debug('syncToNormalizedDatabase started', [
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
        Log::debug('syncToNormalizedDatabase mac check', [
            'mac' => $mac,
            'will_skip' => empty($mac) || $mac === 'n/a' || $mac === '00:00:00:00:00:00' || $mac === 'ff:ff:ff:ff:ff:ff',
        ]);

        if (empty($mac) || $mac === 'n/a' || $mac === '00:00:00:00:00:00' || $mac === 'ff:ff:ff:ff:ff:ff') {
            return;
        }

        /** @var array<string, mixed> $raw */
        $raw = is_array($this->raw_json) ? $this->raw_json : [];

        Log::debug('syncToNormalizedDatabase raw_json structure', [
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

        Log::debug('syncToNormalizedDatabase creating/updating computer', [
            'mac' => $mac,
            'data' => $computerData,
        ]);

        $computer = Computer::updateOrCreate(
            ['mac_address' => $mac],
            $computerData
        );

        Log::debug('syncToNormalizedDatabase computer result', [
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
        $normalizeSerial = function (?string $serial, ?string $spec = null): ?string {
            if ($serial === null) {
                return ($spec === 'Motherboard') ? 'None' : null;
            }
            $trimmed = trim($serial);
            if ($trimmed === '' || strtolower($trimmed) === 'n/a' || strtolower($trimmed) === 'none') {
                return ($spec === 'Motherboard') ? 'None' : null;
            }

            return $trimmed;
        };

        $this->syncBios($raw, $assignProduct);
        $this->syncMotherboard($raw, $assignProduct, $normalizeSerial);
        $this->syncCpu($raw, $assignProduct, $normalizeSerial);
        $this->syncGpu($raw, $assignProduct, $normalizeSerial);
        $this->syncOperatingSystem($raw, $assignProduct);
        $this->syncRam($raw, $computer, $assignProduct, $normalizeSerial);
        $this->syncStorage($raw, $computer, $assignProduct, $normalizeSerial);
        $this->syncMonitors($raw, $computer, $assignProduct, $normalizeSerial);

        Log::debug('syncToNormalizedDatabase completed successfully');
    }

    private function syncBios(array $raw, callable $assignProduct): void
    {
        $biosName = trim($raw['BIOS']['Name'] ?? $raw['BIOS']['Manufacturer'] ?? '');
        if (empty($biosName) || strtolower($biosName) === 'unknown') {
            return;
        }

        $biosProduct = Product::firstOrCreate(['name' => $biosName, 'type' => 'BIOS']);
        $assignProduct($biosProduct);
        Log::debug('syncToNormalizedDatabase BIOS product', [
            'product_id' => $biosProduct->id,
            'name' => $biosProduct->name,
        ]);
    }

    private function syncMotherboard(array $raw, callable $assignProduct, callable $normalizeSerial): void
    {
        $mbProductName = trim($raw['Motherboard']['Name'] ?? $raw['Motherboard']['Product'] ?? '');
        if (empty($mbProductName) || strtolower($mbProductName) === 'unknown') {
            return;
        }

        $mbSerial = trim($raw['Motherboard']['SerialNumber'] ?? '');
        $mbProduct = Product::firstOrCreate(['name' => $mbProductName, 'type' => 'Motherboard']);
        $assignProduct($mbProduct, $normalizeSerial($mbSerial, 'Motherboard'));
        Log::debug('syncToNormalizedDatabase Motherboard product', [
            'product_id' => $mbProduct->id,
            'name' => $mbProduct->name,
        ]);
    }

    private function syncCpu(array $raw, callable $assignProduct, callable $normalizeSerial): void
    {
        $cpuData = $raw['CPU'] ?? null;
        if ($cpuData && is_array($cpuData) && isset($cpuData[0])) {
            $cpuData = $cpuData[0];
        }

        $cpuName = trim($this->cpu_name ?? ($cpuData['Name'] ?? ''));
        if (empty($cpuName) || $cpuName === 'Awaiting Agent Scan' || strtolower($cpuName) === 'unknown') {
            return;
        }

        $cpuSerial = trim($cpuData['SerialNumber'] ?? '');
        $cpuProduct = Product::firstOrCreate(['name' => $cpuName, 'type' => 'CPU']);
        $assignProduct($cpuProduct, $normalizeSerial($cpuSerial, 'CPU'));
        Log::debug('syncToNormalizedDatabase CPU product', [
            'product_id' => $cpuProduct->id,
            'name' => $cpuProduct->name,
            'serial' => $cpuSerial,
        ]);
    }

    private function syncGpu(array $raw, callable $assignProduct, callable $normalizeSerial): void
    {
        $gpuList = $raw['GPU'] ?? [];
        if (! is_array($gpuList)) {
            return;
        }

        // Normalize to a list: if it's a single associative array, wrap it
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
            $assignProduct($gpuProduct, $normalizeSerial($gpuSerial, 'GPU'));
            Log::debug('syncToNormalizedDatabase GPU product', [
                'product_id' => $gpuProduct->id,
                'name' => $gpuProduct->name,
                'serial' => $gpuSerial,
            ]);
        }
    }

    private function syncOperatingSystem(array $raw, callable $assignProduct): void
    {
        $osName = trim($raw['OperatingSystem']['Name'] ?? '');
        if (empty($osName) || strtolower($osName) === 'unknown' || strtolower($osName) === 'n/a') {
            return;
        }

        $osProduct = Product::firstOrCreate(['name' => $osName, 'type' => 'OS']);
        $assignProduct($osProduct);
        Log::debug('syncToNormalizedDatabase OS product', [
            'product_id' => $osProduct->id,
            'name' => $osProduct->name,
        ]);
    }

    private function syncRam(array $raw, Computer $computer, callable $assignProduct, callable $normalizeSerial): void
    {
        // New flat array format: [{"Name":"TEAMGROUP-UD4-3200 8 GB","SerialNumber":"..."}]
        $ramSticks = $raw['RAM'] ?? [];
        if (! is_array($ramSticks) || ! isset($ramSticks[0]) || ! is_array($ramSticks[0])) {
            return;
        }

        foreach ($ramSticks as $i => $stick) {
            if (! is_array($stick)) {
                continue;
            }

            $ramName = trim($stick['Name'] ?? '');
            if (empty($ramName) || strtolower($ramName) === 'n/a') {
                continue;
            }

            $ramSerial = trim($stick['SerialNumber'] ?? '');
            $ramProd = Product::firstOrCreate(['name' => $ramName, 'type' => 'RAM']);
            $assignProduct($ramProd, $normalizeSerial($ramSerial, 'RAM'));
            MemoryCard::firstOrCreate([
                'computer_id' => $computer->id,
                'product_id' => $ramProd->id,
            ]);
            Log::debug('syncToNormalizedDatabase RAM product', [
                'index' => $i,
                'product_id' => $ramProd->id,
                'name' => $ramProd->name,
                'serial' => $ramSerial,
            ]);
        }
    }

    private function syncStorage(array $raw, Computer $computer, callable $assignProduct, callable $normalizeSerial): void
    {
        // New flat array format: [{"Name":"Samsung SSD 970 EVO Plus 500GB","SerialNumber":"..."}]
        $drives = $raw['Storage'] ?? [];
        if (! is_array($drives) || ! isset($drives[0]) || ! is_array($drives[0])) {
            return;
        }

        foreach ($drives as $i => $drive) {
            if (! is_array($drive)) {
                continue;
            }

            $driveModel = trim($drive['Name'] ?? '');
            if (empty($driveModel) || strtolower($driveModel) === 'n/a') {
                continue;
            }

            $driveSerial = trim($drive['SerialNumber'] ?? '');
            $driveProd = Product::firstOrCreate(['name' => $driveModel, 'type' => 'Storage']);
            $assignProduct($driveProd, $normalizeSerial($driveSerial, 'Storage'));
            Storage::firstOrCreate([
                'computer_id' => $computer->id,
                'product_id' => $driveProd->id,
            ]);
            Log::debug('syncToNormalizedDatabase Storage product', [
                'index' => $i,
                'product_id' => $driveProd->id,
                'name' => $driveProd->name,
                'serial' => $driveSerial,
            ]);
        }
    }

    private function syncMonitors(array $raw, Computer $computer, callable $assignProduct, callable $normalizeSerial): void
    {
        $monitors = $raw['Monitor'] ?? [];
        if (! is_array($monitors) || ! isset($monitors[0]) || ! is_array($monitors[0])) {
            return;
        }

        foreach ($monitors as $i => $monitor) {
            if (! is_array($monitor)) {
                continue;
            }

            $monitorName = trim($monitor['Name'] ?? '');
            if (empty($monitorName) || strtolower($monitorName) === 'n/a') {
                continue;
            }

            $monitorSerial = trim($monitor['SerialNumber'] ?? '');
            $monitorProd = Product::firstOrCreate(['name' => $monitorName, 'type' => 'Monitor']);
            $assignProduct($monitorProd, $normalizeSerial($monitorSerial, 'Monitor'));
            Log::debug('syncToNormalizedDatabase Monitor product', [
                'index' => $i,
                'product_id' => $monitorProd->id,
                'name' => $monitorProd->name,
                'serial' => $monitorSerial,
            ]);
        }
    }
}
