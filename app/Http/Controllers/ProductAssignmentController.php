<?php

namespace App\Http\Controllers;

use App\Models\ProductAssignment;
use App\Services\AuditLogger;
use App\Traits\AuthorizesPermissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductAssignmentController extends Controller
{
    use AuthorizesPermissions;

    public function store(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'products', 'create');

        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'computer_id' => ['required', 'exists:computers,id'],
            'serial_number' => ['nullable', 'string', 'max:255'],
        ]);

        $assignment = ProductAssignment::create($validated)->load('product', 'computer');
        AuditLogger::log(
            $request, 'assign', 'product_assignment', $assignment->id,
            ($assignment->product->name ?? 'Product').' → '.($assignment->computer->name ?? $assignment->computer->mac_address ?? 'Computer')
        );

        return response()->json($assignment, 201);
    }

    public function update(Request $request, ProductAssignment $productAssignment): JsonResponse
    {
        // $this->checkPermission($request, 'products', 'edit');

        $validated = $request->validate([
            'product_id' => ['sometimes', 'required', 'exists:products,id'],
            'computer_id' => ['sometimes', 'required', 'exists:computers,id'],
            'serial_number' => ['nullable', 'string', 'max:255'],
        ]);
        $before = $productAssignment->getAttributes();
        $productAssignment->update($validated);
        $productAssignment->load('product', 'computer');
        AuditLogger::log(
            $request, 'update', 'product_assignment', $productAssignment->id,
            ($productAssignment->product->name ?? 'Product').' → '.($productAssignment->computer->name ?? $productAssignment->computer->mac_address ?? 'Computer'),
            changes: AuditLogger::diff($productAssignment, $before)
        );

        return response()->json($productAssignment->load('product', 'computer'));
    }

    public function destroy(Request $request, ProductAssignment $productAssignment): JsonResponse
    {
        $this->checkPermission($request, 'products', 'delete');

        $productAssignment->load('product', 'computer');
        $id = $productAssignment->id;
        $label = ($productAssignment->product->name ?? 'Product').' → '.($productAssignment->computer->name ?? $productAssignment->computer->mac_address ?? 'Computer');
        $productAssignment->delete();
        AuditLogger::log($request, 'unassign', 'product_assignment', $id, $label);

        return response()->json(null, 204);
    }
}
