<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Traits\AuthorizesPermissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    use AuthorizesPermissions;

    public function index(Request $request): JsonResponse
    {
        return response()->json(Product::withCount('productAssignments')->orderBy('name')->get());
        $this->checkPermission($request, 'products', 'view');

        return response()->json(Product::orderBy('name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'products', 'create');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', 'string', 'max:255'],
        ]);

        $product = Product::create($validated);

        return response()->json($product, 201);
    }

    public function show(Request $request, Product $product): JsonResponse
    {
        $this->checkPermission($request, 'products', 'view');

        return response()->json($product);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $this->checkPermission($request, 'products', 'edit');

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'type' => ['sometimes', 'required', 'string', 'max:255'],
        ]);

        $product->update($validated);

        return response()->json($product);
    }

    public function destroy(Request $request, Product $product): JsonResponse
    {
        $this->checkPermission($request, 'products', 'delete');

        $product->delete();

        return response()->json(null, 204);
    }
}
