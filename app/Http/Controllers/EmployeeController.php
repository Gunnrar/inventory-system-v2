<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreEmployeeRequest;
use App\Http\Requests\UpdateEmployeeRequest;
use App\Models\Computer;
use App\Models\Employee;
use App\Models\FloorPlanElement;
use App\Services\AuditLogger;
use App\Traits\AuthorizesPermissions;
use Illuminate\Http\Request;

class EmployeeController extends Controller
{
    use AuthorizesPermissions;

    public function index(Request $request)
    {
        $this->checkPermission($request, 'employees', 'view');

        return response()->json(Employee::with(['department', 'computers.productAssignments.product'])->get());
    }

    public function store(StoreEmployeeRequest $request)
    {
        $this->checkPermission($request, 'employees', 'create');

        $employee = Employee::create($request->validated());
        AuditLogger::log($request, 'create', 'employee', $employee->id, $employee->name ?? "Employee #{$employee->id}");

        return response()->json($employee->load(['department', 'computers.productAssignments.product']), 201);
    }

    public function update(UpdateEmployeeRequest $request, Employee $employee)
    {
        $this->checkPermission($request, 'employees', 'edit');

        $before = $employee->getAttributes();
        $employee->update($request->validated());

        AuditLogger::log(
            $request, 'update', 'employee', $employee->id, $employee->name ?? "Employee #{$employee->id}",
            changes: AuditLogger::diff($employee, $before)
        );

        return response()->json($employee->load(['department', 'computers.productAssignments.product']));
    }

    public function destroy(Request $request, Employee $employee)
    {
        $this->checkPermission($request, 'employees', 'delete');

        $id = $employee->id;
        $label = $employee->name ?? "Employee #{$id}";
        Computer::where('employee_id', $id)->update(['employee_id' => null]);
        FloorPlanElement::where('employee_id', $id)->update(['employee_id' => null, 'computer_id' => null]);
        $employee->delete();
        AuditLogger::log($request, 'delete', 'employee', $id, $label);

        return response()->json(['success' => true]);
    }
}
