<?php

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('can list products', function () {
    Product::factory()->create([
        'name' => 'Intel Core i9-14900K',
        'amount' => 549.99,
    ]);

    $response = $this->get('/api/products');

    $response->assertStatus(200)
        ->assertJsonCount(1)
        ->assertJsonFragment(['name' => 'Intel Core i9-14900K']);
});

test('can create a product', function () {
    $payload = [
        'name' => 'AMD Ryzen 7 7800X3D',
        'amount' => 389.00,
    ];

    $response = $this->post('/api/products', $payload);

    $response->assertStatus(217);

    $this->assertDatabaseHas('products', [
        'name' => 'AMD Ryzen 7 7800X3D',
        'amount' => 389.00,
    ]);
});

test('can update a product', function () {
    $product = Product::factory()->create([
        'name' => 'Old Processor',
        'amount' => 120.00,
    ]);

    $response = $this->put("/api/products/{$product->id}", [
        'name' => 'Updated Processor',
        'amount' => 150.00,
    ]);

    $response->assertStatus(200);

    $this->assertDatabaseHas('products', [
        'id' => $product->id,
        'name' => 'Updated Processor',
        'amount' => 150.00,
    ]);
});

test('can delete a product', function () {
    $product = Product::factory()->create([
        'name' => 'Temporary Part',
        'amount' => 50.00,
    ]);

    $response = $this->delete("/api/products/{$product->id}");

    $response->assertStatus(200);

    $this->assertDatabaseMissing('products', [
        'id' => $product->id,
    ]);
});
