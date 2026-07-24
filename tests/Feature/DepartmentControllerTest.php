<?php

use App\Models\Department;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('can list departments', function () {
    Department::factory()->create(['name' => 'Engineering']);

    $this->get('/api/departments')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonFragment(['name' => 'Engineering']);
});

test('can create a department', function () {
    $this->post('/api/departments', ['name' => 'Marketing'])
        ->assertCreated()
        ->assertJsonFragment(['name' => 'Marketing']);

    $this->assertDatabaseHas('departments', ['name' => 'Marketing']);
});

test('requires a name to create a department', function () {
    $this->post('/api/departments', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name']);
});

test('requires a unique name to create a department', function () {
    Department::factory()->create(['name' => 'Finance']);

    $this->post('/api/departments', ['name' => 'Finance'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name']);
});

test('can update a department', function () {
    $department = Department::factory()->create(['name' => 'Finance']);

    $this->put("/api/departments/{$department->id}", ['name' => 'Finance & Accounting'])
        ->assertOk()
        ->assertJsonFragment(['name' => 'Finance & Accounting']);

    $this->assertDatabaseHas('departments', [
        'id' => $department->id,
        'name' => 'Finance & Accounting',
    ]);
});

test('updating a department to a name already in use fails', function () {
    Department::factory()->create(['name' => 'Finance']);
    $department = Department::factory()->create(['name' => 'Marketing']);

    $this->put("/api/departments/{$department->id}", ['name' => 'Finance'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name']);
});

test('updating a department to its own current name is allowed', function () {
    $department = Department::factory()->create(['name' => 'Finance']);

    $this->put("/api/departments/{$department->id}", ['name' => 'Finance'])
        ->assertOk()
        ->assertJsonFragment(['name' => 'Finance']);
});

test('can delete a department', function () {
    $department = Department::factory()->create();

    $this->delete("/api/departments/{$department->id}")
        ->assertOk()
        ->assertJson(['success' => true]);

    $this->assertDatabaseMissing('departments', ['id' => $department->id]);
});

test('deleting a non-existent department returns not found', function () {
    $this->delete('/api/departments/99999')
        ->assertNotFound();
});
