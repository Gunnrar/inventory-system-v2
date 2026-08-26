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

        // Auto-assign: if computer_id provided without employee_id, check if computer already has employee_id
        if (! empty($validated['computer_id']) && empty($validated['employee_id'])) {
            $comp = Computer::find($validated['computer_id']);
            if ($comp && $comp->employee_id) {
                $validated['employee_id'] = $comp->employee_id;
            }
        }

        // Auto-assign: if employee_id provided without computer_id, check if employee already has an assigned computer
        if (! empty($validated['employee_id']) && empty($validated['computer_id'])) {
            $empComp = Computer::where('employee_id', $validated['employee_id'])->first();
            if ($empComp) {
                $validated['computer_id'] = $empComp->id;
            }
        }

        // Enforce 1 Computer per Workstation (unmount from any previous table)
        if (! empty($validated['computer_id'])) {
            FloorPlanElement::where('computer_id', $validated['computer_id'])->update(['computer_id' => null]);
        }

        // Enforce 1 Assigned Table per Employee (unassign from any previous table, keeping that table's computer attached)
        if (! empty($validated['employee_id'])) {
            FloorPlanElement::where('employee_id', $validated['employee_id'])->update(['employee_id' => null]);
        }

        $element = FloorPlanElement::create($validated);

        // If computer was mounted with an employee, ensure computer is linked to employee in database
        if ($element->computer_id && $element->employee_id) {
            $comp = Computer::find($element->computer_id);
            if ($comp && $comp->employee_id !== $element->employee_id) {
                $comp->update(['employee_id' => $element->employee_id]);
            }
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

        // Auto-assign: if mounting a computer and desk has no employee assigned, check if computer has an assigned employee
        if (array_key_exists('computer_id', $validated) && ! empty($validated['computer_id']) && ! array_key_exists('employee_id', $validated) && empty($floorPlanElement->employee_id)) {
            $comp = Computer::find($validated['computer_id']);
            if ($comp && $comp->employee_id) {
                $validated['employee_id'] = $comp->employee_id;
            }
        }

        // Auto-assign: if assigning an employee and desk has no computer mounted, check if employee already has an assigned computer
        if (array_key_exists('employee_id', $validated) && ! empty($validated['employee_id']) && ! array_key_exists('computer_id', $validated) && empty($floorPlanElement->computer_id)) {
            $empComp = Computer::where('employee_id', $validated['employee_id'])->first();
            if ($empComp) {
                $validated['computer_id'] = $empComp->id;
            }
        }

        // Removing a computer/employee from the desk is independent on the layout:
        // - clearing computer_id unmounts the PC and clears its employee assignment link
        // - clearing employee_id unassigns the employee from the workstation and unlinks the PC
        // - clearing both unmounts all and clears the PC assignment link

        if (array_key_exists('computer_id', $validated) && empty($validated['computer_id']) && ! empty($oldCompId)) {
            Computer::where('id', $oldCompId)->update(['employee_id' => null]);
        }

        if (array_key_exists('employee_id', $validated) && empty($validated['employee_id']) && ! empty($oldEmpId) && ! empty($oldCompId)) {
            Computer::where('id', $oldCompId)->where('employee_id', $oldEmpId)->update(['employee_id' => null]);
        }

        if (array_key_exists('computer_id', $validated) && ! empty($validated['computer_id']) && ! empty($oldCompId) && $validated['computer_id'] != $oldCompId) {
            Computer::where('id', $oldCompId)->where('employee_id', $oldEmpId)->update(['employee_id' => null]);
        }

        $effectiveComputerId = array_key_exists('computer_id', $validated) ? $validated['computer_id'] : $floorPlanElement->computer_id;
        $effectiveEmployeeId = array_key_exists('employee_id', $validated) ? $validated['employee_id'] : $floorPlanElement->employee_id;

        // Enforce 1 Computer per Workstation (unmount from any previous table)
        if (array_key_exists('computer_id', $validated) && ! empty($validated['computer_id'])) {
            FloorPlanElement::where('computer_id', $validated['computer_id'])
                ->where('id', '!=', $floorPlanElement->id)
                ->update(['computer_id' => null]);
        }

        // Enforce 1 Assigned Table per Employee (unassign from any previous table, keeping that table's computer attached)
        if (array_key_exists('employee_id', $validated) && ! empty($validated['employee_id'])) {
            FloorPlanElement::where('employee_id', $validated['employee_id'])
                ->where('id', '!=', $floorPlanElement->id)
                ->update(['employee_id' => null]);
        }

        $floorPlanElement->update($validated);

        // If desk now has both computer and employee, link them if not already linked
        if ($floorPlanElement->computer_id && $floorPlanElement->employee_id) {
            $comp = Computer::find($floorPlanElement->computer_id);
            if ($comp) {
                // If another computer had this employee, clear it
                Computer::where('employee_id', $floorPlanElement->employee_id)
                    ->where('id', '!=', $comp->id)
                    ->update(['employee_id' => null]);

                if ($comp->employee_id !== $floorPlanElement->employee_id) {
                    $comp->update(['employee_id' => $floorPlanElement->employee_id]);
                }
            }
        }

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
