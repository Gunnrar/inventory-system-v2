<?php

namespace Tests\Unit;

use App\Models\RoutedSubnet;
use Database\Seeders\RoutedSubnetSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RoutedSubnetSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeds_default_inventory_subnets_with_full_host_range(): void
    {
        (new RoutedSubnetSeeder)->run();

        $this->assertDatabaseCount('routed_subnets', 3);
        $this->assertDatabaseHas('routed_subnets', ['subnet' => '192.168.10', 'max_host' => 255]);
        $this->assertDatabaseHas('routed_subnets', ['subnet' => '192.168.20', 'max_host' => 255]);
        $this->assertDatabaseHas('routed_subnets', ['subnet' => '192.168.150', 'max_host' => 255]);
    }

    public function test_is_idempotent_and_does_not_duplicate(): void
    {
        $seeder = new RoutedSubnetSeeder;
        $seeder->run();
        $seeder->run();

        $this->assertDatabaseCount('routed_subnets', 3);
    }

    public function test_does_not_wipe_user_configured_subnets(): void
    {
        // An administrator-created subnet must survive a re-seed.
        RoutedSubnet::create(['subnet' => '192.168.30', 'max_host' => 42]);

        (new RoutedSubnetSeeder)->run();

        $this->assertDatabaseCount('routed_subnets', 4);
        $this->assertDatabaseHas('routed_subnets', ['subnet' => '192.168.30', 'max_host' => 42]);
        $this->assertDatabaseHas('routed_subnets', ['subnet' => '192.168.10', 'max_host' => 255]);
    }
}
