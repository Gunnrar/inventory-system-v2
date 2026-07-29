<?php

namespace App\Http\Controllers;

use App\Models\Computer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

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
            'name' => ['nullable', 'string', 'max:255'],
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
            'mac_address' => ['sometimes', 'required', 'string', 'max:255', 'unique:computers,mac_address,'.$computer->id],
            'name' => ['nullable', 'string', 'max:255'],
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

    /**
     * Get joined computers, product_assignments, and products for a computer.
     * SQL: SELECT c.*, p.name, p.type, pa.serial_number FROM computers c JOIN product_assignments pa on c.id=pa.computer_id JOIN products p ON pa.product_id = p.id WHERE c.id = ?
     */
    public function assignedProducts(int $id): JsonResponse
    {
        $results = DB::table('computers as c')
            ->join('product_assignments as pa', 'c.id', '=', 'pa.computer_id')
            ->join('products as p', 'pa.product_id', '=', 'p.id')
            ->where('c.id', $id)
            ->select('c.*', 'p.name as product_name', 'p.type as product_type', 'pa.serial_number')
            ->get();

        return response()->json($results);
    }
}
