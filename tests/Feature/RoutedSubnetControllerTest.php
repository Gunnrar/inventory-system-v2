<?php

use App\Models\RoutedSubnet;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function actingAsAdminForRoutedSubnets()
{
    $admin = User::factory()->create(['role' => 'IT Administrator']);

    return test()->withSession(['user_id' => $admin->id]);
}

test('can list routed subnets', function () {
    RoutedSubnet::factory()->create(['subnet' => '192.168.10', 'max_host' => 10]);
    RoutedSubnet::factory()->create(['subnet' => '192.168.20', 'max_host' => 55]);

    actingAsAdminForRoutedSubnets()->get('/api/routed-subnets')
        ->assertOk()
        ->assertJsonCount(2)
        ->assertJsonFragment(['subnet' => '192.168.10', 'max_host' => 10])
        ->assertJsonFragment(['subnet' => '192.168.20', 'max_host' => 55]);
});

test('can create a routed subnet', function () {
    actingAsAdminForRoutedSubnets()->post('/api/routed-subnets', [
        'subnet' => '192.168.30',
        'max_host' => 55,
    ])->assertCreated()
        ->assertJsonFragment(['subnet' => '192.168.30', 'max_host' => 55]);

    $this->assertDatabaseHas('routed_subnets', ['subnet' => '192.168.30', 'max_host' => 55]);
});

test('trims whitespace from the subnet before storing', function () {
    actingAsAdminForRoutedSubnets()->post('/api/routed-subnets', [
        'subnet' => '  192.168.40  ',
        'max_host' => 10,
    ])->assertCreated()
        ->assertJsonFragment(['subnet' => '192.168.40']);
});

test('rejects an invalid subnet', function (string $subnet) {
    actingAsAdminForRoutedSubnets()->post('/api/routed-subnets', [
        'subnet' => $subnet,
        'max_host' => 10,
    ])->assertUnprocessable()->assertJsonValidationErrors(['subnet']);
})->with([
    'two octets' => ['192.168'],
    'full host address' => ['192.168.10.1'],
    'cidr notation' => ['192.168.10.0/24'],
    'octet out of range' => ['999.168.10'],
    'non numeric' => ['abc.def.ghi'],
]);

test('rejects an invalid max host', function ($maxHost) {
    actingAsAdminForRoutedSubnets()->post('/api/routed-subnets', [
        'subnet' => '192.168.50',
        'max_host' => $maxHost,
    ])->assertUnprocessable()->assertJsonValidationErrors(['max_host']);
})->with([
    'negative' => [-1],
    'above 255' => [256],
    'text' => ['abc'],
    'decimal' => ['10.5'],
]);

test('rejects a duplicate subnet', function () {
    RoutedSubnet::factory()->create(['subnet' => '192.168.10', 'max_host' => 10]);

    actingAsAdminForRoutedSubnets()->post('/api/routed-subnets', [
        'subnet' => '192.168.10',
        'max_host' => 55,
    ])->assertUnprocessable()->assertJsonValidationErrors(['subnet']);
});

test('can update a routed subnet', function () {
    $subnet = RoutedSubnet::factory()->create(['subnet' => '192.168.10', 'max_host' => 10]);

    actingAsAdminForRoutedSubnets()->put("/api/routed-subnets/{$subnet->id}", [
        'subnet' => '192.168.10',
        'max_host' => 255,
    ])->assertOk()
        ->assertJsonFragment(['id' => $subnet->id, 'subnet' => '192.168.10', 'max_host' => 255]);

    $this->assertDatabaseHas('routed_subnets', ['id' => $subnet->id, 'max_host' => 255]);
});

test('updating a subnet to one already in use fails', function () {
    RoutedSubnet::factory()->create(['subnet' => '192.168.10', 'max_host' => 10]);
    $other = RoutedSubnet::factory()->create(['subnet' => '192.168.20', 'max_host' => 55]);

    actingAsAdminForRoutedSubnets()->put("/api/routed-subnets/{$other->id}", [
        'subnet' => '192.168.10',
        'max_host' => 55,
    ])->assertUnprocessable()->assertJsonValidationErrors(['subnet']);
});

test('can delete a routed subnet', function () {
    $subnet = RoutedSubnet::factory()->create();

    actingAsAdminForRoutedSubnets()->delete("/api/routed-subnets/{$subnet->id}")
        ->assertOk()
        ->assertJson(['success' => true]);

    $this->assertDatabaseMissing('routed_subnets', ['id' => $subnet->id]);
});

test('read-only support staff can view but not write routed subnets', function () {
    $support = User::factory()->create([
        'role' => 'IT Support Staff',
        'permissions' => [
            'specs' => ['view' => true, 'create' => false, 'edit' => false, 'delete' => false],
        ],
    ]);
    $session = ['user_id' => $support->id];

    $this->withSession($session)->get('/api/routed-subnets')->assertOk();

    $this->withSession($session)
        ->post('/api/routed-subnets', ['subnet' => '192.168.60', 'max_host' => 10])
        ->assertForbidden();

    $subnet = RoutedSubnet::factory()->create();

    $this->withSession($session)
        ->put("/api/routed-subnets/{$subnet->id}", ['subnet' => $subnet->subnet, 'max_host' => 20])
        ->assertForbidden();

    $this->withSession($session)
        ->delete("/api/routed-subnets/{$subnet->id}")
        ->assertForbidden();
});
