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
        'password' => 'secret123',
    ];

    $this->post('/api/users', $payload)
        ->assertCreated()
        ->assertJsonFragment(['username' => 'jane.doe']);

    $this->assertDatabaseHas('users', [
        'username' => 'jane.doe',
    ]);

    // Password should be hashed, never stored or returned in plain text.
    $user = User::where('username', 'jane.doe')->first();
    expect(Hash::check('secret123', $user->password))->toBeTrue();
});

test('create response does not leak the password', function () {
    $this->post('/api/users', [
        'username' => 'jane.doe',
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
    ])->assertOk()->assertJsonFragment(['username' => 'jane.admin']);

    $this->assertDatabaseHas('users', [
        'id' => $user->id,
        'username' => 'jane.admin',
    ]);
});

test('can update a user password', function () {
    $user = User::factory()->create(['username' => 'jane.doe']);

    $this->put("/api/users/{$user->id}", [
        'username' => 'jane.doe',
        'password' => 'newpassword123',
    ])->assertOk();

    $user->refresh();
    expect(Hash::check('newpassword123', $user->password))->toBeTrue();
});

test('can delete a user', function () {
    $user = User::factory()->create();

    $this->delete("/api/users/{$user->id}")
        ->assertOk()
        ->assertJson(['success' => true]);

    $this->assertDatabaseMissing('users', ['id' => $user->id]);
});

test('requires unique usernames', function () {
    User::factory()->create(['username' => 'jane.doe']);

    $this->post('/api/users', [
        'username' => 'jane.doe',
        'password' => 'secret123',
    ])->assertUnprocessable()->assertJsonValidationErrors(['username']);
});

test('requires a password on create', function () {
    $this->post('/api/users', [
        'username' => 'jane.doe',
    ])->assertUnprocessable()->assertJsonValidationErrors(['password']);
});
