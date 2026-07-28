<?php

namespace App\Http\Controllers;

use App\Models\Computer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ComputerController extends Controller
{
    public function index(): JsonResponse
    {
        $computers = Computer::with('employee.department', 'productAssignments.product')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($computers);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mac_address' => ['required', 'string', 'max:255', 'unique:computers,mac_address'],
            'ip_address' => ['nullable', 'string', 'max:255'],
            'employee_id' => ['nullable', 'exists:employees,id'],
        ]);

        $computer = Computer::create($validated);

        return response()->json($computer->load('employee.department', 'productAssignments.product'), 201);
    }

    public function show(Computer $computer): JsonResponse
    {
        return response()->json($computer->load('employee.department', 'productAssignments.product'));
    }

    public function update(Request $request, Computer $computer): JsonResponse
    {
        $validated = $request->validate([
            'mac_address' => ['sometimes', 'required', 'string', 'max:255', 'unique:computers,mac_address,' . $computer->id],
            'ip_address' => ['nullable', 'string', 'max:255'],
            'employee_id' => ['nullable', 'exists:employees,id'],
        ]);

        $computer->update($validated);

        return response()->json($computer->load('employee.department', 'productAssignments.product'));
    }

    public function destroy(Computer $computer): JsonResponse
    {
        $computer->delete();

        return response()->json(null, 204);
    }
}
