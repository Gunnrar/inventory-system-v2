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

    public function definition(): array
    {
        $types = ['Monitor', 'Storage', 'RAM', 'GPU', 'CPU', 'Motherboard'];

        return [
            'name' => ucfirst($this->faker->words(2, true)),
            'type' => $this->faker->randomElement($types),
        ];
    }
}
