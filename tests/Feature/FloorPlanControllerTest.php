<?php

namespace Tests\Feature;

use App\Models\Computer;
use App\Models\Employee;
use App\Models\FloorPlanElement;
use App\Models\Product;
use App\Models\ProductAssignment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FloorPlanControllerTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminUser = User::factory()->create([
            'role' => 'IT Administrator',
        ]);
    }

    public function test_can_list_floor_plan_elements(): void
    {
        FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 10,
            'y' => 20,
        ]);

        $response = $this->actingAs($this->adminUser)->getJson('/api/floor-plan-elements?zone=Main+Office');

        $response->assertStatus(200)->assertJsonCount(1);
    }

    public function test_can_create_floor_plan_element_with_default_zone_fallback(): void
    {
        $response = $this->actingAs($this->adminUser)->postJson('/api/floor-plan-elements', [
            'type' => 'table',
            'x' => 10,
            'y' => 20,
            'width' => 10,
            'height' => 6,
            'rotation' => 0,
            'zone' => '',
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('floor_plan_elements', [
            'type' => 'table',
            'zone' => 'Main Office',
        ]);
    }

    public function test_can_delete_floor_plan_element(): void
    {
        $element = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 10,
            'y' => 20,
        ]);

        $response = $this->actingAs($this->adminUser)->deleteJson("/api/floor-plan-elements/{$element->id}");

        $response->assertStatus(204);
        $this->assertDatabaseMissing('floor_plan_elements', [
            'id' => $element->id,
        ]);
    }

    public function test_auto_assigns_employee_when_mounting_computer_with_assigned_employee(): void
    {
        $employee = Employee::create(['name' => 'Alice']);
        $computer = Computer::create([
            'name' => 'PC-ALICE',
            'mac_address' => '00:11:22:33:44:55',
            'employee_id' => $employee->id,
        ]);

        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
        ]);

        $response = $this->actingAs($this->adminUser)->putJson("/api/floor-plan-elements/{$desk->id}", [
            'computer_id' => $computer->id,
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    public function test_auto_mounts_computer_when_assigning_employee_with_assigned_computer(): void
    {
        $employee = Employee::create(['name' => 'Bob']);
        $computer = Computer::create([
            'name' => 'PC-BOB',
            'mac_address' => 'AA:BB:CC:DD:EE:FF',
            'employee_id' => $employee->id,
        ]);

        $product = Product::create(['name' => 'Dell 27 Monitor', 'type' => 'Monitor']);
        ProductAssignment::create([
            'computer_id' => $computer->id,
            'product_id' => $product->id,
            'serial_number' => 'SN-12345',
        ]);

        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
        ]);

        $response = $this->actingAs($this->adminUser)->putJson("/api/floor-plan-elements/{$desk->id}", [
            'employee_id' => $employee->id,
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => $employee->id,
        ]);

        // Verify product assignments are eager-loaded
        $json = $response->json();
        $this->assertNotEmpty($json['computer']['product_assignments']);
        $this->assertEquals('Dell 27 Monitor', $json['computer']['product_assignments'][0]['product']['name']);
    }

    public function test_syncs_computer_employee_id_when_assigning_to_desk(): void
    {
        $computer = Computer::create([
            'name' => 'PC-COMMON',
            'mac_address' => '11:22:33:44:55:66',
        ]);

        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
        ]);

        $employee = Employee::create(['name' => 'Charlie']);

        $response = $this->actingAs($this->adminUser)->putJson("/api/floor-plan-elements/{$desk->id}", [
            'employee_id' => $employee->id,
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    public function test_unassigning_employee_from_desk_keeps_mounted_computer(): void
    {
        $employee = Employee::create(['name' => 'David']);
        $computer = Computer::create([
            'name' => 'PC-DAVID',
            'mac_address' => '22:33:44:55:66:77',
            'employee_id' => $employee->id,
        ]);

        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
            'employee_id' => $employee->id,
        ]);

        $response = $this->actingAs($this->adminUser)->putJson("/api/floor-plan-elements/{$desk->id}", [
            'employee_id' => null,
        ]);

        $response->assertStatus(200);
        // Only the employee is unassigned; the mounted computer stays on the desk.
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'employee_id' => null,
            'computer_id' => $computer->id,
        ]);
        // Computer and employee remain linked in inventory
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    public function test_unmounting_computer_from_desk_keeps_assigned_employee(): void
    {
        $employee = Employee::create(['name' => 'Eve']);
        $computer = Computer::create([
            'name' => 'PC-EVE',
            'mac_address' => '33:44:55:66:77:88',
            'employee_id' => $employee->id,
        ]);

        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
            'employee_id' => $employee->id,
        ]);

        $response = $this->actingAs($this->adminUser)->putJson("/api/floor-plan-elements/{$desk->id}", [
            'computer_id' => null,
        ]);

        $response->assertStatus(200);
        // Only the computer is unmounted; the assigned employee stays on the desk.
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => null,
            'employee_id' => $employee->id,
        ]);
        // Computer and employee remain linked in inventory
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    public function test_updating_computer_employee_syncs_floor_plan_element(): void
    {
        $employee1 = Employee::create(['name' => 'Frank']);
        $employee2 = Employee::create(['name' => 'Grace']);
        $computer = Computer::create([
            'name' => 'PC-FRANK',
            'mac_address' => '44:55:66:77:88:99',
            'employee_id' => $employee1->id,
        ]);

        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
            'employee_id' => $employee1->id,
        ]);

        // Update computer employee in Computers module
        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$computer->id}", [
            'employee_id' => $employee2->id,
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => $employee2->id,
        ]);
    }

    public function test_unassigning_computer_employee_syncs_floor_plan_element(): void
    {
        $employee = Employee::create(['name' => 'Henry']);
        $computer = Computer::create([
            'name' => 'PC-HENRY',
            'mac_address' => '55:66:77:88:99:AA',
            'employee_id' => $employee->id,
        ]);

        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
            'employee_id' => $employee->id,
        ]);

        // Unassign computer employee in Computers module
        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$computer->id}", [
            'employee_id' => null,
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => null,
            'employee_id' => null,
        ]);
    }

    public function test_deleting_employee_clears_floor_plan_and_computer(): void
    {
        $employee = Employee::create(['name' => 'Iris']);
        $computer = Computer::create([
            'name' => 'PC-IRIS',
            'mac_address' => '66:77:88:99:AA:BB',
            'employee_id' => $employee->id,
        ]);

        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
            'employee_id' => $employee->id,
        ]);

        $response = $this->actingAs($this->adminUser)->deleteJson("/api/employees/{$employee->id}");

        $response->assertStatus(200);
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => null,
            'employee_id' => null,
        ]);
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => null,
        ]);
    }
}
