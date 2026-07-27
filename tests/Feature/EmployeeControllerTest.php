<?php

use App\Models\Department;
use App\Models\Employee;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('can list employees', function () {
    Employee::factory()->create(['name' => 'Juan Dela Cruz']);

    $this->get('/api/employees')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonFragment(['name' => 'Juan Dela Cruz']);
});

test('can create an employee with department', function () {
    $department = Department::factory()->create();

    $payload = [
        'name' => 'Juan Dela Cruz',
        'department_id' => $department->id,
    ];

    $this->post('/api/employees', $payload)
        ->assertCreated()
        ->assertJsonFragment(['name' => 'Juan Dela Cruz']);

    $this->assertDatabaseHas('employees', $payload);
});

test('can create an employee without department', function () {
    $this->post('/api/employees', [
        'name' => 'Juan Dela Cruz',
    ])
        ->assertCreated()
        ->assertJsonFragment(['name' => 'Juan Dela Cruz']);

    $this->assertDatabaseHas('employees', [
        'name' => 'Juan Dela Cruz',
        'department_id' => null,
    ]);
});

test('requires a name to create an employee', function () {
    $this->post('/api/employees', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name']);
});

test('department must exist to assign an employee to it', function () {
    $this->post('/api/employees', [
        'name' => 'Juan Dela Cruz',
        'department_id' => 999999,
    ])->assertUnprocessable()->assertJsonValidationErrors(['department_id']);
});

test('can update an employee name', function () {
    $employee = Employee::factory()->create(['name' => 'Juan Dela Cruz']);

    $this->put("/api/employees/{$employee->id}", [
        'name' => 'Juan D. Cruz',
    ])
        ->assertOk()
        ->assertJsonFragment(['name' => 'Juan D. Cruz']);

    $this->assertDatabaseHas('employees', [
        'id' => $employee->id,
        'name' => 'Juan D. Cruz',
    ]);
});

test('can reassign an employee to a different department', function () {
    $oldDept = Department::factory()->create();
    $newDept = Department::factory()->create();
    $employee = Employee::factory()->create(['department_id' => $oldDept->id]);

    $this->put("/api/employees/{$employee->id}", [
        'name' => $employee->name,
        'department_id' => $newDept->id,
    ])->assertOk();

    $this->assertDatabaseHas('employees', [
        'id' => $employee->id,
        'department_id' => $newDept->id,
    ]);
});

test('can delete an employee', function () {
    $employee = Employee::factory()->create();

    $this->delete("/api/employees/{$employee->id}")
        ->assertOk()
        ->assertJson(['success' => true]);

    $this->assertDatabaseMissing('employees', ['id' => $employee->id]);
});

test('department employee count reflects assigned employees', function () {
    $department = Department::factory()->create();
    Employee::factory()->count(3)->create(['department_id' => $department->id]);
    Employee::factory()->create(['department_id' => null]);

    $this->get('/api/departments')
        ->assertOk()
        ->assertJsonFragment(['id' => $department->id, 'employees_count' => 3]);
});
