<?php

namespace Tests\Feature;

use App\Models\Computer;
use App\Models\Employee;
use App\Models\FloorPlanElement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ComputerControllerTest extends TestCase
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

    // -------------------------------------------------------------------------
    // store() tests
    // -------------------------------------------------------------------------

    /**
     * When creating a new computer with an employee_id, the controller must NOT
     * auto-mount the computer onto an existing employee-only workstation.
     * Floor Plan placement is always an explicit user action.
     */
    public function test_creating_computer_with_employee_does_not_auto_mount_computer_on_existing_desk(): void
    {
        $employee = Employee::create(['name' => 'Alice']);

        // Workstation has the employee but no computer yet
        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => null,
            'employee_id' => $employee->id,
        ]);

        // Create a new computer and assign Alice through Computer Specs
        $response = $this->actingAs($this->adminUser)->postJson('/api/computers', [
            'mac_address' => 'AA:BB:CC:DD:EE:FF',
            'name' => 'PC-ALICE',
            'employee_id' => $employee->id,
        ]);

        $response->assertStatus(201);

        // The desk must NOT have been auto-updated with the new computer
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => null,
            'employee_id' => $employee->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // update() — assign tests
    // -------------------------------------------------------------------------

    /**
     * When assigning Employee X to PC-A via Computer Specs, the PC's desk must always
     * receive Employee X — Computer Specs is authoritative over floor plan seating.
     */
    public function test_assigning_employee_in_specs_always_seats_them_on_desk_even_if_occupied(): void
    {
        $empA = Employee::create(['name' => 'Bob']);
        $empB = Employee::create(['name' => 'Carol']);

        $computer = Computer::create([
            'name' => 'PC-BOB',
            'mac_address' => '11:22:33:44:55:66',
            'employee_id' => null,
        ]);

        // Desk has PC-BOB but Employee B is currently seated
        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
            'employee_id' => $empB->id,
        ]);

        // Assign Employee A to PC-BOB through Computer Specs
        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$computer->id}", [
            'employee_id' => $empA->id,
        ]);

        $response->assertStatus(200);

        // Computer Specs: Employee A assigned
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => $empA->id,
        ]);

        // Desk: Employee A seated — Computer Specs is authoritative and displaces Employee B
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => $empA->id,
        ]);
    }

    /**
     * When assigning Employee X to PC-A via Computer Specs, if the PC's desk
     * is EMPTY (no employee seated), the employee should be seated automatically.
     */
    public function test_assigning_employee_in_specs_seats_them_on_empty_desk(): void
    {
        $employee = Employee::create(['name' => 'Dave']);

        $computer = Computer::create([
            'name' => 'PC-DAVE',
            'mac_address' => '22:33:44:55:66:77',
            'employee_id' => null,
        ]);

        // Desk has PC but no employee
        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
            'employee_id' => null,
        ]);

        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$computer->id}", [
            'employee_id' => $employee->id,
        ]);

        $response->assertStatus(200);

        // Employee should now be seated on the empty desk
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => $employee->id,
        ]);
    }

    /**
     * When assigning Employee X to PC-A, if Employee X was previously seated
     * at a DIFFERENT desk, they should be removed from that desk.
     */
    public function test_assigning_employee_in_specs_removes_them_from_previous_desk(): void
    {
        $employee = Employee::create(['name' => 'Eve']);

        $pcA = Computer::create([
            'name' => 'PC-A',
            'mac_address' => '33:44:55:66:77:88',
            'employee_id' => null,
        ]);

        $pcB = Computer::create([
            'name' => 'PC-B',
            'mac_address' => '44:55:66:77:88:99',
            'employee_id' => null,
        ]);

        // Employee is currently seated at Desk 1 (which has PC-B)
        $desk1 = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $pcB->id,
            'employee_id' => $employee->id,
        ]);

        // Desk 2 has PC-A but no employee
        $desk2 = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 300,
            'y' => 200,
            'computer_id' => $pcA->id,
            'employee_id' => null,
        ]);

        // Assign Employee to PC-A through Computer Specs
        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$pcA->id}", [
            'employee_id' => $employee->id,
        ]);

        $response->assertStatus(200);

        // Employee removed from old desk
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk1->id,
            'computer_id' => $pcB->id,
            'employee_id' => null,
        ]);

        // Employee seated on new desk (it was empty)
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk2->id,
            'computer_id' => $pcA->id,
            'employee_id' => $employee->id,
        ]);
    }

    // -------------------------------------------------------------------------
    // update() — unassign tests
    // -------------------------------------------------------------------------

    /**
     * When unassigning Employee X from PC-A via Computer Specs, if a DIFFERENT
     * employee is manually seated on PC-A's desk, that employee must NOT be cleared.
     */
    public function test_unassigning_employee_in_specs_does_not_clear_a_different_employee_from_desk(): void
    {
        $empA = Employee::create(['name' => 'Frank']);
        $empB = Employee::create(['name' => 'Grace']);

        $computer = Computer::create([
            'name' => 'PC-FRANK',
            'mac_address' => '55:66:77:88:99:AA',
            'employee_id' => $empA->id,
        ]);

        // Desk has PC-FRANK but Employee B is manually seated (not Employee A)
        $desk = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => $computer->id,
            'employee_id' => $empB->id,
        ]);

        // Unassign Employee A from PC-FRANK through Computer Specs
        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$computer->id}", [
            'employee_id' => null,
        ]);

        $response->assertStatus(200);

        // Computer Specs: employee_id cleared
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => null,
        ]);

        // Desk: Employee B must NOT have been cleared
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => $empB->id,
        ]);
    }

    /**
     * When unassigning Employee X from PC-A via Computer Specs, if Employee X
     * IS seated on PC-A's desk, they should be removed from that desk.
     */
    public function test_unassigning_employee_in_specs_clears_them_from_their_own_desk(): void
    {
        $employee = Employee::create(['name' => 'Hank']);

        $computer = Computer::create([
            'name' => 'PC-HANK',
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

        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$computer->id}", [
            'employee_id' => null,
        ]);

        $response->assertStatus(200);

        // Computer Specs: cleared
        $this->assertDatabaseHas('computers', [
            'id' => $computer->id,
            'employee_id' => null,
        ]);

        // Desk: employee should be cleared (it was the same employee)
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk->id,
            'computer_id' => $computer->id,
            'employee_id' => null,
        ]);
    }

    /**
     * When assigning Employee X to PC-A via Computer Specs, if Employee X was previously
     * seated at a workstation WITHOUT a computer, they must be removed from that workstation
     * so they are not duplicated across multiple workstations.
     */
    public function test_assigning_employee_in_specs_removes_them_from_previous_computerless_desk(): void
    {
        $employee = Employee::create(['name' => 'Ian']);

        $pcA = Computer::create([
            'name' => 'PC-IAN',
            'mac_address' => '77:88:99:00:11:22',
            'employee_id' => null,
        ]);

        // Desk 1: Employee Ian is seated with NO computer
        $desk1 = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 100,
            'y' => 200,
            'computer_id' => null,
            'employee_id' => $employee->id,
        ]);

        // Desk 2: Has PC-IAN and no employee
        $desk2 = FloorPlanElement::create([
            'zone' => 'Main Office',
            'type' => 'table',
            'x' => 300,
            'y' => 200,
            'computer_id' => $pcA->id,
            'employee_id' => null,
        ]);

        // Assign Employee Ian to PC-IAN through Computer Specs
        $response = $this->actingAs($this->adminUser)->putJson("/api/computers/{$pcA->id}", [
            'employee_id' => $employee->id,
        ]);

        $response->assertStatus(200);

        // Desk 1 must no longer have employee Ian (no duplicate!)
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk1->id,
            'computer_id' => null,
            'employee_id' => null,
        ]);

        // Desk 2 has PC-IAN and employee Ian
        $this->assertDatabaseHas('floor_plan_elements', [
            'id' => $desk2->id,
            'computer_id' => $pcA->id,
            'employee_id' => $employee->id,
        ]);

        // Only 1 workstation in total has employee Ian
        $this->assertEquals(
            1,
            FloorPlanElement::where('employee_id', $employee->id)->count()
        );
    }
}
