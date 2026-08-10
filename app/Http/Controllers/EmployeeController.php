<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreEmployeeRequest;
use App\Http\Requests\UpdateEmployeeRequest;
use App\Models\Employee;
use App\Traits\AuthorizesPermissions;
use Illuminate\Http\Request;

class EmployeeController extends Controller
{
    use AuthorizesPermissions;

    public function index(Request $request)
    {
        $this->checkPermission($request, 'employees', 'view');

        return response()->json(Employee::with(['department', 'computers'])->get());
    }

    public function store(StoreEmployeeRequest $request)
    {
        $this->checkPermission($request, 'employees', 'create');

        $employee = Employee::create($request->validated());

        return response()->json($employee->load(['department', 'computers']), 201);
    }

    public function update(UpdateEmployeeRequest $request, Employee $employee)
    {
        $this->checkPermission($request, 'employees', 'edit');

        $employee->update($request->validated());

        return response()->json($employee->load(['department', 'computers']));
    }

    public function destroy(Request $request, Employee $employee)
    {
        $this->checkPermission($request, 'employees', 'delete');

        $employee->delete();

        return response()->json(['success' => true]);
    }
}
