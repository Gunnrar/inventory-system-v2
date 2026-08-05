<?php

namespace App\Http\Controllers;

use App\Models\Computer;
use App\Models\Department;
use App\Models\Employee;
use App\Models\ProductAssignment;
use App\Services\ArpScannerService;
use App\Services\ComputerSpecService;
use App\Traits\AuthorizesPermissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ComputerController extends Controller
{
    use AuthorizesPermissions;

    public function __construct(
        protected ArpScannerService $arpScannerService,
        protected ComputerSpecService $computerSpecService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'computers', 'view');

        $computers = Computer::orderBy('created_at', 'desc')->get();

        return response()->json($computers);
    }

    public function store(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'computers', 'create');

        $validated = $request->validate([
            'mac_address' => ['required', 'string', 'max:255', 'unique:computers,mac_address'],
            'name' => ['nullable', 'string', 'max:255'],
            'ip_address' => ['nullable', 'string', 'max:255'],
            'employee_id' => ['nullable', 'exists:employees,id'],
        ]);

        $computer = Computer::create($validated);

        return response()->json($computer->load('employee.department', 'productAssignments.product'), 201);
    }

    public function show(Request $request, Computer $computer): JsonResponse
    {
        $this->checkPermission($request, 'computers', 'view');

        return response()->json($computer->load('employee.department', 'productAssignments.product'));
    }

    public function update(Request $request, Computer $computer): JsonResponse
    {
        $this->checkPermission($request, 'computers', 'edit');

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
        $computer->productAssignments()->delete();
        $computer->delete();
    public function destroy(Request $request, Computer $computer, DeleteComputer $action): JsonResponse
    {
        $this->checkPermission($request, 'computers', 'delete');

        $action->handle($computer);

        return response()->json(null, 204);
    }

    public function listSpecs(): JsonResponse
    {
        $computers = Computer::with('employee.department', 'productAssignments.product')
            ->orderBy('updated_at', 'desc')
            ->get();

        $mapped = $computers->map(function (Computer $computer): array {
            $assignments = $computer->productAssignments;

            $cpu = $assignments->first(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'cpu');
            $gpu = $assignments->first(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'gpu');
            $ramList = $assignments->filter(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'ram');
            $storage = $assignments->filter(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'storage');
            $os = $assignments->first(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'os');
            $monitor = $assignments->first(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'monitor');

            $emp = $computer->employee;
            $dept = $emp?->department;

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
                'monitor_name' => $monitor?->product?->name,
                'updated_at' => $computer->updated_at,
                'created_at' => $computer->created_at,
                'product_assignments' => $assignments->values(),
            ];
        });

        return response()->json($mapped->values());
    }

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

    public function scanRemote(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ip' => 'required|string|ip',
            'username' => 'required|string|max:255',
            'password' => 'required|string',
        ]);

        $specs = $this->computerSpecService->scanRemoteHost(
            $validated['ip'],
            $validated['username'],
            $validated['password']
        );

        return response()->json([
            'status' => 'success',
            'target_ip' => $validated['ip'],
            'inventory' => $specs,
        ]);
    }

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

        $computerUpdates = array_filter([
            'name' => $validated['computer_name'] ?? $validated['name'] ?? null,
            'ip_address' => $validated['ip_address'] ?? null,
            'mac_address' => $validated['mac_address'] ?? null,
        ], fn ($v) => $v !== null);

        if (! empty($computerUpdates)) {
            $computer->update($computerUpdates);
        }

        $username = trim($validated['username'] ?? '');
        $departmentName = trim($validated['department'] ?? '');

        if (! empty($username)) {
            $deptId = null;
            if (! empty($departmentName)) {
                $department = Department::firstOrCreate(['name' => $departmentName]);
                $deptId = $department->id;
            }

            $emp = Employee::where('name', $username)->first();
            if (! $emp) {
                $emp = Employee::create(['name' => $username, 'department_id' => $deptId]);
            } elseif ($deptId && $emp->department_id !== $deptId) {
                $emp->update(['department_id' => $deptId]);
            }

            $computer->update(['employee_id' => $emp->id]);
        }

        return response()->json($computer->fresh()->load('employee.department', 'productAssignments.product'));
    }

    public function destroySpecs(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'specs', 'delete');

        ProductAssignment::query()->delete();

        return response()->json(['message' => 'All computer specifications cleared successfully.']);
    }

    public function exportSpecs(): StreamedResponse
    {
        $filename = 'computer-specs-'.now()->format('Y-m-d-His').'.csv';

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return response()->stream(function (): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            fputcsv($handle, [
                'ID', 'Computer Name', 'IP Address', 'MAC Address',
                'Employee Name', 'Department', 'CPU', 'GPU',
                'RAM Sticks', 'Storage Drives', 'OS', 'Monitor', 'Last Updated',
            ]);

            Computer::with('employee.department', 'productAssignments.product')
                ->orderBy('updated_at', 'desc')
                ->chunk(100, function ($computers) use ($handle): void {
                    foreach ($computers as $computer) {
                        $assignments = $computer->productAssignments;

                        $cpu = $assignments->first(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'cpu');
                        $gpu = $assignments->first(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'gpu');
                        $ramList = $assignments->filter(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'ram');
                        $storage = $assignments->filter(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'storage');
                        $os = $assignments->first(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'os');
                        $monitor = $assignments->first(fn ($a) => $a->product !== null && strtolower($a->product->type) === 'monitor');

                        $emp = $computer->employee;

                        fputcsv($handle, [
                            $computer->id,
                            $computer->name,
                            $computer->ip_address,
                            $computer->mac_address,
                            $emp !== null ? $emp->name : 'Unassigned',
                            ($emp !== null && $emp->department !== null) ? $emp->department->name : 'Unassigned',
                            ($cpu !== null && $cpu->product !== null) ? $cpu->product->name : 'N/A',
                            ($gpu !== null && $gpu->product !== null) ? $gpu->product->name : 'N/A',
                            $ramList->count(),
                            $storage->count(),
                            ($os !== null && $os->product !== null) ? $os->product->name : 'N/A',
                            ($monitor !== null && $monitor->product !== null) ? $monitor->product->name : 'N/A',
                            $computer->updated_at?->toIso8601String() ?? '',
                        ]);
                    }
                });

            fclose($handle);
        }, 200, $headers);
    }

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
