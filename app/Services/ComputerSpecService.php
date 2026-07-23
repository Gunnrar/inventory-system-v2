<?php

namespace App\Services;

use Exception;
use phpseclib3\Net\SSH2;

class ComputerSpecService
{
    /**
     * Connect to a remote Windows machine via SSH and retrieve its hardware specifications
     * by executing a PowerShell script that queries WMI/CIM classes.
     *
     * @param string $remoteIP  The IP address of the target Windows machine
     * @param string $username  Administrator username with PowerShell access
     * @param string $password  Account password
     * @return array            Structured hardware inventory data
     *
     * @throws Exception        On connection failure, authentication error, or data corruption
     */
    public function getSpecs(string $remoteIP, string $username, string $password): array
    {
        // 1. PowerShell script that queries hardware specs via CIM/WMI
        // Uses -Compress and [Console]::WriteLine to bypass terminal line-wrapping limits
        $powershellScript = <<<'POWERSHELL'
        $mac = (Get-CimInstance Win32_NetworkAdapterConfiguration | Where-Object { $_.IPEnabled -eq $true }).MacAddress
        $Inventory = [PSCustomObject]@{
            Computer = Get-CimInstance Win32_ComputerSystem | Select-Object Name
            Motherboard = Get-CimInstance Win32_BaseBoard | Select-Object Product
            CPU = Get-CimInstance Win32_Processor | Select-Object Name
            RAM = Get-CimInstance Win32_PhysicalMemory | Select-Object @{Name="CapacityGB";Expression={[math]::Round($_.Capacity/1GB,2)}}, Speed, ConfiguredClockSpeed
            Storage = Get-CimInstance Win32_DiskDrive | Select-Object Model, @{Name="SizeGB";Expression={[math]::Round($_.Size/1GB,2)}}
            GPU = Get-CimInstance Win32_VideoController | Select-Object Name
            Network = @{
                MAC = if ($mac) { $mac } else { 'N/A' }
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
            throw new Exception('SSH connection failed. Invalid username or password for "' . $username . '" on ' . $remoteIP);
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
            throw new Exception('JSON Decode Error: ' . json_last_error_msg() . '. Raw output: ' . $output);
        }

        // 9. Return structured data — attach metadata so it maps to the expected schema
        return [
            'Computer' => [
                'Name' => $inventoryData['Computer']['Name']
                    ?? $inventoryData['computer']['name']
                    ?? $remoteIP,
            ],
            'Motherboard' => [
                'Product' => $inventoryData['Motherboard']['Product']
                    ?? $inventoryData['motherboard']['product']
                    ?? 'Unknown',
            ],
            'CPU' => [
                'Name' => $inventoryData['CPU']['Name']
                    ?? $inventoryData['cpu']['name']
                    ?? 'Unknown',
                'Cores' => $inventoryData['CPU']['Cores']
                    ?? $inventoryData['cpu']['Cores']
                    ?? null,
                'Threads' => $inventoryData['CPU']['Threads']
                    ?? $inventoryData['cpu']['Threads']
                    ?? null,
            ],
            'RAM' => $inventoryData['RAM'] ?? $inventoryData['ram'] ?? [],
            'Storage' => $inventoryData['Storage'] ?? $inventoryData['storage'] ?? null,
            'GPU' => [
                'Name' => is_array($inventoryData['GPU'] ?? null)
                    ? ($inventoryData['GPU'][0]['Name'] ?? $inventoryData['GPU']['Name'] ?? 'N/A')
                    : ($inventoryData['gpu'][0]['Name'] ?? $inventoryData['gpu']['Name'] ?? 'N/A'),
            ],
            'OperatingSystem' => [
                'Name' => 'Windows',
            ],
            'Network' => [
                'IPv4' => $remoteIP,
                'MAC' => $inventoryData['Network']['MAC']
                    ?? $inventoryData['network']['mac']
                    ?? 'N/A',
            ],
            'Status' => 'Scanned via SSH remote PowerShell',
        ];
    }
}