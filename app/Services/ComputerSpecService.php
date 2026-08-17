<?php

namespace App\Services;

use App\Jobs\GetComputerSpecsJob;
use App\Models\Computer;
use App\Models\ComputerSpec;
use App\Models\Product;
use App\Models\ProductAssignment;
use Exception;
use phpseclib3\Net\SSH2;

class ComputerSpecService
{
    const COMPUTER_USERNAME = 'IT ADMIN';

    public function __construct(
        private ComputerSpecParserService $parser,
        private ComputerSpecSyncService $syncService,
    ) {}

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
    public function getSpecs(string $remoteIP, string $username = '', string $password = ''): array
    {
        // 1. PowerShell script that queries hardware specs via CIM/WMI
        // Uses -Compress and [Console]::WriteLine to bypass terminal line-wrapping limits
        $powershellScript = <<<'POWERSHELL'
            $ErrorActionPreference="Stop"
            $ProgressPreference="SilentlyContinue"
            try{
            function C($v){if(!$v){return ""};$v=$v.Trim();$g=@("To be filled by O.E.M.","Default string","System Serial Number","None","N/A","Not Specified","Not Available","Unknown","0123456789","00000000","SerialNumber");if($g -contains $v){return ""};return $v}
            $e=Get-CimInstance Win32_SystemEnclosure;$c=Get-CimInstance Win32_ComputerSystem
            $na=Get-NetAdapter|?{$_.MediaType -eq "802.3" -and $_.Status -eq "Up" -and $_.InterfaceDescription -notmatch "Hyper-V|Virtual|Bluetooth|VPN|TAP|Loopback"}|select -First 1
            $ip=if($na){(Get-NetIPAddress -InterfaceIndex $na.InterfaceIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue|select -First 1).IPAddress}else{""}
            $Computer=[PSCustomObject]@{Name=$c.Name;IPAddress=if($ip){$ip}else{""};MACAddress=if($na.MacAddress){$na.MacAddress -replace '-', ':'}else{""}}
            $b=Get-CimInstance Win32_BIOS
            $BIOS=[PSCustomObject]@{Name=$b.Manufacturer;SerialNumber=C $b.SerialNumber}
            $mb=Get-CimInstance Win32_BaseBoard
            $Motherboard=[PSCustomObject]@{Name="$($mb.Manufacturer) $($mb.Product)".Trim();SerialNumber=C $mb.SerialNumber}
            $CPU=@(Get-CimInstance Win32_Processor|%{$cores=if($_.NumberOfCores){"$($_.NumberOfCores) Cores"}else{""};$cpuName=if($cores){"$($_.Name) ($cores)"}else{$_.Name};[PSCustomObject]@{Name=$cpuName;SerialNumber=if($_.ProcessorId){$_.ProcessorId.Trim()}else{""}}})
            $RAM=@(Get-CimInstance Win32_PhysicalMemory|%{$gb=[math]::Round($_.Capacity/1GB,2);$p=if($_.PartNumber){$_.PartNumber.Trim()}else{""};$p=($p -replace '\s*\|\s*\d+GB\s*\|\s*BANK\s*\d+\s*','').Trim();$p=($p -replace '\s*\|\s*BANK\s*\d+\s*','').Trim();[PSCustomObject]@{Name="$p (${gb}GB)";SerialNumber=C $_.SerialNumber}})
            $Storage=@(Get-CimInstance Win32_DiskDrive|%{[PSCustomObject]@{Name=$_.Model;SerialNumber=C $_.SerialNumber}})
            $GPU=@(Get-CimInstance Win32_VideoController|%{$p=if($_.PNPDeviceID){$_.PNPDeviceID.Trim()}else{""};$id=if($p -match '(VEN_[0-9A-F]+&DEV_[0-9A-F]+)'){$matches[1]}else{""};$vram=if($_.AdapterRAM){[math]::Round($_.AdapterRAM/1GB,2)}else{$null};$gpuName=if($vram){"$($_.Name) ($vram GB VRAM)"}else{$_.Name};[PSCustomObject]@{Name=$gpuName;SerialNumber=$id}})
            function D($arr){if(!$arr){return ""};(($arr|?{$_ -ne 0}|%{[char]$_}) -join "")}
            $vm=@{"ACR"="Acer";"AOC"="AOC";"APP"="Apple";"AUS"="ASUS";"BNQ"="BenQ";"BOE"="BOE";"CMN"="Chimei";"CPQ"="Compaq";"DEL"="Dell";"ENC"="Eizo";"GSM"="LG";"HSD"="Hannspree";"HWP"="HP";"IBM"="IBM";"LEN"="Lenovo";"LGD"="LG";"MSI"="MSI";"NEC"="NEC";"PHL"="Philips";"SAM"="Samsung";"SNY"="Sony";"VSC"="ViewSonic"}
            $Monitor=@(Get-CimInstance -Namespace root\wmi -ClassName WmiMonitorID -ErrorAction SilentlyContinue|%{$code=D $_.ManufacturerName;$mfr=if($vm.ContainsKey($code)){$vm[$code]}else{$code};[PSCustomObject]@{Name=$mfr;SerialNumber=D $_.SerialNumberID}})
            $Inventory=[PSCustomObject]@{Computer=$Computer;BIOS=$BIOS;Motherboard=$Motherboard;CPU=$CPU;RAM=$RAM;Storage=$Storage;GPU=$GPU;Monitor=$Monitor}
            [Console]::WriteLine(($Inventory|ConvertTo-Json -Depth 6 -Compress))
            }catch{[Console]::WriteLine((@{Error=$_.Exception.Message;Line=$_.InvocationInfo.Line.Trim()}|ConvertTo-Json -Compress));exit 1}
        POWERSHELL;

        // 2. Convert the script into UTF-16LE Base64 for PowerShell -EncodedCommand
        $compressed = gzdeflate(trim($powershellScript), 9);
        $compressedBase64 = base64_encode($compressed);

        $bootstrap = <<<PS
            \$d=[System.Convert]::FromBase64String('{$compressedBase64}');\$ms=New-Object System.IO.MemoryStream(,\$d);\$ds=New-Object System.IO.Compression.DeflateStream(\$ms,[System.IO.Compression.CompressionMode]::Decompress);\$sr=New-Object System.IO.StreamReader(\$ds);\$script=\$sr.ReadToEnd();Invoke-Expression \$script
            PS;

        $encodedCommand = base64_encode(iconv('UTF-8', 'UTF-16LE', $bootstrap));

        // 3. Initialize the SSH connection
        $ssh = new SSH2($remoteIP);

        // Suppress stderr (CLIXML) from merging into stdout. PowerShell writes
        // progress/warning/error records to the error stream (e.g. "Preparing
        // modules for first use." when loading WMI/CIM modules), and phpseclib3
        // merges that stderr into exec() output by default. This corrupts the
        // JSON payload we parse below — the classic "Raw output: #< CLIXML" error.
        // Stderr is still available separately via $ssh->getStdError() for
        // diagnostics in the error handler below.
        $ssh->enableQuietMode();

        $isAuthenticated = false;

        // 4. Prefer explicit credentials if they were supplied. Otherwise, fall
        // back to the configured COMPUTER_PASSWORDS list and use the default
        // Windows username.
        $authUsername = $username ?: self::COMPUTER_USERNAME;

        if (! empty($username) && ! empty($password)) {
            if ($ssh->login($username, $password)) {
                $isAuthenticated = true;
            }
        }

        if (! $isAuthenticated) {
            foreach (config('app.computer_passwords') as $comPassword) {
                if ($ssh->login($authUsername, $comPassword)) {
                    $isAuthenticated = true;
                    break;
                }
            }
        }

        if (! $isAuthenticated) {
            throw new Exception('SSH connection failed. Invalid username or password for "'.$authUsername.'" on '.$remoteIP);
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
            // Surface captured stderr (CLIXML) for diagnostics — this is what
            // causes the "Syntax error. Raw output: #< CLIXML" pattern when
            // PowerShell emits progress/error records to the error stream.
            // We also extract the human-readable message buried inside the
            // CLIXML blob so the failure reason is actually diagnosable.
            $stderr = $ssh->getStdError();
            $humanError = $this->extractReadableError((string) $stderr);
            $stderrContext = ! empty($stderr) ? ' | stderr: '.mb_substr(trim($stderr), 0, 500) : '';
            $reason = $humanError !== '' ? " ({$humanError})" : '';

            throw new Exception('JSON Decode Error: '.json_last_error_msg().$reason.'. Raw output: '.mb_substr($output, 0, 500).$stderrContext);
        }

        // 9. Return structured data — attach metadata so it maps to the expected schema
        $computerData = $inventoryData['Computer'] ?? [];
        $biosData = $inventoryData['BIOS'] ?? [];
        $motherboardData = $inventoryData['Motherboard'] ?? [];
        $cpuData = $inventoryData['CPU'] ?? [];
        $ramData = $inventoryData['RAM'] ?? [];
        $storageData = $inventoryData['Storage'] ?? [];
        $gpuData = $inventoryData['GPU'] ?? [];
        $monitorData = $inventoryData['Monitor'] ?? [];

        return [
            'Computer' => [
                'Name' => $computerData['Name'] ?? $remoteIP,
                'IPAddress' => $computerData['IPAddress'] ?? $remoteIP,
                'MACAddress' => $computerData['MACAddress'] ?? 'N/A',
            ],
            'BIOS' => [
                'Name' => $biosData['Name'] ?? 'Unknown',
                'SerialNumber' => $biosData['SerialNumber'] ?? '',
            ],
            'Motherboard' => [
                'Name' => $motherboardData['Name'] ?? 'Unknown',
                'SerialNumber' => $motherboardData['SerialNumber'] ?? '',
            ],
            'CPU' => is_array($cpuData) && isset($cpuData[0]) ? $cpuData : [$cpuData],
            'RAM' => is_array($ramData) && isset($ramData[0]) ? $ramData : [$ramData],
            'Storage' => is_array($storageData) && isset($storageData[0]) ? $storageData : [$storageData],
            'GPU' => is_array($gpuData) && isset($gpuData[0]) ? $gpuData : [$gpuData],
            'Monitor' => is_array($monitorData) && isset($monitorData[0]) ? $monitorData : [$monitorData],
            // 'OperatingSystem' => [
            //     'Name' => 'Windows',
            // ],
            'Status' => 'Scanned via SSH remote PowerShell',
        ];
    }

    /**
     * Store or update hardware specifications directly into normalized tables.
     *
     * Parses the raw JSON payload into a ComputerSpec and delegates the entire
     * normalization workflow to ComputerSpecSyncService.
     *
     * Returns the upserted Computer model (or null if MAC is missing/invalid).
     */
    public function storePayload(array $rawJson, array $additional = []): ?Computer
    {
        // 1. Parse raw JSON into normalized field values
        $parsed = $this->parser->parse($rawJson, $additional);

        // 2. Build an in-memory ComputerSpec carrying the parsed values + raw payload
        $spec = ComputerSpec::fromArray(array_merge($parsed, [
            'monitors' => $rawJson['Monitor'] ?? [],
            'raw_json' => $rawJson,
        ]));

        // 3. Delegate the whole normalization workflow to the sync service
        return $this->syncService->syncComputerSpec($spec);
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
                ['name' => $value['Name'] ?? $value['Manufacturer']],
                ['type' => 'BIOS']
            ),
            'Motherboard' => Product::firstOrCreate(
                ['name' => $value['Name'] ?? $value['Product']],
                ['type' => 'Motherboard']
            ),
            'GPU' => Product::firstOrCreate(
                ['name' => $value['Name']],
                ['type' => 'GPU']
            ),
            'RAM' => Product::firstOrCreate(
                ['name' => $value['Name'] ?? $value['PartNumber'] ?? 'Unknown RAM'],
                ['type' => 'RAM']
            ),
            'Storage' => Product::firstOrCreate(
                ['name' => $value['Name'] ?? $value['Model']],
                ['type' => 'Storage']
            ),
            'Monitor' => Product::firstOrCreate(
                ['name' => $value['Name']],
                ['type' => 'Monitor']
            ),
            // 'OperatingSystem' => Product::firstOrCreate(
            //     ['name' => $value['Name']],
            //     ['type' => 'OS']
            // ),
            default => null,
        };
    }

    /**
     * Extract the serial number from a spec value, if available.
     */
    public function getSerialNumber(string $spec, mixed $value): ?string
    {
        $serial = match ($spec) {
            'CPU' => $value['SerialNumber'] ?? null,
            'Motherboard' => $value['SerialNumber'] ?? null,
            'GPU' => $value['SerialNumber'] ?? null,
            'RAM' => $value['SerialNumber'] ?? null,
            'Storage' => $value['SerialNumber'] ?? null,
            'Monitor' => $value['SerialNumber'] ?? null,
            default => null,
        };

        // Only Motherboard gets "None" instead of null for missing serials
        if ($spec === 'Motherboard' && ($serial === null || trim($serial) === '')) {
            return 'None';
        }

        return $serial;
    }

    /**
     * Parse raw JSON and create/assign hardware products (CPU, Motherboard, BIOS, RAM, Storage, GPU)
     * to the given Computer via product_assignments.
     */
    public function assignProductsFromRaw(Computer $computer, array $raw): void
    {
        // Clear existing product assignments for this computer to update rather than accumulate duplicates
        ProductAssignment::where('computer_id', $computer->id)->delete();

        $assignments = [];

        // BIOS - support new Name field or legacy Manufacturer
        $biosName = $raw['BIOS']['Name'] ?? $raw['BIOS']['Manufacturer'] ?? null;
        if ($biosName && strtolower($biosName) !== 'unknown' && strtolower($biosName) !== 'n/a') {
            $product = Product::firstOrCreate(['name' => $biosName, 'type' => 'BIOS']);
            $assignments[] = ['product_id' => $product->id, 'serial_number' => null];
        }

        // Motherboard - support new Name field or legacy Product
        $mbProduct = $raw['Motherboard']['Name'] ?? $raw['Motherboard']['Product'] ?? null;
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

        // RAM sticks - new flat array format
        $ramSticks = $raw['RAM'] ?? [];
        if (is_array($ramSticks) && isset($ramSticks[0]) && is_array($ramSticks[0])) {
            foreach ($ramSticks as $stick) {
                if (! is_array($stick)) {
                    continue;
                }
                $ramName = trim($stick['Name'] ?? '');
                $serial = trim($stick['SerialNumber'] ?? '');
                if (empty($ramName) || strtolower($ramName) === 'n/a') {
                    continue;
                }
                $product = Product::firstOrCreate(['name' => $ramName, 'type' => 'RAM']);
                $assignments[] = [
                    'product_id' => $product->id,
                    'serial_number' => (! empty($serial) && strtolower($serial) !== 'n/a') ? $serial : null,
                ];
            }
        }

        // Storage drives - new flat array format
        $drives = $raw['Storage'] ?? [];
        if (is_array($drives) && isset($drives[0]) && is_array($drives[0])) {
            foreach ($drives as $drive) {
                if (! is_array($drive)) {
                    continue;
                }
                $driveModel = trim($drive['Name'] ?? '');
                $serial = trim($drive['SerialNumber'] ?? '');
                if (empty($driveModel) || strtolower($driveModel) === 'n/a') {
                    continue;
                }
                $product = Product::firstOrCreate(['name' => $driveModel, 'type' => 'Storage']);
                $assignments[] = [
                    'product_id' => $product->id,
                    'serial_number' => (! empty($serial) && strtolower($serial) !== 'n/a') ? $serial : null,
                ];
            }
        }

        // Monitors - new flat array format
        $monitors = $raw['Monitor'] ?? [];
        if (is_array($monitors) && isset($monitors[0]) && is_array($monitors[0])) {
            foreach ($monitors as $monitor) {
                if (! is_array($monitor)) {
                    continue;
                }
                $monitorName = trim($monitor['Name'] ?? '');
                $monitorSerial = trim($monitor['SerialNumber'] ?? '');
                if (empty($monitorName) || strtolower($monitorName) === 'n/a') {
                    continue;
                }
                $product = Product::firstOrCreate(['name' => $monitorName, 'type' => 'Monitor']);
                $assignments[] = [
                    'product_id' => $product->id,
                    'serial_number' => (! empty($monitorSerial) && strtolower($monitorSerial) !== 'unknown') ? $monitorSerial : null,
                ];
            }
        }

        // Create product assignments
        foreach ($assignments as $a) {
            ProductAssignment::create([
                'computer_id' => $computer->id,
                'product_id' => $a['product_id'],
                'serial_number' => $a['serial_number'],
            ]);
        }
    }

    /**
     * Scan ARP table and dispatch jobs for every discovered network device.
     *
     * The initial ARP scan does NOT insert Computer records — the
     * GetComputerSpecsJob is responsible for creating the record when the
     * scan succeeds. Failed scans leave no trace in the database.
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

            GetComputerSpecsJob::dispatch($ip, $mac);

            $specsList[] = [
                'IP' => $ip,
                'MAC' => $mac,
            ];
        }

        return $specsList;
    }

    /**
     * Pull the human-readable message out of a PowerShell CLIXML error blob.
     *
     * When a remote PowerShell run fails, Windows/OpenSSH writes the error to
     * the error stream in CLIXML serialized form (e.g. starting with
     * "#< CLIXML <Objs ...><Obj RefId="0"><TN ...>...<ToString>Actual error
     * message</ToString>..."). phpseclib exposes that separately via
     * getStdError(). This extracts the <ToString> value (falling back to the
     * <S> string elements) so the real reason is surfaced instead of a raw
     * XML dump.
     *
     * @return string A readable message, or '' when nothing can be extracted.
     */
    private function extractReadableError(string $stderr): string
    {
        $stderr = trim($stderr);
        if ($stderr === '') {
            return '';
        }

        if (preg_match('/<ToString>(.*?)<\/ToString>/s', $stderr, $m)) {
            $text = trim(html_entity_decode($m[1], ENT_QUOTES | ENT_XML1, 'UTF-8'));
            if ($text !== '') {
                return $text;
            }
        }

        if (preg_match_all('/<S>(.*?)<\/S>/s', $stderr, $mm)) {
            $parts = array_values(array_filter(array_map(
                static fn ($s) => trim(html_entity_decode($s, ENT_QUOTES | ENT_XML1, 'UTF-8')),
                $mm[1]
            )));
            if (! empty($parts)) {
                return implode(' | ', $parts);
            }
        }

        return '';
    }
}
