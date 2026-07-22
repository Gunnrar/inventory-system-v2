<?php

namespace App\Http\Controllers;

use App\Models\ComputerSpec;
use App\Services\HostScannerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ComputerSpecController extends Controller
{
    public function __construct(
        protected HostScannerService $hostScannerService
    ) {
    }

    /**
     * Display a listing of the saved computer specifications.
     */
    public function index(): JsonResponse
    {
        $specs = ComputerSpec::orderBy('updated_at', 'desc')->get();

        return response()->json($specs);
    }

    /**
     * Execute the computer specs scanner and return the scan results.
     */
    public function scan(): JsonResponse
    {
        $result = $this->hostScannerService->getComputerSpecs();

        if (isset($result['error'])) {
            return response()->json([
                'message' => $result['error'],
            ], 503);
        }

        return response()->json($result);
    }

    /**
     * Store or update computer specifications from JSON payload.
     */
    public function store(Request $request): JsonResponse
    {
        $rawJson = $request->all();

        if (empty($rawJson)) {
            return response()->json([
                'message' => 'Empty payload or invalid JSON.',
            ], 400);
        }

        // Collect context data to help with heuristics
        $additional = [
            'x-computer-name' => $request->header('X-Computer-Name'),
            'x-file-name' => $request->header('X-File-Name'),
            'computer_name' => $request->input('computer_name') ?? $request->input('computerName'),
            'filename' => $request->input('filename'),
        ];

        // Create temporary instance to extract values
        $temp = new ComputerSpec();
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

        // Find match: prioritize non-empty UUID, otherwise computer_name
        if (!empty($uuid) && strtolower($uuid) !== 'none') {
            $match = [
                'uuid' => $uuid,
            ];
        } else {
            $match = [
                'computer_name' => $computerName,
            ];
        }

        $spec = ComputerSpec::updateOrCreate($match, [
            'computer_name' => $computerName,
            'uuid' => (!empty($uuid) && strtolower($uuid) !== 'none') ? $uuid : null,
            'username' => $username,
            'ip_address' => $ipAddress,
            'mac_address' => $macAddress,
            'os_name' => $osName,
            'cpu_name' => $cpuName,
            'cpu_cores' => $cpuCores,
            'cpu_threads' => $cpuThreads,
            'ram_capacity' => $ramCapacity,
            'gpu_name' => $gpuName,
            'storage_capacity' => $storageCapacity,
            'raw_json' => $rawJson,
        ]);

        return response()->json($spec, 217);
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
            fprintf($file, chr(0xEF) . chr(0xBB) . chr(0xBF));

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