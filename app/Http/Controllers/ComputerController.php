<?php

namespace App\Http\Controllers;

use App\Actions\Arp\SyncArpEntriesAction;
use App\Actions\Computer\ClearWhitelist;
use App\Actions\Computer\DeleteComputer;
use App\Actions\Computer\ExportComputerSpecs;
use App\Actions\Computer\ListComputerSpecs;
use App\Actions\Computer\RemoveFromWhitelist;
use App\Actions\Computer\SaveComputerSpecs;
use App\Actions\Computer\UpdateComputerSpecs;
use App\Models\Computer;
use App\Models\FloorPlanElement;
use App\Models\ProductAssignment;
use App\Services\ArpScannerService;
use App\Services\AuditLogger;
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

        $computers = Computer::with(['employee.department', 'productAssignments.product'])
            ->orderBy('created_at', 'desc')
            ->get();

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
            'grid_x' => ['nullable', 'integer'],
            'grid_y' => ['nullable', 'integer'],
            'grid_zone' => ['nullable', 'string', 'max:255'],
        ]);

        $computer = Computer::create($validated);
        if (! empty($validated['employee_id'])) {
            // If another computer already has this employee in Computer Specs, unassign it.
            Computer::where('employee_id', $validated['employee_id'])
                ->where('id', '!=', $computer->id)
                ->update(['employee_id' => null]);
            // Floor Plan is NOT auto-modified here — placement is an explicit user action only.
        }
        AuditLogger::log($request, 'create', 'computer', $computer->id, $computer->name ?? $computer->mac_address);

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
            'grid_x' => ['nullable', 'integer'],
            'grid_y' => ['nullable', 'integer'],
            'grid_zone' => ['nullable', 'string', 'max:255'],
        ]);

        $before = $computer->getAttributes();
        $oldEmployeeId = $computer->employee_id;
        $computer->update($validated);

        if (array_key_exists('employee_id', $validated)) {
            $newEmpId = $validated['employee_id'];
            if (! empty($newEmpId)) {
                // If another computer had this employee, unassign the employee from that computer
                $otherComps = Computer::where('employee_id', $newEmpId)
                    ->where('id', '!=', $computer->id)
                    ->get();
                foreach ($otherComps as $otherComp) {
                    $otherComp->update(['employee_id' => null]);
                    // Workstations holding the other computer KEEP the computer, but clear this employee
                    FloorPlanElement::where('computer_id', $otherComp->id)
                        ->where('employee_id', $newEmpId)
                        ->update(['employee_id' => null]);
                }

                // Seat this employee on the PC's desk — Computer Specs is authoritative,
                // always update the desk employee regardless of current occupant.
                FloorPlanElement::where('computer_id', $computer->id)
                    ->update(['employee_id' => $newEmpId]);

                // Remove this employee from any other desk they were previously seated at.
                // Note: must use orWhereNull — SQL `column != X` never matches NULL values,
                // so without this a user seated on a desk with no computer would NOT be cleared,
                // resulting in a duplicate floor plan entry.
                FloorPlanElement::where('employee_id', $newEmpId)
                    ->where(function ($q) use ($computer) {
                        $q->where('computer_id', '!=', $computer->id)
                            ->orWhereNull('computer_id');
                    })
                    ->update(['employee_id' => null]);

            } else {
                // Employee was unassigned from this computer in Computer Specs.
                // Only clear the desk employee_id if it is the same employee being unassigned —
                // never clear a different employee who was manually placed on the same desk.
                FloorPlanElement::where('computer_id', $computer->id)
                    ->where('employee_id', $oldEmployeeId)
                    ->update(['employee_id' => null]);
            }
        }

        $action = 'update';
        if (array_key_exists('employee_id', $validated) && $oldEmployeeId !== $validated['employee_id']) {
            if ($oldEmployeeId && $validated['employee_id']) {
                $action = 'reassign';
            } elseif ($validated['employee_id']) {
                $action = 'assign';
            } else {
                $action = 'unassign';
            }
        }

        AuditLogger::log(
            $request, $action, 'computer', $computer->id, $computer->name ?? $computer->mac_address,
            changes: AuditLogger::diff($computer, $before)
        );

        return response()->json($computer->load('employee.department', 'productAssignments.product'));
    }

    public function destroy(Request $request, Computer $computer, DeleteComputer $action): JsonResponse
    {
        $this->checkPermission($request, 'computers', 'delete');

        $id = $computer->id;
        $label = $computer->name ?? $computer->mac_address;
        $action->handle($computer);
        AuditLogger::log($request, 'delete', 'computer', $id, $label);

        return response()->json(null, 204);
    }

    /**
     * List all computers with their hardware specs (via product_assignments) and employee/department.
     * Shapes the response to match the frontend's expected computer-spec format.
     * GET /api/computer-specs
     */
    // Moved to app/Actions/Computer/ListComputerSpecs.php
    public function listSpecs(ListComputerSpecs $action): JsonResponse
    {
        return $action->handle();
    }

    /**
     * Store computer specifications from a JSON payload.
     * POST /api/computer-specs
     */
    public function storeSpecs(Request $request): JsonResponse
    {
        // $this->checkPermission($request, 'specs', 'create');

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

        AuditLogger::log(
            $request, 'import', 'computer', $spec->id ?? null,
            $additional['computer_name'] ?? $additional['x-computer-name'] ?? 'Uploaded spec'
        );

        return response()->json($spec, 201);
    }

    /**
     * Scan a remote Windows machine via SSH and store the result.
     * POST /api/computer-specs/remote
     */
    // Moved to app/Actions/Computer/SaveComputerSpecs.php
    public function scanRemote(Request $request, SaveComputerSpecs $action): JsonResponse
    {
        // $this->checkPermission($request, 'specs', 'create');

        $validated = $request->validate([
            'ip' => 'required|string|ip',
            'username' => 'nullable|string|max:255',
            'password' => 'nullable|string',
        ]);

        $specs = $action->handle(
            $validated['ip'],
            $validated['username'] ?? '',
            $validated['password'] ?? ''
        );

        AuditLogger::log($request, 'scan', 'computer', null, $validated['ip'], metadata: ['ip' => $validated['ip']]);

        return response()->json([
            'status' => 'success',
            'target_ip' => $validated['ip'],
            'inventory' => $specs,
        ]);
    }

    // Moved to app/Actions/Computer/UpdateComputerSpecs.php
    public function updateSpec(Request $request, Computer $computer, UpdateComputerSpecs $action): JsonResponse
    {
        $this->checkPermission($request, 'specs', 'edit');

        $validated = $request->validate([
            'computer_name' => 'nullable|string|max:255',
            'name' => 'nullable|string|max:255',
            'username' => 'nullable|string|max:255',
            'department' => 'nullable|string|max:255',
            'ip_address' => 'nullable|string|max:255',
            'mac_address' => 'nullable|string|max:255|unique:computers,mac_address,'.$computer->id,
        ]);

        $before = $computer->getAttributes();
        $computer = $action->handle($computer, $validated);
        AuditLogger::log(
            $request, 'update', 'computer', $computer->id, $computer->name ?? $computer->mac_address,
            changes: AuditLogger::diff($computer, $before)
        );

        return response()->json($computer);
    }

    /**
     * Clear all stored computer specifications (removes all product_assignments).
     * DELETE /api/computer-specs
     */
    public function destroySpecs(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'specs', 'delete');

        ProductAssignment::query()->delete();
        AuditLogger::log($request, 'delete', 'computer', null, 'All computer specifications', metadata: ['scope' => 'all']);
        Computer::query()->delete();

        return response()->json(['message' => 'All computer specifications cleared successfully.']);
    }

    // Moved to app/Actions/Computer/ExportComputerSpecs.php
    public function exportSpecs(Request $request, ExportComputerSpecs $action): StreamedResponse
    {
        return $action->handle($request);
    }

    /**
     * Scan ARP table, dispatch jobs for every discovered device, and return results.
     * GET /api/computer/specs
     */
    public function scanArp(Request $request, SyncArpEntriesAction $syncArpEntries): JsonResponse
    {
        $this->checkPermission($request, 'specs', 'create');

        try {
            $result = $this->arpScannerService->getArpTable();
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'The ARP scanner could not retrieve the network table.',
            ], 503);
        }

        $dispatched = $syncArpEntries->execute($result['entries']);
        $timestamp = $result['ran_at'];

        AuditLogger::log(
            $request, 'scan', 'computer', null, 'ARP scan',
            metadata: ['source' => $result['source'], 'jobs_dispatched' => $dispatched]
        );

        return response()->json([
            'specs' => array_map(fn ($entry) => [
                'IP' => $entry['ip_address'] ?? '',
                'MAC' => $entry['mac_address'] ?? '',
            ], $result['entries']),
            'source' => $result['source'],
            'scanned_at' => $timestamp,
            'jobs_dispatched' => $dispatched,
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

    public function whitelisted(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'computers', 'view');

        $computers = Computer::where('is_whitelisted', true)
            ->orderBy('name')
            ->get();

        return response()->json($computers);
    }

    public function removeFromWhitelist(Request $request, Computer $computer, RemoveFromWhitelist $action): JsonResponse
    {
        $this->checkPermission($request, 'computers', 'edit');
        $computer = $action->handle($computer);

        return response()->json($computer);
    }

    public function clearWhitelist(Request $request, ClearWhitelist $action): JsonResponse
    {
        $this->checkPermission($request, 'computers', 'edit');

        $count = $action->handle();

        return response()->json(['cleared' => $count]);
    }
}
