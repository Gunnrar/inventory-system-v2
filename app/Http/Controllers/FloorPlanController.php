<?php

namespace App\Http\Controllers;

use App\Models\Computer;
use App\Models\FloorPlanElement;
use App\Services\AuditLogger;
use App\Traits\AuthorizesPermissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FloorPlanController extends Controller
{
    use AuthorizesPermissions;

    private function checkMapOrFloorplanPermission(Request $request, string $action): void
    {
        try {
            $this->checkPermission($request, 'map', $action);
        } catch (\Throwable $e) {
            $this->checkPermission($request, 'floorplan', $action);
        }
    }

    public function index(Request $request): JsonResponse
    {
        $this->checkMapOrFloorplanPermission($request, 'view');

        $query = FloorPlanElement::with([
            'computer.productAssignments.product',
            'employee.department',
            'employee.computers.productAssignments.product',
        ]);

        if ($request->has('zone') && $request->query('zone') !== 'all') {
            $query->where('zone', $request->query('zone'));
        }

        $elements = $query->get();

        return response()->json($elements);
    }

    public function store(Request $request): JsonResponse
    {
        $this->checkMapOrFloorplanPermission($request, 'edit');

        $validated = $request->validate([
            'type' => ['required', 'string', 'max:255'],
            'label' => ['nullable', 'string', 'max:255'],
            'x' => ['required', 'numeric'],
            'y' => ['required', 'numeric'],
            'width' => ['nullable', 'numeric'],
            'height' => ['nullable', 'numeric'],
            'rotation' => ['nullable', 'integer'],
            'computer_id' => ['nullable', 'exists:computers,id'],
            'employee_id' => ['nullable', 'exists:employees,id'],
            'zone' => ['nullable', 'string', 'max:255'],
        ]);

        $validated['zone'] = ! empty($validated['zone']) ? $validated['zone'] : 'Main Office';

        // Enforce 1 Computer per Workstation (unmount from any previous table)
        if (! empty($validated['computer_id'])) {
            FloorPlanElement::where('computer_id', $validated['computer_id'])->update(['computer_id' => null]);
        }

        // Enforce 1 Assigned Table per Employee (unassign from any previous table, keeping that table's computer attached)
        if (! empty($validated['employee_id'])) {
            FloorPlanElement::where('employee_id', $validated['employee_id'])->update(['employee_id' => null]);
        }

        $element = FloorPlanElement::create($validated);

        // Sync Computer Specs: if desk is created with both a computer and an employee, link them.
        if (! empty($validated['computer_id']) && ! empty($validated['employee_id'])) {
            Computer::where('employee_id', $validated['employee_id'])
                ->where('id', '!=', $validated['computer_id'])
                ->update(['employee_id' => null]);
            Computer::where('id', $validated['computer_id'])
                ->update(['employee_id' => $validated['employee_id']]);
        }

        $loaded = $element->load([
            'computer.productAssignments.product',
            'employee.department',
            'employee.computers.productAssignments.product',
        ]);

        $compName = $loaded->computer?->name ?: ($loaded->computer?->mac_address ?: null);
        $empName = $loaded->employee?->name ?: null;
        $label = $loaded->label ?: ($compName && $empName ? "Workstation ({$compName} / {$empName})" : ($compName ? "Workstation ({$compName})" : ($empName ? "Workstation ({$empName})" : "Workstation #{$loaded->id}")));

        AuditLogger::log(
            $request,
            'create',
            'workstation',
            $element->id,
            $label,
            changes: [
                'type' => ['old' => null, 'new' => $element->type],
                'computer' => ['old' => null, 'new' => $compName ?: 'Unassigned'],
                'assigned_employee' => ['old' => null, 'new' => $empName ?: 'Unassigned'],
                'zone' => ['old' => null, 'new' => $element->zone],
            ]
        );

        return response()->json($loaded, 201);
    }

    public function update(Request $request, FloorPlanElement $floorPlanElement): JsonResponse
    {
        $this->checkMapOrFloorplanPermission($request, 'edit');

        $validated = $request->validate([
            'type' => ['sometimes', 'required', 'string', 'max:255'],
            'label' => ['nullable', 'string', 'max:255'],
            'x' => ['sometimes', 'required', 'numeric'],
            'y' => ['sometimes', 'required', 'numeric'],
            'width' => ['nullable', 'numeric'],
            'height' => ['nullable', 'numeric'],
            'rotation' => ['nullable', 'integer'],
            'computer_id' => ['nullable', 'exists:computers,id'],
            'employee_id' => ['nullable', 'exists:employees,id'],
            'zone' => ['nullable', 'string', 'max:255'],
        ]);

        if (array_key_exists('zone', $validated) && empty($validated['zone'])) {
            $validated['zone'] = 'Main Office';
        }

        $before = $floorPlanElement->getAttributes();
        $oldCompId = $floorPlanElement->computer_id;
        $oldEmpId = $floorPlanElement->employee_id;

        // Enforce 1 Computer per Workstation (unmount from any previous table)
        // Also clear the Computer Specs link if the evicted desk was paired (had both computer + employee).
        if (array_key_exists('computer_id', $validated) && ! empty($validated['computer_id'])) {
            $evictedComputerDesks = FloorPlanElement::where('computer_id', $validated['computer_id'])
                ->where('id', '!=', $floorPlanElement->id)
                ->get();
            foreach ($evictedComputerDesks as $evicted) {
                if ($evicted->employee_id) {
                    Computer::where('id', $validated['computer_id'])
                        ->where('employee_id', $evicted->employee_id)
                        ->update(['employee_id' => null]);
                }
            }
            FloorPlanElement::where('computer_id', $validated['computer_id'])
                ->where('id', '!=', $floorPlanElement->id)
                ->update(['computer_id' => null]);
        }

        // Enforce 1 Assigned Table per Employee (unassign from any previous table, keeping that table's computer attached)
        // Also clear the Computer Specs link if the evicted desk was paired (had both employee + computer).
        if (array_key_exists('employee_id', $validated) && ! empty($validated['employee_id'])) {
            $evictedEmployeeDesks = FloorPlanElement::where('employee_id', $validated['employee_id'])
                ->where('id', '!=', $floorPlanElement->id)
                ->get();
            foreach ($evictedEmployeeDesks as $evicted) {
                if ($evicted->computer_id) {
                    Computer::where('id', $evicted->computer_id)
                        ->where('employee_id', $validated['employee_id'])
                        ->update(['employee_id' => null]);
                }
            }
            FloorPlanElement::where('employee_id', $validated['employee_id'])
                ->where('id', '!=', $floorPlanElement->id)
                ->update(['employee_id' => null]);
        }

        $floorPlanElement->update($validated);

        // --- Sync Computer Specs ------------------------------------------------
        // Derive the current state of the desk after the floor plan update.
        $newCompId = array_key_exists('computer_id', $validated) ? $validated['computer_id'] : $oldCompId;
        $newEmpId = array_key_exists('employee_id', $validated) ? $validated['employee_id'] : $oldEmpId;
        $compChanged = array_key_exists('computer_id', $validated);
        $empChanged = array_key_exists('employee_id', $validated);

        if ($compChanged || $empChanged) {
            // "Unmount All": both computer_id and employee_id are being set to null at the same time.
            // This is a floor plan cleanup — the Computer Specs relationship must be PRESERVED.
            $isUnmountAll = $compChanged && $empChanged && empty($newCompId) && empty($newEmpId);

            // Step 1: if the desk previously had both a computer AND an employee and something changed,
            // clear the old specs link — UNLESS this is an Unmount All (floor plan cleanup only).
            if (! $isUnmountAll && ! empty($oldCompId) && ! empty($oldEmpId)) {
                if ($newCompId != $oldCompId || $newEmpId != $oldEmpId) {
                    Computer::where('id', $oldCompId)
                        ->where('employee_id', $oldEmpId)
                        ->update(['employee_id' => null]);
                }
            }

            // Step 2: if the desk now has both a computer AND an employee, create the specs link.
            if (! empty($newCompId) && ! empty($newEmpId)) {
                // Remove this employee from any other desk they were previously seated at.
                // Must use orWhereNull: in SQL, `column != X` never matches NULL values,
                // so desks with no computer would be missed, causing a duplicate floor plan entry.
                FloorPlanElement::where('employee_id', $newEmpId)
                    ->where(function ($q) use ($newCompId) {
                        $q->where('computer_id', '!=', $newCompId)
                            ->orWhereNull('computer_id');
                    })
                    ->update(['employee_id' => null]);

                // Assign the employee to the computer on this desk.
                Computer::where('id', $newCompId)
                    ->update(['employee_id' => $newEmpId]);
            }
        }
        // ------------------------------------------------------------------------

        $loaded = $floorPlanElement->load([
            'computer.productAssignments.product',
            'employee.department',
            'employee.computers.productAssignments.product',
        ]);

        $action = 'update';
        if (array_key_exists('computer_id', $validated) || array_key_exists('employee_id', $validated)) {
            // Detect a removal of either mount (computer and/or employee left the desk)
            $removedSomething = (
                (array_key_exists('computer_id', $validated) && empty($validated['computer_id']) && ! empty($oldCompId)) ||
                (array_key_exists('employee_id', $validated) && empty($validated['employee_id']) && ! empty($oldEmpId))
            );

            if ($removedSomething) {
                $action = 'unassign';
            } elseif (! empty($floorPlanElement->computer_id) || ! empty($floorPlanElement->employee_id)) {
                $action = ($oldCompId || $oldEmpId) ? 'reassign' : 'assign';
            } elseif ($oldCompId || $oldEmpId) {
                $action = 'unassign';
            }
        }

        $compName = $loaded->computer?->name ?: ($loaded->computer?->mac_address ?: null);
        $empName = $loaded->employee?->name ?: null;
        $label = $loaded->label ?: ($compName && $empName ? "Workstation ({$compName} / {$empName})" : ($compName ? "Workstation ({$compName})" : ($empName ? "Workstation ({$empName})" : "Workstation #{$loaded->id}")));

        AuditLogger::log(
            $request,
            $action,
            'workstation',
            $floorPlanElement->id,
            $label,
            changes: AuditLogger::diff($floorPlanElement, $before)
        );

        return response()->json($loaded);
    }

    public function destroy(Request $request, FloorPlanElement $floorPlanElement): JsonResponse
    {
        $this->checkMapOrFloorplanPermission($request, 'edit');

        $id = $floorPlanElement->id;
        $compName = $floorPlanElement->computer?->name ?: ($floorPlanElement->computer?->mac_address ?: null);
        $empName = $floorPlanElement->employee?->name ?: null;
        $label = $floorPlanElement->label ?: ($compName && $empName ? "Workstation ({$compName} / {$empName})" : "Workstation #{$id}");

        // Sync Computer Specs: if the workstation had both a computer and an employee, clear the specs link.
        if ($floorPlanElement->computer_id && $floorPlanElement->employee_id) {
            Computer::where('id', $floorPlanElement->computer_id)
                ->where('employee_id', $floorPlanElement->employee_id)
                ->update(['employee_id' => null]);
        }

        $floorPlanElement->delete();

        AuditLogger::log($request, 'delete', 'workstation', $id, $label);

        return response()->json(null, 204);
    }
}
