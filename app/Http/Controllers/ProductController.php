<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    /**
     * Display a listing of the products.
     */
    public function index()
    {
        $products = Product::orderBy('name')->get();
        $employees = Employee::all();

        $products->each(function ($product) use ($employees) {
            $users = $employees->filter(function ($employee) use ($product) {
                return ($product->category === 'CPU' && $employee->assigned_cpu === $product->name) ||
                       ($product->category === 'GPU' && $employee->assigned_gpu === $product->name) ||
                       ($product->category === 'RAM' && $employee->assigned_ram === $product->name) ||
                       ($product->category === 'Storage' && $employee->assigned_storage === $product->name);
            });

            $product->assigned_employees = $users->values()->map(function ($emp) {
                return [
                    'id' => $emp->id,
                    'name' => $emp->name,
                    'department' => $emp->department,
                ];
            })->toArray();
        });

        return response()->json($products);
    }

    /**
     * Store a newly created product in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'sku' => 'required|string|max:100|unique:products,sku',
            'specs' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'price' => 'nullable|numeric|min:0',
            'quantity' => 'required|integer|min:0',
            'low_stock_threshold' => 'required|integer|min:0',
            'category' => 'required|string|max:255',
        ]);

        $validated['price'] = $validated['price'] ?? 0;

        return DB::transaction(function () use ($validated) {
            $product = Product::create($validated);

            if ($product->quantity > 0) {
                StockMovement::create([
                    'product_id' => $product->id,
                    'type' => 'in',
                    'quantity' => $product->quantity,
                    'note' => 'Initial stock on creation',
                ]);
            }

            return response()->json($product, 217);
        });
    }

    /**
     * Update the specified product in storage.
     */
    public function update(Request $request, Product $product)
    {
        $oldQuantity = $product->quantity;

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'sku' => 'required|string|max:100|unique:products,sku,'.$product->id,
            'specs' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'price' => 'nullable|numeric|min:0',
            'quantity' => 'required|integer|min:0',
            'low_stock_threshold' => 'required|integer|min:0',
            'category' => 'required|string|max:255',
        ]);

        $validated['price'] = $validated['price'] ?? 0;

        return DB::transaction(function () use ($validated, $product, $oldQuantity) {
            $product->update($validated);

            $diff = $product->quantity - $oldQuantity;
            if ($diff !== 0) {
                StockMovement::create([
                    'product_id' => $product->id,
                    'type' => $diff > 0 ? 'in' : 'out',
                    'quantity' => abs($diff),
                    'note' => 'Manual adjustment via Edit Component',
                ]);
            }

            return response()->json($product);
        });
    }

    /**
     * Remove the specified product from storage.
     */
    public function destroy(Product $product)
    {
        $product->delete();

        return response()->json(['success' => true]);
    }

    /**
     * Adjust the stock level of a product.
     */
    public function adjustStock(Request $request, Product $product)
    {
        $validated = $request->validate([
            'adjustment' => 'required|integer|not_in:0',
            'note' => 'nullable|string|max:255',
        ]);

        return DB::transaction(function () use ($validated, $product) {
            $adjustment = $validated['adjustment'];
            $newQuantity = $product->quantity + $adjustment;

            if ($newQuantity < 0) {
                return response()->json([
                    'message' => 'Adjusting this stock would result in a negative quantity.',
                    'errors' => ['adjustment' => ['Cannot adjust below zero stock.']],
                ], 422);
            }

            $product->quantity = $newQuantity;
            $product->save();

            StockMovement::create([
                'product_id' => $product->id,
                'type' => $adjustment > 0 ? 'in' : 'out',
                'quantity' => abs($adjustment),
                'note' => $validated['note'] ?: ($adjustment > 0 ? 'Stock addition' : 'Stock reduction'),
            ]);

            return response()->json($product);
        });
    }

    /**
     * Retrieve all stock movements history.
     */
    public function movements()
    {
        $movements = StockMovement::with('product')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($movements);
    }
}
