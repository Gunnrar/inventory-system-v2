<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EmployeeControllerTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsAdmin(): self
    {
        $user = User::factory()->create();

        return $this->actingAs($user);
    }

    public function test_can_list_employees(): void
    {
        $dept = Department::create(['name' => 'IT']);
        Employee::create(['name' => 'Alice', 'department_id' => $dept->id]);

        $response = $this->actingAsAdmin()->getJson('/api/employees');

        $response->assertOk()->assertJsonCount(1);
    }

    public function test_can_create_employee(): void
    {
        $dept = Department::create(['name' => 'HR']);

        $response = $this->actingAsAdmin()->postJson('/api/employees', [
            'name' => 'Bob Smith',
            'department_id' => $dept->id,
        ]);

        $response->assertCreated()->assertJsonPath('name', 'Bob Smith');
        $this->assertDatabaseHas('employees', ['name' => 'Bob Smith']);
    }

    public function test_can_update_employee(): void
    {
        $employee = Employee::create(['name' => 'Old Name']);

        $response = $this->actingAsAdmin()->putJson("/api/employees/{$employee->id}", [
            'name' => 'New Name',
        ]);

        $response->assertOk()->assertJsonPath('name', 'New Name');
    }

    public function test_can_delete_employee(): void
    {
        $employee = Employee::create(['name' => 'To Delete']);

        $this->actingAsAdmin()->deleteJson("/api/employees/{$employee->id}")
            ->assertOk()
            ->assertJson(['success' => true]);
        $this->assertDatabaseMissing('employees', ['id' => $employee->id]);
    }
}
