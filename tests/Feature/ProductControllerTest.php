<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductControllerTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsAdmin(): self
    {
        $user = User::factory()->create();

        return $this->actingAs($user);
    }

    public function test_can_list_products(): void
    {
        Product::create(['name' => 'Dell Monitor', 'type' => 'Monitor']);

        $response = $this->actingAsAdmin()->getJson('/api/products');

        $response->assertOk()->assertJsonCount(1);
    }

    public function test_can_create_product(): void
    {
        $response = $this->actingAsAdmin()->postJson('/api/products', [
            'name' => 'Logitech MX Keys',
            'type' => 'Keyboard',
        ]);

        $response->assertCreated()->assertJsonPath('name', 'Logitech MX Keys');
        $this->assertDatabaseHas('products', ['name' => 'Logitech MX Keys', 'type' => 'Keyboard']);
    }

    public function test_can_update_product(): void
    {
        $product = Product::create(['name' => 'Old Name', 'type' => 'Mouse']);

        $response = $this->actingAsAdmin()->putJson("/api/products/{$product->id}", [
            'name' => 'New Name',
            'type' => 'Mouse',
        ]);

        $response->assertOk()->assertJsonPath('name', 'New Name');
    }

    public function test_can_delete_product(): void
    {
        $product = Product::create(['name' => 'Trash Me', 'type' => 'Other']);

        $this->actingAsAdmin()->deleteJson("/api/products/{$product->id}")->assertNoContent();
        $this->assertDatabaseMissing('products', ['id' => $product->id]);
    }
}
