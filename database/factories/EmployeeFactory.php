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
            'name' => fake()->name(),
            'department_id' => null,
            'mac_address' => null,
            'assigned_cpu' => null,
            'assigned_ram' => null,
            'assigned_gpu' => null,
            'assigned_storage' => null,
        ];
    }
}
