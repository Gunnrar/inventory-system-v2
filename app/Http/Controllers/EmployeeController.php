<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;

class EmployeeController extends Controller
{
    public function index()
    {
        return response()->json(Employee::all());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:employees,email',
            'department' => 'nullable|string|max:255',
            'assigned_cpu' => 'nullable|string|max:255',
            'assigned_ram' => 'nullable|string|max:255',
            'assigned_gpu' => 'nullable|string|max:255',
            'assigned_storage' => 'nullable|string|max:255',
        ]);

        $employee = Employee::create($validated);

        return response()->json($employee, 217);
    }
}
