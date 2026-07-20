<?php

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('can list products', function () {
    Product::factory()->create([
        'name' => 'Test Product',
        'sku' => 'TEST-01',
        'price' => 10.00,
        'quantity' => 10,
        'low_stock_threshold' => 5,
        'category' => 'Testing',
    ]);

    $response = $this->get('/api/products');

    $response->assertStatus(200)
        ->assertJsonCount(1)
        ->assertJsonFragment(['sku' => 'TEST-01']);
});

test('can create a product', function () {
    $payload = [
        'name' => 'New Tablet',
        'sku' => 'TAB-99',
        'description' => 'A test tablet device.',
        'price' => 299.99,
        'quantity' => 5,
        'low_stock_threshold' => 2,
        'category' => 'Electronics',
    ];

    $response = $this->post('/api/products', $payload);

    $response->assertStatus(217);

    $this->assertDatabaseHas('products', [
        'sku' => 'TAB-99',
        'quantity' => 5,
    ]);

    $this->assertDatabaseHas('stock_movements', [
        'type' => 'in',
        'quantity' => 5,
        'note' => 'Initial stock on creation',
    ]);
});

test('can adjust product stock count', function () {
    $product = Product::factory()->create([
        'name' => 'Monitor',
        'sku' => 'MON-22',
        'price' => 150.00,
        'quantity' => 10,
        'low_stock_threshold' => 3,
        'category' => 'Electronics',
    ]);

    $response = $this->post("/api/products/{$product->id}/adjust", [
        'adjustment' => 5,
        'note' => 'Received shipment',
    ]);

    $response->assertStatus(200);
    expect($product->fresh()->quantity)->toBe(15);

    $this->assertDatabaseHas('stock_movements', [
        'product_id' => $product->id,
        'type' => 'in',
        'quantity' => 5,
        'note' => 'Received shipment',
    ]);
});

test('can update a product details and quantity', function () {
    $product = Product::factory()->create([
        'name' => 'Old Motherboard',
        'sku' => 'MBO-11',
        'price' => 120.00,
        'quantity' => 10,
        'low_stock_threshold' => 2,
        'category' => 'Motherboard',
    ]);

    $response = $this->put("/api/products/{$product->id}", [
        'name' => 'New Motherboard',
        'sku' => 'MBO-11',
        'price' => 130.00,
        'quantity' => 15,
        'low_stock_threshold' => 3,
        'category' => 'Motherboard',
    ]);

    $response->assertStatus(200);

    $this->assertDatabaseHas('products', [
        'id' => $product->id,
        'name' => 'New Motherboard',
        'quantity' => 15,
    ]);

    $this->assertDatabaseHas('stock_movements', [
        'product_id' => $product->id,
        'type' => 'in',
        'quantity' => 5,
        'note' => 'Manual adjustment via Edit Component',
    ]);
});
