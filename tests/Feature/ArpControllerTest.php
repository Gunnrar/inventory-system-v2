<?php

use App\Models\ComputerSpec;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

function fakeArpResponse(array $entries, string $rawOutput = ''): void
{
    Http::fake([
        'host.docker.internal:8787/arp' => Http::response([
            'raw_output' => $rawOutput ?: implode("\n", array_map(
                fn ($e) => "{$e['ip_address']} {$e['mac_address']} dynamic",
                $entries,
            )),
            'entries' => $entries,
            'scanned_at' => '2026-07-24T00:00:00Z',
        ]),
    ]);
}

test('arp endpoint returns correct JSON shape from host scanner', function () {
    fakeArpResponse([
        [
            'ip_address' => '192.168.1.1',
            'mac_address' => 'aa-bb-cc-dd-ee-ff',
            'type' => 'dynamic',
        ],
    ], 'gateway (192.168.1.1) at aa-bb-cc-dd-ee-ff');

    $this->getJson('/api/arp')
        ->assertOk()
        ->assertJsonPath('output', 'gateway (192.168.1.1) at aa-bb-cc-dd-ee-ff')
        ->assertJsonPath('entries.0.ip_address', '192.168.1.1')
        ->assertJsonPath('ran_at', '2026-07-24T00:00:00Z');
});

test('arp scan creates placeholder computer spec for a new device', function () {
    fakeArpResponse([
        [
            'ip_address' => '192.168.1.10',
            'mac_address' => 'aa-bb-cc-dd-ee-10',
            'type' => 'dynamic',
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    $this->assertDatabaseHas('computer_specs', [
        'ip_address' => '192.168.1.10',
        'mac_address' => 'aa:bb:cc:dd:ee:10',
        'computer_name' => 'PC-WORKSTATION-10',
        'cpu_name' => 'Awaiting Agent Scan',
        'os_name' => 'Network Device',
    ]);
});

test('arp scan normalises mac address dashes to colons and lowercases it', function () {
    fakeArpResponse([
        [
            'ip_address' => '10.0.0.1',
            'mac_address' => 'AA-BB-CC-DD-EE-FF',
            'type' => 'dynamic',
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    $this->assertDatabaseHas('computer_specs', [
        'mac_address' => 'aa:bb:cc:dd:ee:ff',
    ]);
});

test('arp scan creates one record per unique device', function () {
    fakeArpResponse([
        [
            'ip_address' => '10.0.0.1',
            'mac_address' => 'aa-aa-aa-aa-aa-01',
            'type' => 'dynamic',
        ],
        [
            'ip_address' => '10.0.0.2',
            'mac_address' => 'aa-aa-aa-aa-aa-02',
            'type' => 'dynamic',
        ],
        [
            'ip_address' => '10.0.0.3',
            'mac_address' => 'aa-aa-aa-aa-aa-03',
            'type' => 'dynamic',
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(3);
});

test('arp scan skips entries with empty ip address', function () {
    fakeArpResponse([
        [
            'ip_address' => '',
            'mac_address' => 'aa-bb-cc-dd-ee-ff',
            'type' => 'dynamic',
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(0);
});

test('arp scan skips entries with empty mac address', function () {
    fakeArpResponse([
        [
            'ip_address' => '10.0.0.1',
            'mac_address' => '',
            'type' => 'dynamic',
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(0);
});

test('arp scan skips the all-zeros mac address', function () {
    fakeArpResponse([
        [
            'ip_address' => '10.0.0.1',
            'mac_address' => '00-00-00-00-00-00',
            'type' => 'dynamic',
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(0);
});

test('arp endpoint returns 503 when host scanner is unavailable', function () {
    Http::fake([
        'host.docker.internal:8787/arp' => Http::response([], 503),
    ]);

    $this->getJson('/api/arp')
        ->assertStatus(503)
        ->assertJsonPath('message', 'The Windows host scanner could not retrieve the ARP table.');

    expect(ComputerSpec::count())->toBe(0);
});
