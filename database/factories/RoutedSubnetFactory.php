<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class RoutedSubnetFactory extends Factory
{
    public function definition(): array
    {
        return [
            'subnet' => '192.168.'.fake()->unique()->numberBetween(0, 255),
            'max_host' => fake()->numberBetween(0, 255),
        ];
    }
}
