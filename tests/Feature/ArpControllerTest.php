<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

test('the arp endpoint returns output from the host scanner and populates database placeholders', function () {
    Http::fake([
        'host.docker.internal:8787/arp' => Http::response([
            'raw_output' => 'gateway (192.168.1.1) at aa-bb-cc-dd-ee-ff',
            'entries' => [['ip_address' => '192.168.1.1', 'mac_address' => 'aa-bb-cc-dd-ee-ff', 'type' => 'dynamic']],
            'scanned_at' => '2026-07-21T00:00:00Z',
        ]),
    ]);

    $this->getJson('/api/arp')
        ->assertOk()
        ->assertJsonPath('output', 'gateway (192.168.1.1) at aa-bb-cc-dd-ee-ff')
        ->assertJsonPath('entries.0.ip_address', '192.168.1.1')
        ->assertJsonPath('ran_at', '2026-07-21T00:00:00Z');

    Http::assertSent(fn ($request) => $request->url() === 'http://host.docker.internal:8787/arp');

    $this->assertDatabaseHas('computer_specs', [
        'ip_address' => '192.168.1.1',
        'mac_address' => 'aa:bb:cc:dd:ee:ff',
        'computer_name' => 'PC-WORKSTATION-01',
        'cpu_name' => 'Awaiting Agent Scan',
    ]);
});

test('the arp endpoint reports unavailable host scanners', function () {
    Http::fake([
        'host.docker.internal:8787/arp' => Http::response([], 503),
    ]);

    $this->getJson('/api/arp')
        ->assertStatus(503)
        ->assertJsonPath('message', 'The Windows host scanner could not retrieve the ARP table.');
});
