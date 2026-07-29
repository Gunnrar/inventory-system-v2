<?php

namespace App\Http\Controllers;

use App\Models\Computer;
use App\Models\ComputerSpec;
use App\Models\Department;
use App\Models\Employee;
use App\Services\ArpScannerService;
use App\Services\ComputerSpecService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ComputerController extends Controller
{
    public function __construct(
        protected ArpScannerService $arpScannerService,
        protected ComputerSpecService $computerSpecService
    ) {}

    public function index(): JsonResponse
    {
        $computers = Computer::with('employee.department', 'productAssignments.product')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($computers);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mac_address' => ['required', 'string', 'max:255', 'unique:computers,mac_address'],
            'name' => ['nullable', 'string', 'max:255'],
            'ip_address' => ['nullable', 'string', 'max:255'],
            'employee_id' => ['nullable', 'exists:employees,id'],
        ]);

        $computer = Computer::create($validated);

        return response()->json($computer->load('employee.department', 'productAssignments.product'), 201);
    }

    public function show(Computer $computer): JsonResponse
    {
        return response()->json($computer->load('employee.department', 'productAssignments.product'));
    }

    public function update(Request $request, Computer $computer): JsonResponse
    {
        $validated = $request->validate([
            'mac_address' => ['sometimes', 'required', 'string', 'max:255', 'unique:computers,mac_address,'.$computer->id],
            'name' => ['nullable', 'string', 'max:255'],
            'ip_address' => ['nullable', 'string', 'max:255'],
            'employee_id' => ['nullable', 'exists:employees,id'],
        ]);

        $computer->update($validated);

        return response()->json($computer->load('employee.department', 'productAssignments.product'));
    }

    public function destroy(Computer $computer): JsonResponse
    {
        $computer->delete();

        return response()->json(null, 204);
    }

    /**
<<<<<<< HEAD
     * List all computer specifications with deduplication and employee/department enrichment.
     * GET /api/computer-specs
     */
    public function listSpecs(): JsonResponse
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

            /** @var Employee|null $emp */
            $emp = ! empty($spec->username) ? ($employeesByName[strtolower(trim($spec->username))] ?? null) : null;
            /** @var Department|null $dept */
            $dept = $emp ? $emp->department : null;
            $spec->employee_name = $emp ? $emp->name : $spec->username;
            $spec->employee_department = $dept ? $dept->name : $spec->department;

            $uniqueSpecs->push($spec);
        }

        return response()->json($uniqueSpecs->values());
    }

    /**
     * Store computer specifications from a JSON payload.
     * POST /api/computer-specs
     */
    public function storeSpecs(Request $request): JsonResponse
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

        $spec = $this->computerSpecService->storePayload($rawJson, $additional);

        return response()->json($spec, 201);
    }

    /**
     * Scan a remote Windows machine via SSH and store the result.
     * POST /api/computer-specs/remote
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

            $this->computerSpecService->storePayload($specs);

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
     * Update specific computer specification fields.
     * PUT /api/computer-specs/{spec}
     */
    public function updateSpec(Request $request, ComputerSpec $spec): JsonResponse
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

        /** @var Employee|null $emp */
        $emp = ! empty($spec->username) ? Employee::with('department')->where('name', trim($spec->username))->first() : null;
        /** @var Department|null $dept */
        $dept = $emp ? $emp->department : null;
        $spec->employee_name = $emp ? $emp->name : $spec->username;
        $spec->employee_department = $dept ? $dept->name : $spec->department;

        return response()->json($spec);
    }

    /**
     * Clear all stored computer specifications.
     * DELETE /api/computer-specs
     */
    public function destroySpecs(): JsonResponse
    {
        ComputerSpec::query()->delete();

        return response()->json(['message' => 'All computer specifications cleared successfully.']);
    }

    /**
     * Export all computer specifications into a CSV file.
     * GET /api/computer-specs/export
     */
    public function exportSpecs(): \Symfony\Component\HttpFoundation\StreamedResponse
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

    /**
     * Scan ARP table, auto-store specs, and return results.
     * GET /api/computer/specs
     */
    public function scanArp(): JsonResponse
    {
        try {
            $result = $this->arpScannerService->getArpTable();
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'The ARP scanner could not retrieve the network table.',
            ], 503);
        }

        $specsList = $this->computerSpecService->scanAndStoreArp();
        $timestamp = $result['ran_at'];

        return response()->json([
            'specs' => $specsList,
            'source' => $result['source'],
            'scanned_at' => $timestamp,
        ]);
    }
}
=======
     * Get joined computers, product_assignments, and products for a computer.
     * SQL: SELECT c.*, p.name, p.type, pa.serial_number FROM computers c JOIN product_assignments pa on c.id=pa.computer_id JOIN products p ON pa.product_id = p.id WHERE c.id = ?
     */
    public function assignedProducts(int $id): JsonResponse
    {
        $results = DB::table('computers as c')
            ->join('product_assignments as pa', 'c.id', '=', 'pa.computer_id')
            ->join('products as p', 'pa.product_id', '=', 'p.id')
            ->where('c.id', $id)
            ->select('c.*', 'p.name as product_name', 'p.type as product_type', 'pa.serial_number')
            ->get();

        return response()->json($results);
    }
}
>>>>>>> main
