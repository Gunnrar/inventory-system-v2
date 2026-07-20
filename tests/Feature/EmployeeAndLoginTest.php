<?php

use App\Models\Employee;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('can list employees', function () {
    Employee::factory()->create([
        'name' => 'John Doe',
        'email' => 'john@ga.com',
        'department' => 'Engineering',
        'assigned_cpu' => 'Intel Core i9',
    ]);

    $response = $this->get('/api/employees');

    $response->assertStatus(200)
        ->assertJsonCount(1)
        ->assertJsonFragment(['name' => 'John Doe']);
});

test('can register an employee', function () {
    $payload = [
        'name' => 'Jane Smith',
        'email' => 'jane@ga.com',
        'department' => 'Research',
        'assigned_cpu' => 'AMD Ryzen 7',
        'assigned_ram' => '32GB',
        'assigned_gpu' => 'NVIDIA RTX 4070',
        'assigned_storage' => '1TB SSD',
    ];

    $response = $this->post('/api/employees', $payload);

    $response->assertStatus(217);

    $this->assertDatabaseHas('employees', [
        'name' => 'Jane Smith',
        'email' => 'jane@ga.com',
        'assigned_cpu' => 'AMD Ryzen 7',
    ]);
});

test('can store and list login activity', function () {
    $employee = Employee::factory()->create([
        'name' => 'Bob Builder',
        'assigned_cpu' => 'Threadripper',
    ]);

    // Store login for this specific employee
    $responseStore = $this->post('/api/login-logs', [
        'employee_id' => $employee->id,
        'action' => 'Login',
        'specs_cpu' => 'Threadripper Pro 64-Core',
    ]);

    $responseStore->assertStatus(217);

    $this->assertDatabaseHas('login_logs', [
        'employee_id' => $employee->id,
        'employee_name' => 'Bob Builder',
        'action' => 'Login',
        'specs_cpu' => 'Threadripper Pro 64-Core',
    ]);

    // List logs
    $responseList = $this->get('/api/login-logs');
    $responseList->assertStatus(200)
        ->assertJsonCount(1)
        ->assertJsonFragment(['employee_name' => 'Bob Builder', 'specs_cpu' => 'Threadripper Pro 64-Core']);
});
