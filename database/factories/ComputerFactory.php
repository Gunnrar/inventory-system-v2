<?php

namespace Database\Factories;

use App\Models\Computer;
use App\Models\Employee;
use App\Models\Product;
use App\Models\ProductAssignment;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\Sequence;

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
     * Assign specific IP addresses to the created computers.
     * The Sequence cycles through the given IPs, so each computer
     * gets one of the provided IPs in order.
     */
    public function withSpecificIps(array $ips): static
    {
        return $this->state(new Sequence(
            ...array_map(fn (string $ip) => ['ip_address' => $ip], $ips)
        ));
    }

    /**
     * Create a computer with a realistic full inventory:
     * exactly one of each core component, plus 0-3 extra RAM sticks
     * and 0-2 extra storage drives.
     *
     * Products are reused from the existing pool (or created if none exist),
     * so multiple computers share the same hardware models.
     */
    public function withFullInventory(): static
    {
        return $this
            // 1. Core components: Guarantee exactly ONE of each required type
            ->has(
                ProductAssignment::factory()
                    ->count(7)
                    ->state(new Sequence(
                        ['product_id' => ComputerFactory::randomProductOfType('CPU')],
                        ['product_id' => ComputerFactory::randomProductOfType('BIOS')],
                        ['product_id' => ComputerFactory::randomProductOfType('GPU')],
                        ['product_id' => ComputerFactory::randomProductOfType('Motherboard')],
                        ['product_id' => ComputerFactory::randomProductOfType('Monitor')],
                        ['product_id' => ComputerFactory::randomProductOfType('RAM')],
                        ['product_id' => ComputerFactory::randomProductOfType('Storage')],
                    ))
            )
            // 2. Extra RAM: Adds 0 to 3 additional memory sticks
            ->has(
                ProductAssignment::factory()
                    ->count(fake()->numberBetween(0, 3))
                    ->state(fn () => [
                        'product_id' => ComputerFactory::randomProductOfType('RAM'),
                    ])
            )
            // 3. Extra Storage: Adds 0 to 2 additional storage drives
            ->has(
                ProductAssignment::factory()
                    ->count(fake()->numberBetween(0, 2))
                    ->state(fn () => [
                        'product_id' => ComputerFactory::randomProductOfType('Storage'),
                    ])
            );
    }

    /**
     * Get a random existing product of the given type, or create one if none exists.
     */
    public static function randomProductOfType(string $type): int
    {
        return Product::where('type', $type)->inRandomOrder()->first()?->id
            ?? Product::factory()->state(['type' => $type])->create()->id;
    }
}
