<?php

namespace App\Services;

/**
 * Responsible for extracting normalized values from a raw hardware inventory
 * JSON payload. This service has no knowledge of the database — it only
 * parses raw JSON and returns the extracted values as a map.
 */
class ComputerSpecParserService
{
    /**
     * Parse a raw inventory JSON payload and extract the normalized fields.
     *
     * @param  array<string, mixed>  $rawJson
     * @param  array<string, mixed>  $additional  Additional context (e.g. computer name, filename).
     * @return array<string, mixed>
     */
    public function parse(array $rawJson, array $additional = []): array
    {
        $additional = array_merge($this->getAdditionalContext(), array_change_key_case($additional, CASE_LOWER));
        $resolved = [];

        foreach (array_keys($this->getFieldConfig()) as $field) {
            $resolved[$field] = $this->resolveFromRawJson($field, $rawJson, $additional);
        }

        return $resolved;
    }

    /**
     * Dynamically resolve a single field value from the raw JSON payload.
     *
     * @param  array<string, mixed>  $additional
     */
    private function resolveFromRawJson(string $field, mixed $raw = null, array $additional = []): mixed
    {
        if (! is_array($raw)) {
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

    /**
     * @return array<string, array<string, mixed>>
     */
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

    /**
     * @return array<string, mixed>
     */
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
     * @param  array<string, mixed>  $additional
     */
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
    private function getNestedValue(mixed $array, string $path): mixed
    {
        if (! is_array($array)) {
            return null;
        }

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
    private function parseRamCapacity(mixed $value): float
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
    private function parseStorageCapacity(mixed $value): float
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
    private function parseGpuName(mixed $value): ?string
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

            // Windows reports every Win32_VideoController, which usually
            // includes both an on-board/integrated chip (e.g. Intel HD/UHD
            // Graphics, AMD Radeon(TM) Graphics) and the discrete/main card.
            // Put the main/discrete GPU first so it is what shows up in the
            // gpu_name column, keeping the integrated one available after it.
            $discrete = [];
            $integrated = [];
            foreach ($names as $name) {
                if ($this->isOnBoardGpu($name)) {
                    $integrated[] = $name;
                } else {
                    $discrete[] = $name;
                }
            }

            return implode(', ', [...$discrete, ...$integrated]);
        }

        return is_string($value) ? $value : null;
    }

    /**
     * Heuristically detect on-board / integrated / virtual display controllers
     * so the main (discrete) graphics card can be preferred.
     */
    public function isOnBoardGpu(string $name): bool
    {
        $n = strtolower($name);

        // Virtual / remote / basic-display adapters (VM, VDI, IPMI/BMC, ...)
        $onBoardTokens = [
            'virtual', 'vmware', 'citrix', 'parsec', 'qemu',
            'remote display', 'remote desktop', 'aspeed', 'aspe', 'matrox',
            'standard vga', 'vga compatible', 'basic display', 'microsoft basic',
            'cirrus', 'eframe', 'onboard', 'on board', 'integrated',
        ];
        foreach ($onBoardTokens as $token) {
            if (str_contains($n, $token)) {
                return true;
            }
        }

        // Intel only ships on-board graphics (HD / UHD / Iris / Xe), so any
        // Intel adapter is an integrated chip rather than a discrete card.
        if (str_contains($n, 'intel')) {
            return true;
        }

        // AMD APU / on-board controllers expose generic "Radeon ... Graphics"
        // names (e.g. "Radeon(TM) Vega 8 Graphics"). Discrete AMD cards are
        // named after their model family (RX / Pro / VII / WX ...) and do not
        // contain the bare word "Graphics".
        if (str_contains($n, 'radeon') && str_contains($n, 'graphics')) {
            return true;
        }

        return false;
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
}
