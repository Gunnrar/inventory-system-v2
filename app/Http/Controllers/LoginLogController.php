<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\LoginLog;
use Illuminate\Http\Request;

class LoginLogController extends Controller
{
    /**
     * Display a listing of login logs.
     */
    public function index()
    {
        return response()->json(LoginLog::with('employee')->orderBy('created_at', 'desc')->get());
    }

    /**
     * Store a login log entry.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'action' => 'required|string|in:Login,Logout',
            'specs_cpu' => 'nullable|string|max:255',
            'specs_ram' => 'nullable|string|max:255',
            'specs_gpu' => 'nullable|string|max:255',
            'specs_storage' => 'nullable|string|max:255',
        ]);

        $employee = Employee::findOrFail($validated['employee_id']);

        $log = LoginLog::create([
            'employee_id' => $employee->id,
            'employee_name' => $employee->name,
            'action' => $validated['action'],
            'specs_cpu' => $validated['specs_cpu'] ?? ($employee->assigned_cpu ?: 'Integrated CPU'),
            'specs_ram' => $validated['specs_ram'] ?? ($employee->assigned_ram ?: '8GB RAM Default'),
            'specs_gpu' => $validated['specs_gpu'] ?? ($employee->assigned_gpu ?: 'Integrated GPU'),
            'specs_storage' => $validated['specs_storage'] ?? ($employee->assigned_storage ?: '256GB SSD Default'),
        ]);

        return response()->json($log, 217);
    }
}
