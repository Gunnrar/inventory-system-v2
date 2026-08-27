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
        return $this->actingAs(User::factory()->create([
            'role' => 'IT Administrator',
        ]));
    }

    private function actingAsSupportWithout(string $module, string $action): self
    {
        $user = User::factory()->create([
            'role' => 'IT Support Staff',
            'permissions' => [
                $module => [$action => false],
            ],
        ]);

        return $this->withSession(['user_id' => $user->id]);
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

    public function test_store_specs_rejects_unauthorized_user(): void
    {
        $response = $this->actingAsSupportWithout('specs', 'create')
            ->postJson('/api/computer-specs', [
                'Computer' => ['Name' => 'PC-UNAUTH', 'MACAddress' => '11:22:33:44:55:66'],
            ]);

        $response->assertForbidden();
    }

    public function test_store_specs_rejects_empty_payload(): void
    {
        $admin = User::factory()->create(['role' => 'IT Administrator']);

        $response = $this->withSession(['user_id' => $admin->id])
            ->postJson('/api/computer-specs', []);

        $response->assertStatus(400)
            ->assertJsonPath('message', 'Empty payload or invalid JSON.');
    }

    public function test_store_specs_stores_computer_and_creates_audit_log(): void
    {
        $admin = User::factory()->create(['role' => 'IT Administrator']);

        $payload = [
            'computer_name' => 'PC-FINANCE-01',
            'ip_address' => '192.168.10.88',
            'mac_address' => 'AA:BB:CC:DD:EE:11',
            'CPU' => [
                'Name' => 'Intel Core i7-12700',
                'SerialNumber' => 'CPU12345',
            ],
            'RAM' => [
                'Name' => 'Corsair 16GB DDR4',
                'SerialNumber' => 'RAM12345',
            ],
        ];

        $response = $this->withSession(['user_id' => $admin->id])
            ->postJson('/api/computer-specs', $payload, [
                'X-Computer-Name' => 'PC-FINANCE-01',
            ]);

        $response->assertCreated();

        $this->assertDatabaseHas('computers', [
            'name' => 'PC-FINANCE-01',
            'mac_address' => 'aa:bb:cc:dd:ee:11',
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'import',
            'entity_type' => 'computer',
        ]);
    }

    public function test_scan_remote_rejects_unauthorized_user(): void
    {
        $response = $this->actingAsSupportWithout('specs', 'create')
            ->postJson('/api/computer-specs/remote', [
                'ip' => '192.168.10.50',
            ]);

        $response->assertForbidden();
    }

    public function test_scan_remote_validates_ip(): void
    {
        $admin = User::factory()->create(['role' => 'IT Administrator']);

        $response = $this->withSession(['user_id' => $admin->id])
            ->postJson('/api/computer-specs/remote', [
                'ip' => 'not-a-valid-ip',
            ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['ip']);
    }

    public function test_destroy_specs_rejects_unauthorized_user(): void
    {
        $response = $this->actingAsSupportWithout('specs', 'delete')
            ->deleteJson('/api/computer-specs');

        $response->assertForbidden();
    }

    public function test_destroy_specs_clears_all_computers_and_assignments(): void
    {
        $admin = User::factory()->create(['role' => 'IT Administrator']);

        $computer = Computer::create([
            'name' => 'PC-TO-DELETE',
            'mac_address' => '00:11:22:33:44:55',
        ]);
        $product = Product::create(['name' => 'Test CPU', 'type' => 'CPU']);
        ProductAssignment::create([
            'computer_id' => $computer->id,
            'product_id' => $product->id,
        ]);

        $response = $this->withSession(['user_id' => $admin->id])
            ->deleteJson('/api/computer-specs');

        $response->assertOk()
            ->assertJsonPath('message', 'All computer specifications cleared successfully.');

        expect(Computer::count())->toBe(0)
            ->and(ProductAssignment::count())->toBe(0);
    }

    public function test_export_computer_specs_returns_spreadsheet_download(): void
    {
        $admin = User::factory()->create(['role' => 'IT Administrator']);

        $computer = Computer::create([
            'name' => 'PC-EXPORT',
            'mac_address' => '00:AA:BB:CC:DD:EE',
            'ip_address' => '192.168.10.15',
        ]);
        $product = Product::create(['name' => 'Intel Core i5', 'type' => 'CPU']);
        ProductAssignment::create([
            'computer_id' => $computer->id,
            'product_id' => $product->id,
        ]);

        $response = $this->withSession(['user_id' => $admin->id])
            ->get('/api/computer-specs/export');

        $response->assertOk();
        $response->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        $this->assertStringContainsString('attachment; filename="computer_specifications_', $response->headers->get('Content-Disposition'));
    }
}
