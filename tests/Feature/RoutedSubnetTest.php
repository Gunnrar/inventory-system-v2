<?php

use App\Models\RoutedSubnet;
use Database\Seeders\RoutedSubnetSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('can create a valid routed subnet', function () {
    $subnet = RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 10]);

    expect($subnet->subnet)->toBe('192.168.10');
    expect($subnet->max_host)->toBe(10);

    $this->assertDatabaseHas('routed_subnets', [
        'id' => $subnet->id,
        'subnet' => '192.168.10',
        'max_host' => 10,
    ]);
});

test('rejects a duplicate subnet at the database level', function () {
    RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 10]);

    expect(fn () => RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 55]))
        ->toThrow(QueryException::class);
});

test('max_host accepts the full 0 through 255 range', function () {
    $low = RoutedSubnet::create(['subnet' => '192.168.1', 'max_host' => 0]);
    $high = RoutedSubnet::create(['subnet' => '192.168.2', 'max_host' => 255]);

    expect($low->fresh()->max_host)->toBe(0);
    expect($high->fresh()->max_host)->toBe(255);
});

test('seeder creates the default configuration idempotently', function () {
    $this->seed(RoutedSubnetSeeder::class);
    $this->seed(RoutedSubnetSeeder::class);

    // Fresh install -> the three default subnets, each scanned across the full
    // 0-255 host range. firstOrCreate() makes re-seeding a no-op.
    $this->assertDatabaseCount('routed_subnets', 3);
    $this->assertDatabaseHas('routed_subnets', ['subnet' => '192.168.10', 'max_host' => 255]);
    $this->assertDatabaseHas('routed_subnets', ['subnet' => '192.168.20', 'max_host' => 255]);
    $this->assertDatabaseHas('routed_subnets', ['subnet' => '192.168.150', 'max_host' => 255]);
});
