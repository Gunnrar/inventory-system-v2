<?php

namespace App\Http\Controllers;

use App\Models\Computer;
use App\Models\FloorPlanElement;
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
            FloorPlanElement::where('computer_id', $validated['computer_id'])->update(['computer_id' => null, 'employee_id' => null]);
        }

        // Enforce 1 Assigned Table per Employee (unassign from any previous table)
        if (! empty($validated['employee_id'])) {
            FloorPlanElement::where('employee_id', $validated['employee_id'])->update(['employee_id' => null, 'computer_id' => null]);
        }

        $element = FloorPlanElement::create($validated);

        // If computer was mounted with an employee, ensure computer is linked to employee in database
        if ($element->computer_id && $element->employee_id) {
            $comp = Computer::find($element->computer_id);
            if ($comp && $comp->employee_id !== $element->employee_id) {
                $comp->update(['employee_id' => $element->employee_id]);
            }
        }

        return response()->json($element->load([
            'computer.productAssignments.product',
            'employee.department',
            'employee.computers.productAssignments.product',
        ]), 201);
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

        // When removing either computer or employee from desk, remove BOTH from the desk.
        // NOTE: We do NOT unassign the employee from the computer in the database! They remain linked together in inventory.
        if ((array_key_exists('computer_id', $validated) && empty($validated['computer_id'])) ||
            (array_key_exists('employee_id', $validated) && empty($validated['employee_id']))) {
            $validated['computer_id'] = null;
            $validated['employee_id'] = null;
        }

        $effectiveComputerId = array_key_exists('computer_id', $validated) ? $validated['computer_id'] : $floorPlanElement->computer_id;
        $effectiveEmployeeId = array_key_exists('employee_id', $validated) ? $validated['employee_id'] : $floorPlanElement->employee_id;

        // Enforce 1 Computer per Workstation (unmount from any previous table)
        if (array_key_exists('computer_id', $validated) && ! empty($validated['computer_id'])) {
            FloorPlanElement::where('computer_id', $validated['computer_id'])
                ->where('id', '!=', $floorPlanElement->id)
                ->update(['computer_id' => null, 'employee_id' => null]);
        }

        // Enforce 1 Assigned Table per Employee (unassign from any previous table)
        if (array_key_exists('employee_id', $validated) && ! empty($validated['employee_id'])) {
            FloorPlanElement::where('employee_id', $validated['employee_id'])
                ->where('id', '!=', $floorPlanElement->id)
                ->update(['employee_id' => null, 'computer_id' => null]);
        }

        $floorPlanElement->update($validated);

        // If desk now has both computer and employee, link them if not already linked
        if ($floorPlanElement->computer_id && $floorPlanElement->employee_id) {
            $comp = Computer::find($floorPlanElement->computer_id);
            if ($comp && $comp->employee_id !== $floorPlanElement->employee_id) {
                $comp->update(['employee_id' => $floorPlanElement->employee_id]);
            }
        }

        return response()->json($floorPlanElement->load([
            'computer.productAssignments.product',
            'employee.department',
            'employee.computers.productAssignments.product',
        ]));
    }

    public function destroy(Request $request, FloorPlanElement $floorPlanElement): JsonResponse
    {
        $this->checkMapOrFloorplanPermission($request, 'edit');

        $floorPlanElement->delete();

        return response()->json(null, 204);
    }
}
