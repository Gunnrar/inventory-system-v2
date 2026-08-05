<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDepartmentRequest;
use App\Http\Requests\UpdateDepartmentRequest;
use App\Models\Department;
use App\Traits\AuthorizesPermissions;
use Illuminate\Http\Request;

class DepartmentController extends Controller
{
    use AuthorizesPermissions;

    public function index(Request $request)
    {
        $this->checkPermission($request, 'departments', 'view');

        return response()->json(
            Department::withCount('employees')->get()
        );
    }

    public function store(StoreDepartmentRequest $request)
    {
        $this->checkPermission($request, 'departments', 'create');

        $department = Department::create($request->validated());

        return response()->json($department, 201);
    }

    public function update(UpdateDepartmentRequest $request, Department $department)
    {
        $this->checkPermission($request, 'departments', 'edit');

        $department->update($request->validated());

        return response()->json($department->loadCount('employees'));
    }

    public function destroy(Request $request, Department $department)
    {
        $this->checkPermission($request, 'departments', 'delete');

        $department->delete();

        return response()->json(['success' => true]);
    }
}
