<?php

namespace App\Http\Controllers;

use App\Models\ProductAssignment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductAssignmentController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'computer_id' => ['required', 'exists:computers,id'],
            'serial_number' => ['nullable', 'string', 'max:255'],
        ]);

        $assignment = ProductAssignment::create($validated);

        return response()->json($assignment->load('product', 'computer'), 201);
    }

    public function update(Request $request, ProductAssignment $productAssignment): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['sometimes', 'required', 'exists:products,id'],
            'computer_id' => ['sometimes', 'required', 'exists:computers,id'],
            'serial_number' => ['nullable', 'string', 'max:255'],
        ]);

        $productAssignment->update($validated);

        return response()->json($productAssignment->load('product', 'computer'));
    }

    public function destroy(ProductAssignment $productAssignment): JsonResponse
    {
        $productAssignment->delete();

        return response()->json(null, 204);
    }
}
