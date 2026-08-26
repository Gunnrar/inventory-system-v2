<?php

namespace Tests\Feature;

use App\Models\Computer;
use App\Models\Employee;
use App\Models\FloorPlanElement;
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

    public function test_mounting_computer_does_not_alter_specs_assignment_or_auto_assign_desk_employee(): void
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
        // Floorplan only mounts the computer to the table; it does not force-seat the employee
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => null,
        ]);
        // Computer Specs relationship is preserved
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    public function test_assigning_employee_does_not_alter_specs_assignment_or_auto_mount_computer(): void
    {
        $employee = Employee::create(['name' => 'Bob']);
        $computer = Computer::create([
            'name' => 'PC-BOB',
            'mac_address' => 'AA:BB:CC:DD:EE:FF',
            'employee_id' => $employee->id,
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
        // Floorplan only seats the employee at the table; it does not force-mount the computer
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => null,
            'employee_id' => $employee->id,
        ]);
        // Computer Specs relationship is preserved
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    public function test_placing_unlinked_user_and_computer_together_does_not_create_specs_link(): void
    {
        $computer = Computer::create([
            'name' => 'PC-COMMON',
            'mac_address' => '11:22:33:44:55:66',
            'employee_id' => null,
        ]);

        $employee = Employee::create(['name' => 'Charlie']);

        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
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
        // Placement on the same physical table does NOT link them in Computer Specs
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => null,
        ]);
    }

    public function test_unassigning_employee_from_desk_keeps_mounted_computer_and_preserves_specs(): void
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
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'employee_id' => null,
            'computer_id' => $computer->id,
        ]);
        // Computer Specs relationship remains untouched
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    public function test_unmounting_computer_from_desk_keeps_assigned_employee_and_preserves_specs(): void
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
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => null,
            'employee_id' => $employee->id,
        ]);
        // Computer Specs relationship remains untouched
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    public function test_unmounting_all_from_desk_preserves_computer_specs_relationship(): void
    {
        $employee = Employee::create(['name' => 'Fiona']);
        $computer = Computer::create([
            'name' => 'PC-FIONA',
            'mac_address' => '33:44:55:66:77:99',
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
            'employee_id' => null,
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => null,
            'employee_id' => null,
        ]);
        // Computer Specs relationship remains untouched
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

    public function test_reassigning_employee_in_specs_preserves_workstation_computers(): void
    {
        $emp1 = Employee::create(['name' => 'Jack']);
        $emp2 = Employee::create(['name' => 'Jill']);

        $comp1 = Computer::create([
            'name' => 'PC-JACK',
            'mac_address' => '77:88:99:AA:BB:CC',
            'employee_id' => $emp1->id,
        ]);

        $comp2 = Computer::create([
            'name' => 'PC-JILL',
            'mac_address' => '88:99:AA:BB:CC:DD',
            'employee_id' => $emp2->id,
        ]);

        $desk1 = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $comp1->id,
            'employee_id' => $emp1->id,
        ]);

        $desk2 = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 300,
            'y' => 200,
            'computer_id' => $comp2->id,
            'employee_id' => $emp2->id,
        ]);

        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$comp2->id}", [
            'employee_id' => $emp1->id,
        ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk1->id,
            'computer_id' => $comp1->id,
            'employee_id' => null,
        ]);

        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk2->id,
            'computer_id' => $comp2->id,
            'employee_id' => $emp1->id,
        ]);
    }

    public function test_deleting_workstation_preserves_computer_specs_relationship(): void
    {
        $employee = Employee::create(['name' => 'Kevin']);
        $computer = Computer::create([
            'name' => 'PC-KEVIN',
            'mac_address' => '99:AA:BB:CC:DD:EE',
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

        $response = $this->actingAs($this->adminUser)->deleteJson("/api/floor-plan-elements/{$desk->id}");

        $response->assertStatus(204);
        $this->assertDatabaseMissing('floor_plan_elements', [
            'id' => $desk->id,
        ]);
        // Computer Specs relationship remains untouched
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    public function test_moving_employee_from_desk_without_computer_to_desk_with_computer_preserves_specs(): void
    {
        $employee = Employee::create(['name' => 'Leo']);
        $computer = Computer::create([
            'name' => 'PC-LEO',
            'mac_address' => 'AA:11:22:33:44:55',
            'employee_id' => null,
        ]);

        $desk1 = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => null,
            'employee_id' => $employee->id,
        ]);

        $desk2 = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 300,
            'y' => 200,
            'computer_id' => $computer->id,
            'employee_id' => null,
        ]);

        $response = $this->actingAs($this->adminUser)->putJson("/api/floor-plan-elements/{$desk2->id}", [
            'employee_id' => $employee->id,
        ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk1->id,
            'computer_id' => null,
            'employee_id' => null,
        ]);

        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk2->id,
            'computer_id' => $computer->id,
            'employee_id' => $employee->id,
        ]);

        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => null,
        ]);
    }

    public function test_moving_computer_between_desks_preserves_specs(): void
    {
        $employee = Employee::create(['name' => 'Nancy']);
        $computer = Computer::create([
            'name' => 'PC-NANCY',
            'mac_address' => 'CC:33:44:55:66:77',
            'employee_id' => $employee->id,
        ]);

        $desk1 = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
            'employee_id' => null,
        ]);

        $desk2 = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 300,
            'y' => 200,
            'computer_id' => null,
            'employee_id' => null,
        ]);

        $response = $this->actingAs($this->adminUser)->putJson("/api/floor-plan-elements/{$desk2->id}", [
            'computer_id' => $computer->id,
        ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk1->id,
            'computer_id' => null,
            'employee_id' => null,
        ]);

        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk2->id,
            'computer_id' => $computer->id,
            'employee_id' => null,
        ]);

        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }
}
