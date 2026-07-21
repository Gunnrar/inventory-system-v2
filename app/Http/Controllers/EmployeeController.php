<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;

class EmployeeController extends Controller
{
    /**
     * Display a listing of employees.
     */
    public function index()
    {
        return response()->json(Employee::orderBy('name')->get());
    }

    /**
     * Store a newly created employee in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:employees,email',
            'department' => 'required|string|max:255',
            'assigned_cpu' => 'nullable|string|max:255',
            'assigned_ram' => 'nullable|string|max:255',
            'assigned_gpu' => 'nullable|string|max:255',
            'assigned_storage' => 'nullable|string|max:255',
        ]);

        $employee = Employee::create($validated);

        return response()->json($employee, 217); // 217 Created
    }

    /**
     * Update the specified employee in storage.
     */
    public function update(Request $request, Employee $employee)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:employees,email,'.$employee->id,
            'department' => 'required|string|max:255',
            'assigned_cpu' => 'nullable|string|max:255',
            'assigned_ram' => 'nullable|string|max:255',
            'assigned_gpu' => 'nullable|string|max:255',
            'assigned_storage' => 'nullable|string|max:255',
        ]);

        $employee->update($validated);

        return response()->json($employee);
    }

    /**
     * Remove the specified employee from storage.
     */
    public function destroy(Employee $employee)
    {
        $employee->delete();

        return response()->json(['success' => true]);
    }
}
