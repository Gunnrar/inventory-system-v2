<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;

/**
 * TODO: Placeholder EmployeeController implementation.
 * This placeholder exists to resolve existing test dependencies until the full Employee feature is implemented.
 * Replace with the real EmployeeController later.
 */
class EmployeeController extends Controller
{
    /**
     * TODO: Placeholder index method.
     */
    public function index()
    {
        return response()->json(Employee::all(), 200);
    }

    /**
     * TODO: Placeholder store method.
     */
    public function store(Request $request)
    {
        $employee = Employee::create($request->all());

        return response()->json($employee, 217);
    }
}
