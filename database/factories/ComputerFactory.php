<?php

namespace Database\Factories;

use App\Models\Computer;
use App\Models\Employee;
use App\Models\Product;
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
            'name' => $this->faker->company().' PC',
            'mac_address' => $this->faker->unique()->macAddress(),
            'ip_address' => '192.168.150.'.$this->faker->numberBetween(2, 254),
            'employee_id' => Employee::factory(),
            'scan_status' => 'scanned',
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

    /**
     * Alias for withFullHardwareSpecs() — attaches a complete set of
     * hardware components to each created computer.
     */
    public function withFullInventory(): static
    {
        return $this->withFullHardwareSpecs();
    }

    /**
     * Assign specific IP addresses to each created computer, in order.
     */
    public function withSpecificIps(array $ips): static
    {
        return $this->sequence(...array_map(fn ($ip) => ['ip_address' => $ip], $ips));
    }

    /**
     * Attach a complete set of 6 core hardware components (CPU, GPU, RAM, Storage, Motherboard, Monitor)
     * plus random extra RAM sticks and storage drives.
     */
    public function withFullHardwareSpecs(): static
    {
        return $this->afterCreating(function (Computer $computer) {
            $types = ['CPU', 'Motherboard', 'GPU', 'Monitor', 'RAM', 'Storage'];

            foreach ($types as $type) {
                $product = Product::inRandomOrder()->where('type', $type)->first()
                    ?? Product::factory()->create(['type' => $type]);

                ProductAssignment::factory()->create([
                    'computer_id' => $computer->id,
                    'product_id' => $product->id,
                    'serial_number' => strtoupper($type).'-'.fake()->bothify('??-####-????'),
                ]);
            }

            // Additional RAM sticks (0 to 3 extra)
            $extraRamCount = fake()->numberBetween(0, 3);
            for ($r = 0; $r < $extraRamCount; $r++) {
                $ram = Product::inRandomOrder()->where('type', 'RAM')->first()
                    ?? Product::factory()->create(['type' => 'RAM']);

                ProductAssignment::factory()->create([
                    'computer_id' => $computer->id,
                    'product_id' => $ram->id,
                    'serial_number' => 'RAM-'.fake()->bothify('??-####-????'),
                ]);
            }

            // Additional Storage drives (0 to 2 extra)
            $extraStorageCount = fake()->numberBetween(0, 2);
            for ($s = 0; $s < $extraStorageCount; $s++) {
                $storage = Product::inRandomOrder()->where('type', 'Storage')->first()
                    ?? Product::factory()->create(['type' => 'Storage']);

                ProductAssignment::factory()->create([
                    'computer_id' => $computer->id,
                    'product_id' => $storage->id,
                    'serial_number' => 'SSD-'.fake()->bothify('??-####-????'),
                ]);
            }
        });
    }
}
