<?php

use App\Models\Computer;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('read-only support staff receives 403 forbidden on write endpoints', function () {
    $readOnlySupport = User::factory()->create([
        'role' => 'IT Support Staff',
        'permissions' => [
            'computers' => ['view' => true, 'create' => false, 'edit' => false, 'delete' => false],
            'products' => ['view' => true, 'create' => false, 'edit' => false, 'delete' => false],
            'employees' => ['view' => true, 'create' => false, 'edit' => false, 'delete' => false],
            'departments' => ['view' => true, 'create' => false, 'edit' => false, 'delete' => false],
            'map' => ['view' => true, 'create' => false, 'edit' => false, 'delete' => false],
            'users' => ['view' => false, 'create' => false, 'edit' => false, 'delete' => false],
        ],
    ]);

    $session = ['user_id' => $readOnlySupport->id];

    $computer = Computer::factory()->create();

    // Read access succeeds
    $this->withSession($session)->get('/api/computers')->assertOk();
    $this->withSession($session)->get('/api/products')->assertOk();
    $this->withSession($session)->get('/api/floor-plan-elements')->assertOk();

    // Write attempts receive 403 Forbidden
    $this->withSession($session)->post('/api/products', ['name' => 'Test', 'type' => 'RAM'])->assertForbidden();
    $this->withSession($session)->post('/api/employees', ['name' => 'Test Employee'])->assertForbidden();
    $this->withSession($session)->post('/api/departments', ['name' => 'Test Dept'])->assertForbidden();
    $this->withSession($session)->post('/api/floor-plan-elements', ['type' => 'table', 'x' => 10, 'y' => 10])->assertForbidden();
    $this->withSession($session)->delete("/api/computers/{$computer->id}")->assertForbidden();
});

test('non-admin support staff cannot modify user permission matrix', function () {
    $support = User::factory()->create(['role' => 'IT Support Staff']);

    $this->withSession(['user_id' => $support->id])
        ->put("/api/users/{$support->id}", [
            'permissions' => ['specs' => ['view' => true, 'create' => true], 'map' => ['view' => true, 'create' => true]],
        ])
        ->assertForbidden();
});
