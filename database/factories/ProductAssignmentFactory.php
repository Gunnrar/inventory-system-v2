<?php

namespace Database\Factories;

use App\Models\Computer;
use App\Models\Product;
use App\Models\ProductAssignment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProductAssignment>
 */
class ProductAssignmentFactory extends Factory
{
    protected $model = ProductAssignment::class;

    public function definition(): array
    {
        return [
            'computer_id' => Computer::factory(),
            'product_id' => Product::factory(),
            'serial_number' => strtoupper($this->faker->bothify('SN-????-####')),
        ];
    }
}
