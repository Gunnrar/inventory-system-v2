<?php

namespace App\Services;

use App\Models\ComputerSpec;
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
     * Store or update computer specifications from a JSON payload.
     * Moved from ComputerSpecController::storePayload().
     */
    public function storePayload(array $rawJson, array $additional = []): ComputerSpec
    {
        $temp = new ComputerSpec;
        $temp->raw_json = $rawJson;

        $computerName = $temp->resolveFromRawJson('computer_name', $rawJson, $additional);
        $uuid = $temp->resolveFromRawJson('uuid', $rawJson, $additional);
        $username = $temp->resolveFromRawJson('username', $rawJson, $additional);
        $ipAddress = $temp->resolveFromRawJson('ip_address', $rawJson, $additional);
        $macAddress = $temp->resolveFromRawJson('mac_address', $rawJson, $additional);
        $osName = $temp->resolveFromRawJson('os_name', $rawJson, $additional);
        $cpuName = $temp->resolveFromRawJson('cpu_name', $rawJson, $additional);
        $cpuCores = $temp->resolveFromRawJson('cpu_cores', $rawJson, $additional);
        $cpuThreads = $temp->resolveFromRawJson('cpu_threads', $rawJson, $additional);
        $ramCapacity = $temp->resolveFromRawJson('ram_capacity', $rawJson, $additional);
        $gpuName = $temp->resolveFromRawJson('gpu_name', $rawJson, $additional);
        $storageCapacity = $temp->resolveFromRawJson('storage_capacity', $rawJson, $additional);

        // Deduplication match priority: MAC Address > IP Address > UUID > Computer Name
        if (! empty($macAddress) && strtolower($macAddress) !== 'n/a') {
            $match = ['mac_address' => $macAddress];
        } elseif (! empty($ipAddress) && strtolower($ipAddress) !== 'n/a') {
            $match = ['ip_address' => $ipAddress];
        } elseif (! empty($uuid) && strtolower($uuid) !== 'none') {
            $match = ['uuid' => $uuid];
        } else {
            $match = ['computer_name' => $computerName];
        }

        // Build update payload — only write ip_address / mac_address when the incoming
        // value is meaningful, so a spec scan cannot null-out values populated by ARP.
        $updatePayload = [
            'computer_name' => $computerName,
            'username' => $username ?: 'System User',
            'os_name' => $osName,
            'cpu_name' => $cpuName,
            'cpu_cores' => $cpuCores,
            'cpu_threads' => $cpuThreads,
            'ram_capacity' => $ramCapacity,
            'gpu_name' => $gpuName,
            'storage_capacity' => $storageCapacity,
            'raw_json' => $rawJson,
        ];

        if (! empty($ipAddress) && strtolower($ipAddress) !== 'n/a') {
            $updatePayload['ip_address'] = $ipAddress;
        }

        if (! empty($macAddress) && strtolower($macAddress) !== 'n/a') {
            $updatePayload['mac_address'] = $macAddress;
        }

        return ComputerSpec::updateOrCreate($match, $updatePayload);
    }

    /**
     * Scan ARP table and store placeholder specs for discovered network devices.
     * Moved from ComputerSpecController::scan().
     */
    public function scanAndStoreArp(): array
    {
        // Build placeholder specs for each ARP device
        $entries = app(\App\Services\ArpScannerService::class)->getArpTable()['entries'];
        $specsList = [];

        foreach ($entries as $entry) {
            $ip = trim($entry['ip_address'] ?? '');
            $mac = strtolower(trim($entry['mac_address'] ?? ''));

            if (empty($ip) || empty($mac) || $mac === '00:00:00:00:00:00') {
                continue;
            }

            $ipLastOctet = last(explode('.', $ip));
            $specPayload = [
                'Computer' => [
                    'Name' => 'PC-WORKSTATION-'.sprintf('%02d', (int) $ipLastOctet),
                ],
                'Motherboard' => [
                    'Product' => 'Network Device',
                ],
                'CPU' => [
                    'Name' => 'Awaiting Agent Scan',
                    'Cores' => null,
                    'Threads' => null,
                ],
                'RAM' => [],
                'Storage' => null,
                'GPU' => [
                    'Name' => 'N/A',
                ],
                'OperatingSystem' => [
                    'Name' => 'Network Device',
                ],
                'Network' => [
                    'IPv4' => $ip,
                    'MAC' => $mac,
                ],
                'Status' => 'Active Network Device (Run inventory_collector.ps1 for full hardware details)',
            ];

            // Auto-store each scanned spec from ARP network devices into database
            $this->storePayload($specPayload);
            $specsList[] = $specPayload;
        }

        return $specsList;
    }
}