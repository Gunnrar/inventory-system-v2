<?php

namespace Tests\Feature;

use App\Models\Computer;
use App\Models\Product;
use App\Models\ProductAssignment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ComputerSpecsTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsAdmin(): self
    {
        return $this->actingAs(User::factory()->create());
    }

    public function test_gpu_name_prefers_discrete_gpu_over_integrated(): void
    {
        $integrated = Product::create(['name' => 'Intel(R) UHD Graphics 630', 'type' => 'GPU']);
        $discrete = Product::create(['name' => 'NVIDIA GeForce RTX 3060', 'type' => 'GPU']);

        $computer = Computer::create([
            'name' => 'PC-001',
            'ip_address' => '192.168.1.101',
            'mac_address' => 'aa:bb:cc:dd:ee:ff',
        ]);

        // WMI lists the on-board controller first, so the integrated one is assigned first.
        ProductAssignment::create([
            'computer_id' => $computer->id,
            'product_id' => $integrated->id,
            'serial_number' => 'VEN_8086&DEV_3E92',
        ]);
        ProductAssignment::create([
            'computer_id' => $computer->id,
            'product_id' => $discrete->id,
            'serial_number' => 'VEN_10DE&DEV_2507',
        ]);

        $response = $this->actingAsAdmin()->getJson('/api/computer-specs');

        $response->assertOk();
        $this->assertSame('NVIDIA GeForce RTX 3060', $response->json('0.gpu_name'));
    }
}
