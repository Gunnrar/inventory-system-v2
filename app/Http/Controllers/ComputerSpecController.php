<?php

namespace App\Http\Controllers;

use App\Models\ComputerSpec;
use App\Models\Department;
use App\Models\Employee;
use App\Services\ArpScannerService;
use App\Services\ComputerSpecService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ComputerSpecController extends Controller
{
    public function __construct(
        protected ArpScannerService $arpScannerService,
        protected ComputerSpecService $computerSpecService
    ) {}

    /**
     * Display a listing of the saved computer specifications with deduplication.
     */
    public function index(): JsonResponse
    {
        $allSpecs = ComputerSpec::orderBy('updated_at', 'desc')->get();

        $employeesByName = Employee::with('department')->get()
            ->keyBy(fn ($e) => strtolower(trim($e->name ?? '')));

        $uniqueSpecs = collect();
        $seenMacs = [];
        $seenIps = [];

        foreach ($allSpecs as $spec) {
            $mac = strtolower(trim($spec->mac_address ?? ''));
            $ip = trim($spec->ip_address ?? '');

            if ($mac && $mac !== 'n/a' && in_array($mac, $seenMacs)) {
                continue;
            }
            if ($ip && $ip !== 'n/a' && in_array($ip, $seenIps)) {
                continue;
            }

            if ($mac && $mac !== 'n/a') {
                $seenMacs[] = $mac;
            }
            if ($ip && $ip !== 'n/a') {
                $seenIps[] = $ip;
            }

            // Enrich spec with employee & department info
            $emp = ! empty($spec->username) ? ($employeesByName[strtolower(trim($spec->username))] ?? null) : null;
            if ($emp instanceof Employee) {
                $spec->employee_name = $emp->name;
                $spec->employee_department = $emp->department->name ?? $spec->department;
            } else {
                $spec->employee_name = $spec->username;
                $spec->employee_department = $spec->department;
            }

            $uniqueSpecs->push($spec);
        }

        return response()->json($uniqueSpecs->values());
    }

    /**
     * Scan a specific remote Windows machine via SSH to retrieve its hardware specifications.
     *
     * POST /api/computer-specs/remote
     * Body: { "ip": "192.168.1.100", "username": "Admin", "password": "..." }
     */
    public function scanRemote(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ip' => 'required|string|ip',
            'username' => 'required|string|max:255',
            'password' => 'required|string',
        ]);

        try {
            $specs = $this->computerSpecService->getSpecs(
                $validated['ip'],
                $validated['username'],
                $validated['password']
            );

            // Auto-store the result into the database
            $this->storePayload($specs);

            return response()->json([
                'status' => 'success',
                'target_ip' => $validated['ip'],
                'inventory' => $specs,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Execute the computer specs scanner, auto-store all ARP host specs, and return the scan results.
     */
    public function scan(): JsonResponse
    {
        try {
            $result = $this->arpScannerService->getArpTable();
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'The ARP scanner could not retrieve the network table.',
            ], 503);
        }

        $entries = $result['entries'];
        $specsList = [];
        $timestamp = $result['ran_at'];

        // Build placeholder specs for each ARP device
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

        return response()->json([
            'specs' => $specsList,
            'source' => $result['source'],
            'scanned_at' => $timestamp,
        ]);
    }

    /**
     * Store or update computer specifications from JSON payload request.
     */
    public function store(Request $request): JsonResponse
    {
        $rawJson = $request->all();

        if (empty($rawJson)) {
            return response()->json([
                'message' => 'Empty payload or invalid JSON.',
            ], 400);
        }

        $additional = [
            'x-computer-name' => $request->header('X-Computer-Name'),
            'x-file-name' => $request->header('X-File-Name'),
            'computer_name' => $request->input('computer_name') ?? $request->input('computerName'),
            'filename' => $request->input('filename'),
        ];

        $spec = $this->storePayload($rawJson, $additional);

        return response()->json($spec, 217);
    }

    /**
     * Helper to store or update computer specification with MAC & IP deduplication.
     */
    protected function storePayload(array $rawJson, array $additional = []): ComputerSpec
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
     * Update specified computer specification fields.
     */
    public function update(Request $request, ComputerSpec $spec): JsonResponse
    {
        $validated = $request->validate([
            'computer_name' => 'nullable|string|max:255',
            'username' => 'nullable|string|max:255',
            'department' => 'nullable|string|max:255',
            'ip_address' => 'nullable|string|max:255',
            'mac_address' => 'nullable|string|max:255',
        ]);

        $spec->update($validated);
        $spec->syncToNormalizedDatabase();

        $username = trim($validated['username'] ?? '');
        $departmentName = trim($validated['department'] ?? '');

        if (! empty($username)) {
            $departmentId = null;
            if (! empty($departmentName)) {
                $department = Department::firstOrCreate(['name' => $departmentName]);
                $departmentId = $department->id;
            }

            $emp = Employee::where('name', $username)->first();
            if (! $emp) {
                $emp = Employee::create([
                    'name' => $username,
                    'department_id' => $departmentId,
                ]);
            } elseif ($departmentId && $emp->department_id !== $departmentId) {
                $emp->update(['department_id' => $departmentId]);
            }
        }

        $emp = ! empty($spec->username) ? Employee::with('department')->where('name', trim($spec->username))->first() : null;
        if ($emp instanceof Employee) {
            $spec->employee_name = $emp->name;
            $spec->employee_department = $emp->department->name ?? $spec->department;
        } else {
            $spec->employee_name = $spec->username;
            $spec->employee_department = $spec->department;
        }

        return response()->json($spec);
    }

    /**
     * Clear all stored computer specifications.
     */
    public function destroyAll()
    {
        ComputerSpec::query()->delete();

        return response()->json(['message' => 'All computer specifications cleared successfully.']);
    }

    /**
     * Export all computer specifications into a CSV file.
     */
    public function exportCsv()
    {
        $specs = ComputerSpec::orderBy('computer_name')->get();

        $headers = [
            'Content-type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename=computer_specifications.csv',
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        $columns = [
            'Computer Name',
            'UUID',
            'User',
            'IP Address',
            'MAC Address',
            'Operating System',
            'CPU Name',
            'CPU Cores',
            'CPU Threads',
            'RAM Capacity (GB)',
            'GPU',
            'Storage Capacity (GB)',
            'Last Updated',
        ];

        $callback = function () use ($specs, $columns) {
            $file = fopen('php://output', 'w');

            // Add BOM for proper UTF-8 Excel compatibility
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($file, $columns);

            foreach ($specs as $spec) {
                fputcsv($file, [
                    $spec->computer_name,
                    $spec->uuid ?? 'N/A',
                    $spec->username ?? 'N/A',
                    $spec->ip_address ?? 'N/A',
                    $spec->mac_address ?? 'N/A',
                    $spec->os_name ?? 'N/A',
                    $spec->cpu_name ?? 'N/A',
                    $spec->cpu_cores ?? 'N/A',
                    $spec->cpu_threads ?? 'N/A',
                    $spec->ram_capacity ?? 0,
                    $spec->gpu_name ?? 'N/A',
                    $spec->storage_capacity ?? 0,
                    $spec->updated_at->format('Y-m-d H:i:s'),
                ]);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
