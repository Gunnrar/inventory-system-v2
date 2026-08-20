<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDepartmentRequest;
use App\Http\Requests\UpdateDepartmentRequest;
use App\Models\Department;
use App\Services\AuditLogger;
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
        AuditLogger::log($request, 'create', 'department', $department->id, $department->name);

        return response()->json($department, 201);
    }

    public function update(UpdateDepartmentRequest $request, Department $department)
    {
        $this->checkPermission($request, 'departments', 'edit');

        $before = $department->getAttributes();
        $department->update($request->validated());
        AuditLogger::log(
            $request, 'update', 'department', $department->id, $department->name,
            changes: AuditLogger::diff($department, $before)
        );

        return response()->json($department->loadCount('employees'));
    }

    public function destroy(Request $request, Department $department)
    {
        $this->checkPermission($request, 'departments', 'delete');

        $name = $department->name;
        $id = $department->id;
        $department->delete();
        AuditLogger::log($request, 'delete', 'department', $id, $name);

        return response()->json(['success' => true]);
    }
}
