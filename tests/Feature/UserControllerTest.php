<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('can list users', function () {
    User::factory()->create(['username' => 'jane.doe']);

    $this->get('/api/users')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonFragment(['username' => 'jane.doe']);
});

test('can create a user', function () {
    $payload = [
        'username' => 'jane.doe',
        'name' => 'Jane Doe',
        'email' => 'jane.doe@example.com',
        'role' => 'IT Administrator',
        'status' => 'Active',
    ];

    $this->post('/api/users', $payload)
        ->assertCreated()
        ->assertJsonFragment(['username' => 'jane.doe']);

    $this->assertDatabaseHas('users', $payload);
});

test('can update a user', function () {
    $user = User::factory()->create(['username' => 'jane.doe']);

    $this->put("/api/users/{$user->id}", [
        'username' => 'jane.admin',
        'name' => 'Jane Doe',
        'email' => 'jane.doe@example.com',
        'role' => 'IT Administrator',
        'status' => 'Inactive',
    ])->assertOk()->assertJsonFragment(['username' => 'jane.admin']);

    $this->assertDatabaseHas('users', [
        'id' => $user->id,
        'username' => 'jane.admin',
        'status' => 'Inactive',
    ]);
});

test('can delete a user', function () {
    $user = User::factory()->create();

    $this->delete("/api/users/{$user->id}")
        ->assertOk()
        ->assertJson(['success' => true]);

    $this->assertDatabaseMissing('users', ['id' => $user->id]);
});

test('requires unique usernames and emails', function () {
    User::factory()->create([
        'username' => 'jane.doe',
        'email' => 'jane.doe@example.com',
    ]);

    $this->post('/api/users', [
        'username' => 'jane.doe',
        'name' => 'Another Jane',
        'email' => 'jane.doe@example.com',
        'role' => 'IT Support Staff',
        'status' => 'Active',
    ])->assertUnprocessable()->assertJsonValidationErrors(['username', 'email']);
});
