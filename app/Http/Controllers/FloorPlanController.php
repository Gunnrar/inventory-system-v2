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

        $query = FloorPlanElement::with(['computer', 'employee.department']);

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

        // Enforce 1 Assigned Table per Employee (unassign from any previous table)
        if (! empty($validated['employee_id'])) {
            FloorPlanElement::where('employee_id', $validated['employee_id'])->update(['employee_id' => null]);
            Computer::where('employee_id', $validated['employee_id'])->update(['employee_id' => null]);
        }

        $element = FloorPlanElement::create($validated);

        // Sync computer's employee_id
        if ($element->computer_id) {
            $comp = Computer::find($element->computer_id);
            if ($comp) {
                $comp->update(['employee_id' => $element->employee_id]);
            }
        }

        return response()->json($element->load(['computer', 'employee.department']), 201);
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

        // Enforce 1 Computer per Workstation (unmount from any previous table)
        if (array_key_exists('computer_id', $validated) && ! empty($validated['computer_id'])) {
            FloorPlanElement::where('computer_id', $validated['computer_id'])
                ->where('id', '!=', $floorPlanElement->id)
                ->update(['computer_id' => null]);
        }

        // Enforce 1 Assigned Table per Employee (unassign from any previous table)
        if (array_key_exists('employee_id', $validated) && ! empty($validated['employee_id'])) {
            FloorPlanElement::where('employee_id', $validated['employee_id'])
                ->where('id', '!=', $floorPlanElement->id)
                ->update(['employee_id' => null]);

            Computer::where('employee_id', $validated['employee_id'])
                ->where('id', '!=', $floorPlanElement->computer_id)
                ->update(['employee_id' => null]);
        }

        $floorPlanElement->update($validated);

        // Sync computer's employee_id
        if ($floorPlanElement->computer_id) {
            $comp = Computer::find($floorPlanElement->computer_id);
            if ($comp) {
                $comp->update(['employee_id' => $floorPlanElement->employee_id]);
            }
        }

        return response()->json($floorPlanElement->load(['computer', 'employee.department']));
    }

    public function destroy(Request $request, FloorPlanElement $floorPlanElement): JsonResponse
    {
        $this->checkMapOrFloorplanPermission($request, 'edit');

        $floorPlanElement->delete();

        return response()->json(null, 204);
    }
}
