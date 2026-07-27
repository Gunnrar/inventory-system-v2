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

test('can create an employee with full hardware details', function () {
    $department = Department::factory()->create();

    $payload = [
        'name' => 'Juan Dela Cruz',
        'department_id' => $department->id,
        'mac_address' => '00:1A:2B:3C:4D:5E',
        'assigned_cpu' => 'Intel i7-12700',
        'assigned_ram' => '16GB DDR4',
        'assigned_gpu' => 'RTX 3060',
        'assigned_storage' => '512GB SSD',
    ];

    $this->post('/api/employees', $payload)
        ->assertCreated()
        ->assertJsonFragment(['name' => 'Juan Dela Cruz'])
        ->assertJsonFragment(['assigned_cpu' => 'Intel i7-12700']);

    $this->assertDatabaseHas('employees', $payload);
});

test('can create an employee without department, mac address, or hardware details', function () {
    $this->post('/api/employees', [
        'name' => 'Juan Dela Cruz',
    ])
        ->assertCreated()
        ->assertJsonFragment(['name' => 'Juan Dela Cruz']);

    $this->assertDatabaseHas('employees', [
        'name' => 'Juan Dela Cruz',
        'department_id' => null,
        'mac_address' => null,
        'assigned_cpu' => null,
        'assigned_ram' => null,
        'assigned_gpu' => null,
        'assigned_storage' => null,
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

test('mac address must be a valid format', function () {
    $this->post('/api/employees', [
        'name' => 'Juan Dela Cruz',
        'mac_address' => 'not-a-mac-address',
    ])->assertUnprocessable()->assertJsonValidationErrors(['mac_address']);
});

test('mac address must be unique across employees', function () {
    Employee::factory()->create(['mac_address' => '00:1A:2B:3C:4D:5E']);

    $this->post('/api/employees', [
        'name' => 'Another Employee',
        'mac_address' => '00:1A:2B:3C:4D:5E',
    ])->assertUnprocessable()->assertJsonValidationErrors(['mac_address']);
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

test('can update an employee hardware assignment', function () {
    $employee = Employee::factory()->create([
        'assigned_cpu' => 'Intel i5-10400',
        'assigned_ram' => '8GB DDR4',
    ]);

    $this->put("/api/employees/{$employee->id}", [
        'name' => $employee->name,
        'assigned_cpu' => 'Intel i7-12700',
        'assigned_ram' => '16GB DDR4',
        'assigned_gpu' => 'RTX 3060',
        'assigned_storage' => '1TB SSD',
    ])->assertOk();

    $this->assertDatabaseHas('employees', [
        'id' => $employee->id,
        'assigned_cpu' => 'Intel i7-12700',
        'assigned_ram' => '16GB DDR4',
        'assigned_gpu' => 'RTX 3060',
        'assigned_storage' => '1TB SSD',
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

test('updating an employee to a mac address already in use fails', function () {
    Employee::factory()->create(['mac_address' => '00:1A:2B:3C:4D:5E']);
    $employee = Employee::factory()->create(['mac_address' => '11:22:33:44:55:66']);

    $this->put("/api/employees/{$employee->id}", [
        'name' => $employee->name,
        'mac_address' => '00:1A:2B:3C:4D:5E',
    ])->assertUnprocessable()->assertJsonValidationErrors(['mac_address']);
});

test('updating an employee and keeping their own mac address is allowed', function () {
    $employee = Employee::factory()->create(['mac_address' => '00:1A:2B:3C:4D:5E']);

    $this->put("/api/employees/{$employee->id}", [
        'name' => $employee->name,
        'mac_address' => '00:1A:2B:3C:4D:5E',
    ])
        ->assertOk()
        ->assertJsonFragment(['mac_address' => '00:1A:2B:3C:4D:5E']);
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
