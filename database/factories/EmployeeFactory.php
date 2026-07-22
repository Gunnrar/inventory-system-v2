<?php

namespace Database\Factories;

use App\Models\Employee;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * TODO: Placeholder Employee factory.
 * Replace or expand when the real Employee module is implemented.
 *
 * @extends Factory<Employee>
 */
class EmployeeFactory extends Factory
{
    protected $model = Employee::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => $this->faker->name(),
            'email' => $this->faker->unique()->safeEmail(),
            'department' => $this->faker->randomElement(['Engineering', 'Marketing', 'Sales', 'HR', 'Finance']),
            'assigned_cpu' => 'AMD Ryzen 7 7800X3D',
            'assigned_ram' => 'Corsair Vengeance DDR5 32GB',
            'assigned_gpu' => 'NVIDIA RTX 4090 Founders Edition',
            'assigned_storage' => 'Samsung 990 Pro 2TB SSD',
        ];
    }
}
