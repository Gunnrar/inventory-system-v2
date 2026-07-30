<?php

namespace App\Http\Controllers;

use App\Models\Computer;
use App\Models\Department;
use App\Models\Employee;
use App\Models\ProductAssignment;
use App\Services\ArpScannerService;
use App\Services\ComputerSpecService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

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
     * List all computers with their hardware specs (via product_assignments) and employee/department.
     * Shapes the response to match the frontend's expected computer-spec format.
     * GET /api/computer-specs
     */
    public function listSpecs(): JsonResponse
    {
        /** @var Collection<int, Computer> $computers */
        $computers = Computer::with('employee.department', 'productAssignments.product')
            ->orderBy('updated_at', 'desc')
            ->get();

        $mapped = $computers->map(function (Computer $computer): array {
            $assignments = $computer->productAssignments;

            // Flatten product assignments into spec-like fields
            /** @var ProductAssignment|null $cpu */
            $cpu = $assignments->first(function (ProductAssignment $a): bool {
                return $a->product !== null && $a->product->type === 'cpu';
            });
            /** @var ProductAssignment|null $gpu */
            $gpu = $assignments->first(function (ProductAssignment $a): bool {
                return $a->product !== null && $a->product->type === 'gpu';
            });
            $ramList = $assignments->filter(function (ProductAssignment $a): bool {
                return $a->product !== null && $a->product->type === 'ram';
            });
            $storage = $assignments->filter(function (ProductAssignment $a): bool {
                return $a->product !== null && $a->product->type === 'storage';
            });
            /** @var ProductAssignment|null $os */
            $os = $assignments->first(function (ProductAssignment $a): bool {
                return $a->product !== null && $a->product->type === 'os';
            });

            /** @var Employee|null $emp */
            $emp = $computer->employee;
            /** @var Department|null $dept */
            $dept = $emp !== null ? $emp->department : null;

            return [
                'id' => $computer->id,
                'computer_name' => $computer->name,
                'ip_address' => $computer->ip_address,
                'mac_address' => $computer->mac_address,
                'employee_id' => $computer->employee_id,
                'employee_name' => $emp?->name,
                'employee_department' => $dept?->name,
                'department' => $dept?->name,
                'username' => $emp?->name,
                'cpu_name' => $cpu?->product?->name,
                'gpu_name' => $gpu?->product?->name,
                'ram_capacity' => $ramList->count(),
                'storage_capacity' => $storage->count(),
                'os_name' => $os?->product?->name,
                'updated_at' => $computer->updated_at,
                'created_at' => $computer->created_at,
                'product_assignments' => $assignments->values(),
            ];
        });

        return response()->json($mapped->values());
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
     * Update a computer's name, IP, employee assignment, and department.
     * PUT /api/computer-specs/{computer}
     */
    public function updateSpec(Request $request, Computer $computer): JsonResponse
    {
        $validated = $request->validate([
            'computer_name' => 'nullable|string|max:255',
            'name' => 'nullable|string|max:255',
            'username' => 'nullable|string|max:255',
            'department' => 'nullable|string|max:255',
            'ip_address' => 'nullable|string|max:255',
            'mac_address' => 'nullable|string|max:255|unique:computers,mac_address,'.$computer->id,
        ]);

        // Update computer fields
        $computerUpdates = array_filter([
            'name' => $validated['computer_name'] ?? $validated['name'] ?? null,
            'ip_address' => $validated['ip_address'] ?? null,
            'mac_address' => $validated['mac_address'] ?? null,
        ], fn ($v) => $v !== null);

        if (! empty($computerUpdates)) {
            $computer->update($computerUpdates);
        }

        // Sync employee & department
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
                $emp = Employee::create(['name' => $username, 'department_id' => $departmentId]);
            } elseif ($departmentId && $emp->department_id !== $departmentId) {
                $emp->update(['department_id' => $departmentId]);
            }

            $computer->update(['employee_id' => $emp->id]);
        }

        return response()->json($computer->fresh()->load('employee.department', 'productAssignments.product'));
    }

    /**
     * Clear all stored computer specifications (removes all product_assignments).
     * DELETE /api/computer-specs
     */
    public function destroySpecs(): JsonResponse
    {
        ProductAssignment::query()->delete();

        return response()->json(['message' => 'All computer specifications cleared successfully.']);
    }

    /**
     * Export all computers and their hardware specs into a CSV file.
     * GET /api/computer-specs/export
     */
    public function exportSpecs(): StreamedResponse
    {
        $computers = Computer::with('employee.department', 'productAssignments.product')
            ->orderBy('name')
            ->get();

        $headers = [
            'Content-type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename=computer_specifications.csv',
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        $columns = [
            'Computer Name',
            'User',
            'Department',
            'IP Address',
            'MAC Address',
            'CPU',
            'GPU',
            'RAM Sticks',
            'Storage Drives',
            'Last Updated',
        ];

        $callback = function () use ($computers, $columns) {
            $file = fopen('php://output', 'w');

            // Add BOM for proper UTF-8 Excel compatibility
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($file, $columns);

            foreach ($computers as $computer) {
                $assignments = $computer->productAssignments;

                /** @var ProductAssignment|null $cpu */
                $cpu = $assignments->first(function (ProductAssignment $a): bool {
                    return $a->product !== null && $a->product->type === 'cpu';
                });
                /** @var ProductAssignment|null $gpu */
                $gpu = $assignments->first(function (ProductAssignment $a): bool {
                    return $a->product !== null && $a->product->type === 'gpu';
                });
                $ramList = $assignments->filter(function (ProductAssignment $a): bool {
                    return $a->product !== null && $a->product->type === 'ram';
                });
                $storage = $assignments->filter(function (ProductAssignment $a): bool {
                    return $a->product !== null && $a->product->type === 'storage';
                });

                $employee = $computer->employee;
                $deptModel = $employee?->department;

                fputcsv($file, [
                    $computer->name ?? 'N/A',
                    $employee !== null ? $employee->name : 'N/A',
                    $deptModel !== null ? $deptModel->name : 'N/A',
                    $computer->ip_address ?? 'N/A',
                    $computer->mac_address ?? 'N/A',
                    $cpu !== null && $cpu->product !== null ? $cpu->product->name : 'N/A',
                    $gpu !== null && $gpu->product !== null ? $gpu->product->name : 'N/A',
                    $ramList->count(),
                    $storage->count(),
                    $computer->updated_at->format('Y-m-d H:i:s'),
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
