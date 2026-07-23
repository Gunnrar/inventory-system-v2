<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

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
        'password' => 'secret123',
    ];

    $this->post('/api/users', $payload)
        ->assertCreated()
        ->assertJsonFragment(['username' => 'jane.doe']);

    $this->assertDatabaseHas('users', [
        'username' => 'jane.doe',
        'name' => 'Jane Doe',
        'email' => 'jane.doe@example.com',
        'role' => 'IT Administrator',
        'status' => 'Active',
    ]);

    $user = User::where('username', 'jane.doe')->first();
    expect(Hash::check('secret123', $user->password))->toBeTrue();
});

test('create response does not leak the password', function () {
    $this->post('/api/users', [
        'username' => 'jane.doe',
        'name' => 'Jane Doe',
        'email' => 'jane.doe@example.com',
        'role' => 'IT Administrator',
        'status' => 'Active',
        'password' => 'secret123',
    ])
        ->assertCreated()
        ->assertJsonMissing(['password' => 'secret123'])
        ->assertJsonMissingPath('password');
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

test('can update a user password', function () {
    $user = User::factory()->create(['username' => 'jane.doe']);

    $this->put("/api/users/{$user->id}", [
        'username' => 'jane.doe',
        'name' => 'Jane Doe',
        'email' => 'jane.doe@example.com',
        'role' => 'IT Administrator',
        'status' => 'Active',
        'password' => 'newpassword123',
    ])->assertOk();

    $user->refresh();
    expect(Hash::check('newpassword123', $user->password))->toBeTrue();
});

test('can update a user without changing the password', function () {
    $user = User::factory()->create(['username' => 'jane.doe']);
    $originalHash = $user->password;

    $this->put("/api/users/{$user->id}", [
        'username' => 'jane.doe',
        'name' => 'Jane Doe',
        'email' => 'jane.doe@example.com',
        'role' => 'IT Administrator',
        'status' => 'Active',
        
    ])->assertOk();

    $user->refresh();
    expect($user->password)->toBe($originalHash);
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
        'password' => 'secret123',
    ])->assertUnprocessable()->assertJsonValidationErrors(['username', 'email']);
});

test('requires a password on create', function () {
    $this->post('/api/users', [
        'username' => 'jane.doe',
        'name' => 'Jane Doe',
        'email' => 'jane.doe@example.com',
        'role' => 'IT Support Staff',
        'status' => 'Active',
    ])->assertUnprocessable()->assertJsonValidationErrors(['password']);
});

test('requires a valid role', function () {
    $this->post('/api/users', [
        'username' => 'jane.doe',
        'name' => 'Jane Doe',
        'email' => 'jane.doe@example.com',
        'role' => 'Superuser', 
        'status' => 'Active',
        'password' => 'secret123',
    ])->assertUnprocessable()->assertJsonValidationErrors(['role']);
});

test('requires a valid status', function () {
    $this->post('/api/users', [
        'username' => 'jane.doe',
        'name' => 'Jane Doe',
        'email' => 'jane.doe@example.com',
        'role' => 'IT Support Staff',
        'status' => 'Pending', 
        'password' => 'secret123',
    ])->assertUnprocessable()->assertJsonValidationErrors(['status']);
});
