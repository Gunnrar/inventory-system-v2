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
    // Mounting PC in Floor Plan derives employee strictly from Computer Specs
    // -------------------------------------------------------------------------

    public function test_mounting_computer_auto_displays_assigned_specs_employee_on_workstation(): void
    {
        $employee = Employee::create(['name' => 'Alice']);
        $computer = Computer::create([
            'name' => 'PC-ALICE',
            'mac_address' => '00:11:22:33:44:55',
            'employee_id' => $employee->id,
        ]);

        // Empty desk
        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
        ]);

        // Mount PC-ALICE to the desk
        $response = $this->actingAs($this->adminUser)->putJson("/api/floor-plan-elements/{$desk->id}", [
            'computer_id' => $computer->id,
        ]);

        $response->assertStatus(200);

        // Desk now has PC and automatically shows Alice from Computer Specs
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => $employee->id,
        ]);

        // Computer Specs relationship remains untouched
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    public function test_mounting_computer_with_no_specs_employee_shows_vacant_workstation(): void
    {
        $computer = Computer::create([
            'name' => 'PC-UNASSIGNED',
            'mac_address' => '11:22:33:44:55:66',
            'employee_id' => null,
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
    }

    // -------------------------------------------------------------------------
    // Unmounting from workstation cleans desk and preserves Specs relationship
    // -------------------------------------------------------------------------

    public function test_unmounting_workstation_clears_workstation_and_preserves_specs_relationship(): void
    {
        $employee = Employee::create(['name' => 'Bob']);
        $computer = Computer::create([
            'name' => 'PC-BOB',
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

        // Unmount the workstation (computer_id: null)
        $response = $this->actingAs($this->adminUser)->putJson("/api/floor-plan-elements/{$desk->id}", [
            'computer_id' => null,
        ]);

        $response->assertStatus(200);

        // Desk is cleared on the floor plan
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => null,
            'employee_id' => null,
        ]);

        // Computer Specs relationship is fully preserved
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // Moving a PC between workstations moves display and preserves Specs
    // -------------------------------------------------------------------------

    public function test_moving_computer_between_workstations_moves_display_and_preserves_specs(): void
    {
        $employee = Employee::create(['name' => 'Charlie']);
        $computer = Computer::create([
            'name' => 'PC-CHARLIE',
            'mac_address' => '33:44:55:66:77:88',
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

        // Move computer to desk 2
        $response = $this->actingAs($this->adminUser)->putJson("/api/floor-plan-elements/{$desk2->id}", [
            'computer_id' => $computer->id,
        ]);

        $response->assertStatus(200);

        // Desk 1 is unmounted
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk1->id,
            'computer_id' => null,
            'employee_id' => null,
        ]);

        // Desk 2 has the computer and Charlie
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk2->id,
            'computer_id' => $computer->id,
            'employee_id' => $employee->id,
        ]);

        // Specs relationship remains unchanged
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // Deleting workstation preserves Computer Specs relationship
    // -------------------------------------------------------------------------

    public function test_deleting_workstation_preserves_specs_relationship(): void
    {
        $employee = Employee::create(['name' => 'David']);
        $computer = Computer::create([
            'name' => 'PC-DAVID',
            'mac_address' => '44:55:66:77:88:99',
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

        // Specs relationship preserved
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // Computer Specs -> Floor Plan sync
    // -------------------------------------------------------------------------

    public function test_updating_computer_employee_in_specs_syncs_floor_plan_workstation(): void
    {
        $employee1 = Employee::create(['name' => 'Eve']);
        $employee2 = Employee::create(['name' => 'Frank']);
        $computer = Computer::create([
            'name' => 'PC-EVE',
            'mac_address' => '55:66:77:88:99:AA',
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

        // Assign Employee 2 to PC-EVE via Computer Specs
        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$computer->id}", [
            'employee_id' => $employee2->id,
        ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $employee2->id,
        ]);

        // Workstation reflects Employee 2
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => $employee2->id,
        ]);
    }

    public function test_unassigning_employee_in_specs_clears_employee_from_floor_plan_workstation(): void
    {
        $employee = Employee::create(['name' => 'Grace']);
        $computer = Computer::create([
            'name' => 'PC-GRACE',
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

        // Unassign Employee via Computer Specs
        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$computer->id}", [
            'employee_id' => null,
        ]);

        $response->assertStatus(200);

        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => null,
        ]);

        // Workstation keeps the PC but employee is cleared
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => null,
        ]);
    }
}
