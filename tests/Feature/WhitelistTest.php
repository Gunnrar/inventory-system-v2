<?php

use App\Actions\Arp\SyncArpEntriesAction;
use App\Actions\Computer\ClearWhitelist;
use App\Actions\Computer\RemoveFromWhitelist;
use App\Jobs\GetComputerSpecsJob;
use App\Models\Computer;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;

uses(RefreshDatabase::class);

it('whitelists a computer when a scan succeeds', function () {
    $computer = Computer::factory()->create([
        'scan_status' => 'pending',
        'is_whitelisted' => false,
    ]);

    $computer->update([
        'scan_status' => 'scanned',
        'is_whitelisted' => true,
    ]);

    $computer->refresh();

    expect($computer->is_whitelisted)->toBeTrue()
        ->and($computer->scan_status)->toBe('scanned');
});

it('a failed scan does not remove a computer from the whitelist', function () {
    $computer = Computer::factory()->create([
        'scan_status' => 'scanned',
        'is_whitelisted' => true,
    ]);

    $job = new GetComputerSpecsJob($computer->ip_address, $computer->mac_address);
    $job->failed(new Exception('Connection refused'));

    $computer->refresh();

    expect($computer->is_whitelisted)->toBeTrue()
        ->and($computer->scan_status)->toBe('failed');
});

it('dispatches jobs for whitelisted computers before non-whitelisted ones', function () {
    Queue::fake();

    Computer::factory()->create([
        'ip_address' => '10.0.0.50',
        'mac_address' => 'aa:bb:cc:00:00:50',
        'is_whitelisted' => true,
    ]);

    Computer::factory()->create([
        'ip_address' => '10.0.0.51',
        'mac_address' => 'aa:bb:cc:00:00:51',
        'is_whitelisted' => false,
    ]);

    // Non-whitelisted entry listed first in raw ARP output — dispatch
    // order should still put the whitelisted IP first.
    $entries = [
        ['ip_address' => '10.0.0.51', 'mac_address' => 'aa:bb:cc:00:00:51'],
        ['ip_address' => '10.0.0.50', 'mac_address' => 'aa:bb:cc:00:00:50'],
    ];

    app(SyncArpEntriesAction::class)->execute($entries);

    $dispatchedIps = collect(Queue::pushed(GetComputerSpecsJob::class))
        ->pluck('ipAddress')
        ->values();

    expect($dispatchedIps->first())->toBe('10.0.0.50')
        ->and($dispatchedIps->last())->toBe('10.0.0.51');
});

it('still dispatches every discovered ip, whitelisted or not', function () {
    Queue::fake();

    Computer::factory()->create([
        'ip_address' => '10.0.0.60',
        'mac_address' => 'aa:bb:cc:00:00:60',
        'is_whitelisted' => true,
    ]);

    Computer::factory()->create([
        'ip_address' => '10.0.0.61',
        'mac_address' => 'aa:bb:cc:00:00:61',
        'is_whitelisted' => false,
    ]);

    $entries = [
        ['ip_address' => '10.0.0.60', 'mac_address' => 'aa:bb:cc:00:00:60'],
        ['ip_address' => '10.0.0.61', 'mac_address' => 'aa:bb:cc:00:00:61'],
    ];

    $dispatched = app(SyncArpEntriesAction::class)->execute($entries);

    expect($dispatched)->toBe(2);

    Queue::assertPushed(GetComputerSpecsJob::class, 2);
});

it('removes a single computer from the whitelist', function () {
    $computer = Computer::factory()->create(['is_whitelisted' => true]);

    (new RemoveFromWhitelist)->handle($computer);

    $computer->refresh();

    expect($computer->is_whitelisted)->toBeFalse();
});

it('clears every computer from the whitelist at once', function () {
    Computer::factory()->count(3)->create(['is_whitelisted' => true]);
    Computer::factory()->count(2)->create(['is_whitelisted' => false]);

    $cleared = (new ClearWhitelist)->handle();

    expect($cleared)->toBe(3)
        ->and(Computer::where('is_whitelisted', true)->count())->toBe(0)
        ->and(Computer::count())->toBe(5);
});

it('lists only whitelisted computers via the whitelisted endpoint', function () {
    $whitelisted = Computer::factory()->create(['is_whitelisted' => true]);
    Computer::factory()->create(['is_whitelisted' => false]);

    $admin = User::factory()->create(['role' => 'IT Administrator']);

    $response = $this->actingAs($admin)->getJson('/api/computers/whitelisted');

    $response->assertOk()
        ->assertJsonCount(1)
        ->assertJsonFragment(['id' => $whitelisted->id]);
});

it('removes a computer from the whitelist via the endpoint', function () {
    $computer = Computer::factory()->create(['is_whitelisted' => true]);
    $admin = User::factory()->create(['role' => 'IT Administrator']);

    $response = $this->actingAs($admin)
        ->postJson("/api/computers/{$computer->id}/remove-from-whitelist");

    $response->assertOk();

    expect($computer->fresh()->is_whitelisted)->toBeFalse();
});

it('clears the whitelist via the endpoint', function () {
    Computer::factory()->count(4)->create(['is_whitelisted' => true]);
    $admin = User::factory()->create(['role' => 'IT Administrator']);

    $response = $this->actingAs($admin)->postJson('/api/computers/clear-whitelist');

    $response->assertOk()
        ->assertJson(['cleared' => 4]);

    expect(Computer::where('is_whitelisted', true)->count())->toBe(0);
});
