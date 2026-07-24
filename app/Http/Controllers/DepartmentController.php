<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Http\Requests\StoreDepartmentRequest;
use App\Http\Requests\UpdateDepartmentRequest;
use App\Models\Department;

class DepartmentController extends Controller
{
    //
    public function index()
    {
        return response()->json(
            // Department::all(),
            Department::withCount('employees')->get()
        );
    }

    public function store(StoreDepartmentRequest $request)
    {
        $department = Department::create($request->validated());

        return response()->json($department, 201);
    }

    public function update(UpdateDepartmentRequest $request, Department $department)
    {
        $department->update($request->validated());

        return response()->json($department->loadCount('employees'));
    }

    public function destroy(Department $department)
    {
        $department->delete();

        return response()->json(['success' => true]);
    }
}
