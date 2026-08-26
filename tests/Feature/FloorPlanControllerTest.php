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

    // -------------------------------------------------------------------------
    // Mounting a computer to a desk with no employee: no specs link yet
    // -------------------------------------------------------------------------

    public function test_mounting_computer_to_desk_with_no_employee_does_not_create_specs_link(): void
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
            'employee_id' => null,
        ]);
        // No employee on desk — specs link unchanged
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // Assigning employee to desk with no computer: no specs link yet
    // -------------------------------------------------------------------------

    public function test_assigning_employee_to_desk_with_no_computer_does_not_create_specs_link(): void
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
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => null,
            'employee_id' => $employee->id,
        ]);
        // No computer on desk — specs link unchanged
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // Placing user on desk that already has a computer: CREATES specs link
    // -------------------------------------------------------------------------

    public function test_placing_user_on_desk_with_computer_creates_specs_link(): void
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
        // Placement on the same desk CREATES the specs link
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // Unassigning employee from desk with computer: CLEARS specs link
    // -------------------------------------------------------------------------

    public function test_unassigning_employee_from_desk_clears_specs_link(): void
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
        // Specs link is cleared
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => null,
        ]);
    }

    // -------------------------------------------------------------------------
    // Unmounting computer from desk with employee: CLEARS specs link
    // -------------------------------------------------------------------------

    public function test_unmounting_computer_from_desk_clears_specs_link(): void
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
        // Specs link is cleared
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => null,
        ]);
    }

    // -------------------------------------------------------------------------
    // Unmount All: PRESERVES specs link (floor plan cleanup only)
    // -------------------------------------------------------------------------

    public function test_unmount_all_preserves_specs_link(): void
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
        // Unmount All is a floor plan cleanup only — Computer Specs relationship is PRESERVED
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // Computer Specs -> Floor Plan: reassigning employee updates desk
    // -------------------------------------------------------------------------

    public function test_updating_computer_employee_via_specs_moves_employee_on_floor_plan(): void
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
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee2->id,
        ]);
        // Specs is authoritative — Employee 2 now seated on the desk
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => $employee2->id,
        ]);
    }

    public function test_reassigning_employee_in_specs_displaces_old_employee_on_floor_plan(): void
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

        $this->assertDatabaseHas('computers', [
            'id' => $comp2->id,
            'employee_id' => $emp1->id,
        ]);
        // Desk 1: Jack removed (moved to PC-JILL desk)
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk1->id,
            'computer_id' => $comp1->id,
            'employee_id' => null,
        ]);
        // Desk 2: Jack now seated (Specs is authoritative — displaces Jill)
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk2->id,
            'computer_id' => $comp2->id,
            'employee_id' => $emp1->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // Delete workstation: CLEARS specs link
    // -------------------------------------------------------------------------

    public function test_deleting_workstation_clears_specs_link(): void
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
        $this->assertDatabaseMissing('floor_plan_elements', ['id' => $desk->id]);
        // Deleting a paired workstation clears the specs link
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => null,
        ]);
    }

    // -------------------------------------------------------------------------
    // Move employee to desk with computer: CREATES specs link
    // -------------------------------------------------------------------------

    public function test_moving_employee_from_desk_without_computer_to_desk_with_computer_creates_specs_link(): void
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

        // Specs link created
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // Move computer away from paired desk: CLEARS specs link
    // -------------------------------------------------------------------------

    public function test_moving_computer_away_from_paired_desk_clears_specs_link(): void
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
            'employee_id' => $employee->id,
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
            'employee_id' => $employee->id,
        ]);

        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk2->id,
            'computer_id' => $computer->id,
            'employee_id' => null,
        ]);

        // Specs link cleared — no employee on new desk
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => null,
        ]);
    }
}
