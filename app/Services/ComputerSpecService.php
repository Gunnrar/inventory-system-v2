<?php

namespace App\Services;

use App\Models\Computer;
use App\Models\ComputerSpec;
use App\Models\Employee;
use App\Models\Product;
use App\Models\ProductAssignment;
use Exception;
use phpseclib3\Net\SSH2;

class ComputerSpecService
{
    /**
     * Connect to a remote Windows machine via SSH and retrieve its hardware specifications
     * by executing a PowerShell script that queries WMI/CIM classes.
     *
     * @param  string  $remoteIP  The IP address of the target Windows machine
     * @param  string  $username  Administrator username with PowerShell access
     * @param  string  $password  Account password
     * @return array Structured hardware inventory data
     *
     * @throws Exception On connection failure, authentication error, or data corruption
     */
    public function getSpecs(string $remoteIP, string $username, string $password): array
    {
        // 1. PowerShell script that queries hardware specs via CIM/WMI
        // Uses -Compress and [Console]::WriteLine to bypass terminal line-wrapping limits
        $powershellScript = <<<'POWERSHELL'
        $mac = (Get-CimInstance Win32_NetworkAdapterConfiguration | Where-Object { $_.IPEnabled -eq $true }).MacAddress
        $physicalDisks = Get-PhysicalDisk -ErrorAction SilentlyContinue

        $ramSticks = @(Get-CimInstance Win32_PhysicalMemory | ForEach-Object {
            [PSCustomObject]@{
                CapacityGB   = [math]::Round($_.Capacity / 1GB, 2)
                BankLabel    = $_.BankLabel
                PartNumber   = if ($_.PartNumber) { $_.PartNumber.Trim() } else { "N/A" }
                SerialNumber = if ($_.SerialNumber) { $_.SerialNumber.Trim() } else { "N/A" }
            }
        })

        $storageDrives = @(Get-CimInstance Win32_DiskDrive | ForEach-Object {
            $disk = $_
            $phys = $physicalDisks | Where-Object { $_.DeviceID -eq $disk.Index -or $_.SerialNumber -eq $disk.SerialNumber -or $_.Model -eq $disk.Model } | Select-Object -First 1
            $mediaType = if ($phys -and $phys.MediaType) { $phys.MediaType } else { "Unknown" }
            [PSCustomObject]@{
                Model        = $disk.Model
                SizeGB       = [math]::Round($disk.Size / 1GB, 2)
                SerialNumber = if ($disk.SerialNumber) { $disk.SerialNumber.Trim() } else { "N/A" }
                MediaType    = $mediaType
            }
        })

        $gpus = @(Get-CimInstance Win32_VideoController | ForEach-Object {
            $pnpId = if ($_.PNPDeviceID) { $_.PNPDeviceID.Trim() } else { "" }
            $cleanId = if ($pnpId -match '(VEN_[0-9A-F]+&DEV_[0-9A-F]+)') { $matches[1] } else { $pnpId }
            [PSCustomObject]@{
                Name                 = $_.Name
                RAM                  = if ($_.AdapterRAM) { [math]::Round($_.AdapterRAM / 1GB, 2) } else { 0 }
                AdapterCompatibility = $_.AdapterCompatibility
                SerialNumber         = if ($cleanId) { $cleanId } else { "N/A" }
            }
        })

            $Inventory = [PSCustomObject]@{
            Computer    = Get-CimInstance Win32_ComputerSystem | Select-Object Name
            BIOS        = Get-CimInstance Win32_BIOS | Select-Object Manufacturer

            Motherboard = Get-CimInstance Win32_BaseBoard | Select-Object `
            Manufacturer,
            Product,
            SerialNumber,
            Tag

            System      = Get-CimInstance Win32_ComputerSystemProduct | Select-Object `
            UUID,
            Vendor,
            Name,
            IdentifyingNumber

            CPU         = Get-CimInstance Win32_Processor | Select-Object `
            Name,
            NumberOfCores,
            NumberOfLogicalProcessors,
            ProcessorId

            RAM         = [PSCustomObject]@{
            Count  = $ramSticks.Count
            Sticks = $ramSticks
            }

            Storage     = [PSCustomObject]@{
            Count  = $storageDrives.Count
            Drives = $storageDrives
            }

            GPU         = $gpus

            Network     = [PSCustomObject]@{
            MAC = $mac
            }
            }

            $JsonOutput = $Inventory | ConvertTo-Json -Depth 6 -Compress
            [Console]::WriteLine($JsonOutput)
        POWERSHELL;

        // 2. Convert the script into UTF-16LE Base64 for PowerShell -EncodedCommand
        $encodedCommand = base64_encode(iconv('UTF-8', 'UTF-16LE', trim($powershellScript)));

        // 3. Initialize the SSH connection
        $ssh = new SSH2($remoteIP);

        // 4. Authenticate using the provided credentials
        if (! $ssh->login($username, $password)) {
            throw new Exception('SSH connection failed. Invalid username or password for "'.$username.'" on '.$remoteIP);
        }

        // 5. Execute the encoded PowerShell command on the remote machine
        $output = $ssh->exec("powershell -NoProfile -EncodedCommand {$encodedCommand}");

        // 6. Sanitize the output: remove UTF-8 BOM that PowerShell may inject
        $cleanOutput = str_replace("\xEF\xBB\xBF", '', $output);

        // 7. Extract the JSON payload, stripping any PowerShell warnings or noise
        if (preg_match('/(\{.*\}|\[.*\])/s', $cleanOutput, $matches)) {
            $jsonPayload = $matches[1];
        } else {
            $jsonPayload = $cleanOutput;
        }

        // 8. Parse the sanitized JSON
        $inventoryData = json_decode($jsonPayload, true);

        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new Exception('JSON Decode Error: '.json_last_error_msg().'. Raw output: '.$output);
        }

        // 9. Return structured data — attach metadata so it maps to the expected schema
        return [
            'Computer' => [
                'Name' => $inventoryData['Computer']['Name'] ?? $remoteIP,
            ],
            'BIOS' => [
                'Manufacturer' => $inventoryData['BIOS']['Manufacturer'] ?? 'Unknown',
            ],
            'Motherboard' => [
                'Manufacturer' => $inventoryData['Motherboard']['Manufacturer'] ?? 'Unknown',
                'Product' => $inventoryData['Motherboard']['Product'] ?? 'Unknown',
                'SerialNumber' => ! empty($inventoryData['Motherboard']['SerialNumber']) ? $inventoryData['Motherboard']['SerialNumber'] : 'Unknown',
            ],
            'CPU' => [
                'Name' => $inventoryData['CPU']['Name'] ?? 'Unknown',
                'NumberOfCores' => $inventoryData['CPU']['NumberOfCores'] ?? null,
                'NumberOfLogicalProcessors' => $inventoryData['CPU']['NumberOfLogicalProcessors'] ?? null,
                'SerialNumber' => $inventoryData['CPU']['ProcessorId'] ?? 'Unknown',
            ],
            'RAM' => [
                'Count' => $inventoryData['RAM']['Count'] ?? count($inventoryData['RAM']['Sticks'] ?? []),
                'Sticks' => $inventoryData['RAM']['Sticks'] ?? [],
            ],
            'Storage' => [
                'Count' => $inventoryData['Storage']['Count'] ?? count($inventoryData['Storage']['Drives'] ?? []),
                'Drives' => $inventoryData['Storage']['Drives'] ?? [],
            ],
            'GPU' => array_map(function ($gpu) {
                return [
                    'Name' => $gpu['Name'] ?? 'Unknown',
                    'RAM' => $gpu['RAM'] ?? 0,
                    'AdapterCompatibility' => $gpu['AdapterCompatibility'] ?? 'Unknown',
                    'SerialNumber' => $gpu['SerialNumber'] ?? 'Unknown',
                ];
            }, $inventoryData['GPU'] ?? []),
            'OperatingSystem' => [
                'Name' => 'Windows',
            ],
            'Network' => [
                'IPv4' => $remoteIP,
                'MAC' => $inventoryData['Network']['MAC'] ?? 'N/A',
            ],
            'Status' => 'Scanned via SSH remote PowerShell',
        ];
    }

    /**
     * Store or update hardware specifications directly into normalized tables.
     *
     * Resolves key fields from the raw JSON payload and upserts into:
     *   - departments, employees (ownership)
     *   - computers (indexed by mac_address)
     *   - products + product_assignments (hardware components)
     *
     * Returns the upserted Computer model (or null if MAC is missing/invalid).
     */
    public function storePayload(array $rawJson, array $additional = []): ?Computer
    {
        // Use ComputerSpec's resolveFromRawJson helper to parse fields without saving to DB
        $temp = new ComputerSpec;
        $temp->raw_json = $rawJson;

        $computerName = $temp->resolveFromRawJson('computer_name', $rawJson, $additional);
        $username = $temp->resolveFromRawJson('username', $rawJson, $additional);
        $ipAddress = $temp->resolveFromRawJson('ip_address', $rawJson, $additional);
        $macAddress = $temp->resolveFromRawJson('mac_address', $rawJson, $additional);

        // Normalize MAC
        $mac = strtolower(trim($macAddress ?? ''));

        // ── 1. Employee sync (no DB save for Computer Spec) ─────────────────
        $employeeId = null;
        $empName = trim($username ?? '');
        if (! empty($empName) && strtolower($empName) !== 'n/a' && strtolower($empName) !== 'unknown' && strtolower($empName) !== 'system user') {
            $employee = Employee::firstOrCreate(['name' => $empName]);
            $employeeId = $employee->id;
        }

        // ── 2. Upsert Computer (requires valid MAC) ────────────────────────
        if (empty($mac) || in_array($mac, ['n/a', '00:00:00:00:00:00', 'ff:ff:ff:ff:ff:ff'])) {
            return null;
        }

        $computerData = [
            'name' => $computerName ?: ('PC-'.strtoupper(substr($mac, -5))),
            'ip_address' => (! empty($ipAddress) && strtolower($ipAddress) !== 'n/a') ? $ipAddress : null,
        ];
        if ($employeeId) {
            $computerData['employee_id'] = $employeeId;
        }

        $computer = Computer::updateOrCreate(
            ['mac_address' => $mac],
            $computerData
        );

        // ── 3. Assign hardware products ────────────────────────────────────
        $this->assignProductsFromRaw($computer, $rawJson);

        return $computer;
    }

    /**
     * Determine whether a top-level spec section should be ignored
     * (structural metadata, not a hardware component).
     */
    public function isIgnoredSection(string $section): bool
    {
        return in_array($section, ['Computer', 'Network', 'Status']);
    }

    /**
     * Create or retrieve a Product record for the given spec section and value.
     * Returns null if the section is not a recognised hardware component.
     */
    public function createProduct(string $spec, mixed $value): ?Product
    {
        return match ($spec) {
            'CPU' => Product::firstOrCreate(
                ['name' => $value['Name']],
                ['type' => 'CPU']
            ),
            'BIOS' => Product::firstOrCreate(
                ['name' => $value['Manufacturer']],
                ['type' => 'BIOS']
            ),
            'Motherboard' => Product::firstOrCreate(
                ['name' => $value['Manufacturer']],
                ['type' => 'Motherboard']
            ),
            'GPU' => Product::firstOrCreate(
                ['name' => $value['Name']],
                ['type' => 'GPU']
            ),
            'RAM' => Product::firstOrCreate(
                ['name' => $value['PartNumber'] ?? 'Unknown RAM'],
                ['type' => 'RAM']
            ),
            'Storage' => Product::firstOrCreate(
                ['name' => $value['Model']],
                ['type' => 'Storage']
            ),
            'OperatingSystem' => Product::firstOrCreate(
                ['name' => $value['Name']],
                ['type' => 'OS']
            ),
            default => null,
        };
    }

    /**
     * Extract the serial number from a spec value, if available.
     */
    public function getSerialNumber(string $spec, mixed $value): ?string
    {
        return match ($spec) {
            'CPU' => $value['SerialNumber'] ?? null,
            'Motherboard' => $value['SerialNumber'] ?? null,
            'GPU' => $value['SerialNumber'] ?? null,
            'RAM' => $value['SerialNumber'] ?? null,
            'Storage' => $value['SerialNumber'] ?? null,
            default => null,
        };
    }

    /**
     * Parse raw JSON and create/assign hardware products (CPU, Motherboard, BIOS, RAM, Storage, GPU)
     * to the given Computer via product_assignments.
     */
    public function assignProductsFromRaw(Computer $computer, array $raw): void
    {
        $assignments = [];

        // BIOS
        $biosManufacturer = $raw['BIOS']['Manufacturer'] ?? null;
        if ($biosManufacturer && strtolower($biosManufacturer) !== 'unknown' && strtolower($biosManufacturer) !== 'n/a') {
            $product = Product::firstOrCreate(['name' => $biosManufacturer, 'type' => 'BIOS']);
            $assignments[] = ['product_id' => $product->id, 'serial_number' => null];
        }

        // Motherboard
        $mbProduct = $raw['Motherboard']['Product'] ?? null;
        $mbSerial = $raw['Motherboard']['SerialNumber'] ?? null;
        if ($mbProduct && strtolower($mbProduct) !== 'unknown' && strtolower($mbProduct) !== 'n/a') {
            $product = Product::firstOrCreate(['name' => $mbProduct, 'type' => 'Motherboard']);
            $serial = (! empty($mbSerial) && strtolower($mbSerial) !== 'unknown') ? $mbSerial : null;
            $assignments[] = ['product_id' => $product->id, 'serial_number' => $serial];
        }

        // CPU (may be array or single object)
        $cpuData = $raw['CPU'] ?? null;
        if ($cpuData) {
            $cpu = isset($cpuData[0]) ? $cpuData[0] : $cpuData;
            $cpuName = $cpu['Name'] ?? null;
            $cpuSerial = $cpu['SerialNumber'] ?? ($cpu['ProcessorId'] ?? null);
            if ($cpuName && strtolower($cpuName) !== 'unknown' && strtolower($cpuName) !== 'awaiting agent scan') {
                $product = Product::firstOrCreate(['name' => $cpuName, 'type' => 'CPU']);
                $serial = (! empty($cpuSerial) && strtolower($cpuSerial) !== 'unknown') ? $cpuSerial : null;
                $assignments[] = ['product_id' => $product->id, 'serial_number' => $serial];
            }
        }

        // GPU
        $gpuList = $raw['GPU'] ?? [];
        if (! is_array($gpuList) || isset($gpuList['Name'])) {
            $gpuList = [$gpuList];
        }
        foreach ($gpuList as $gpu) {
            $gpuName = $gpu['Name'] ?? null;
            $gpuSerial = $gpu['SerialNumber'] ?? null;
            if ($gpuName && strtolower($gpuName) !== 'unknown' && strtolower($gpuName) !== 'n/a') {
                $product = Product::firstOrCreate(['name' => $gpuName, 'type' => 'GPU']);
                $serial = (! empty($gpuSerial) && strtolower($gpuSerial) !== 'unknown') ? $gpuSerial : null;
                $assignments[] = ['product_id' => $product->id, 'serial_number' => $serial];
            }
        }

        // RAM sticks
        $ramSticks = $raw['RAM']['Sticks'] ?? (is_array($raw['RAM'] ?? null) ? $raw['RAM'] : []);
        foreach ($ramSticks as $stick) {
            $partNumber = trim($stick['PartNumber'] ?? '');
            $serial = trim($stick['SerialNumber'] ?? '');
            $capacityGb = $stick['CapacityGB'] ?? null;
            if (empty($partNumber) || strtolower($partNumber) === 'n/a') {
                $partNumber = $capacityGb ? "RAM-{$capacityGb}GB" : 'Unknown RAM';
            }
            $product = Product::firstOrCreate(['name' => $partNumber, 'type' => 'RAM']);
            $assignments[] = [
                'product_id' => $product->id,
                'serial_number' => (! empty($serial) && strtolower($serial) !== 'n/a') ? $serial : null,
            ];
        }

        // Storage drives
        $drives = $raw['Storage']['Drives'] ?? [];
        foreach ($drives as $drive) {
            $model = trim($drive['Model'] ?? '');
            $serial = trim($drive['SerialNumber'] ?? '');
            if (empty($model) || strtolower($model) === 'unknown') {
                continue;
            }
            $product = Product::firstOrCreate(['name' => $model, 'type' => 'Storage']);
            $assignments[] = [
                'product_id' => $product->id,
                'serial_number' => (! empty($serial) && strtolower($serial) !== 'n/a') ? $serial : null,
            ];
        }

        // Upsert each product assignment
        foreach ($assignments as $a) {
            ProductAssignment::firstOrCreate([
                'computer_id' => $computer->id,
                'product_id' => $a['product_id'],
                'serial_number' => $a['serial_number'],
            ]);
        }
    }

    /**
     * Scan ARP table and store placeholder Computer records for every discovered network device.
     */
    public function scanAndStoreArp(): array
    {
        $entries = app(ArpScannerService::class)->getArpTable()['entries'];
        $specsList = [];

        foreach ($entries as $entry) {
            $ip = trim($entry['ip_address'] ?? '');
            $mac = strtolower(trim($entry['mac_address'] ?? ''));

            if (empty($ip) || empty($mac) || $mac === '00:00:00:00:00:00') {
                continue;
            }

            $ipLastOctet = last(explode('.', $ip));
            $computerName = 'PC-WORKSTATION-'.sprintf('%02d', (int) $ipLastOctet);

            // Upsert directly into computers — no computer_specs needed
            Computer::updateOrCreate(
                ['mac_address' => $mac],
                ['ip_address' => $ip, 'name' => $computerName]
            );

            $specsList[] = [
                'Computer' => ['Name' => $computerName],
                'Motherboard' => ['Product' => 'Network Device'],
                'CPU' => ['Name' => 'Awaiting Agent Scan', 'Cores' => null, 'Threads' => null],
                'RAM' => [],
                'Storage' => null,
                'GPU' => ['Name' => 'N/A'],
                'OperatingSystem' => ['Name' => 'Network Device'],
                'Network' => ['IPv4' => $ip, 'MAC' => $mac],
                'Status' => 'Active Network Device (Run inventory_collector.ps1 for full hardware details)',
            ];
        }

        return $specsList;
    }
}
