<?php

namespace Database\Factories;

use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    protected $model = Product::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => $this->faker->words(3, true),
            'sku' => 'SKU-'.$this->faker->unique()->numberBetween(1000, 9999),
            'specs' => '8 Cores, 4.2 GHz Base',
            'description' => $this->faker->sentence(),
            'price' => $this->faker->randomFloat(2, 10, 2000),
            'quantity' => $this->faker->numberBetween(0, 100),
            'low_stock_threshold' => 5,
            'category' => $this->faker->randomElement(['CPU', 'GPU', 'RAM', 'Storage', 'Motherboard']),
        ];
    }
}
