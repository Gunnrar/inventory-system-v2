<?php

namespace Database\Factories;

use App\Models\Computer;
use App\Models\Employee;
use App\Models\ProductAssignment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Computer>
 */
class ComputerFactory extends Factory
{
    protected $model = Computer::class;

    public function definition(): array
    {
        return [
            'name' => 'PC-WORKSTATION-'.$this->faker->numberBetween(10, 99),
            'mac_address' => $this->faker->unique()->macAddress(),
            'ip_address' => '192.168.150.'.$this->faker->numberBetween(2, 254),
            'employee_id' => Employee::factory(),
        ];
    }

    /**
     * Indicate that the computer should have assigned products.
     */
    public function withProducts(int $count = 3): static
    {
        return $this->has(
            ProductAssignment::factory()->count($count),
            'productAssignments'
        );
    }
}
