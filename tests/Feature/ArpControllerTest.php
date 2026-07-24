<?php

use App\Models\ComputerSpec;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

// ── helpers ──────────────────────────────────────────────────────────────────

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

// ── response shape ────────────────────────────────────────────────────────────

test('arp endpoint returns correct JSON shape from host scanner', function () {
    fakeArpResponse([
        ['ip_address' => '192.168.1.1', 'mac_address' => 'aa-bb-cc-dd-ee-ff', 'type' => 'dynamic'],
    ], 'gateway (192.168.1.1) at aa-bb-cc-dd-ee-ff');

    $this->getJson('/api/arp')
        ->assertOk()
        ->assertJsonPath('output', 'gateway (192.168.1.1) at aa-bb-cc-dd-ee-ff')
        ->assertJsonPath('entries.0.ip_address', '192.168.1.1')
        ->assertJsonPath('ran_at', '2026-07-24T00:00:00Z');
});

// ── placeholder creation ──────────────────────────────────────────────────────

test('arp scan creates placeholder computer spec for a new device', function () {
    fakeArpResponse([
        ['ip_address' => '192.168.1.10', 'mac_address' => 'aa-bb-cc-dd-ee-10', 'type' => 'dynamic'],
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
        ['ip_address' => '10.0.0.1', 'mac_address' => 'AA-BB-CC-DD-EE-FF', 'type' => 'dynamic'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    $this->assertDatabaseHas('computer_specs', [
        'mac_address' => 'aa:bb:cc:dd:ee:ff',
    ]);
});

test('arp scan creates one record per unique device', function () {
    fakeArpResponse([
        ['ip_address' => '10.0.0.1', 'mac_address' => 'aa-aa-aa-aa-aa-01', 'type' => 'dynamic'],
        ['ip_address' => '10.0.0.2', 'mac_address' => 'aa-aa-aa-aa-aa-02', 'type' => 'dynamic'],
        ['ip_address' => '10.0.0.3', 'mac_address' => 'aa-aa-aa-aa-aa-03', 'type' => 'dynamic'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(3);
});

// ── existing record update ────────────────────────────────────────────────────

test('arp scan updates mac address on an existing record matched by ip', function () {
    ComputerSpec::create([
        'computer_name' => 'PC-WORKSTATION-01',
        'username' => 'System User',
        'department' => 'IT',

        'ip_address' => '192.168.1.50',
        'mac_address' => 'old:mac:00:00:00:50',

        'os_name' => 'Windows',
        'cpu_name' => 'Real CPU from spec scan',
        'cpu_cores' => 4,
        'cpu_threads' => 8,
        'ram_capacity' => 16,
        'gpu_name' => 'NVIDIA',
        'storage_capacity' => 512,
        'raw_json' => [],
    ]);

    fakeArpResponse([
        ['ip_address' => '192.168.1.50', 'mac_address' => 'new-mac-00-00-00-50', 'type' => 'dynamic'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    $this->assertDatabaseHas('computer_specs', [
        'ip_address' => '192.168.1.50',
        'mac_address' => 'new:mac:00:00:00:50',
        'cpu_name' => 'Real CPU from spec scan', // not overwritten
    ]);
    expect(ComputerSpec::count())->toBe(1); // no duplicate created
});

test('arp scan updates ip address on an existing record matched by mac', function () {
    ComputerSpec::create([
        'computer_name' => 'PC-WORKSTATION-01',
        'username' => 'System User',
        'department' => 'IT',

        'ip_address' => '192.168.1.50',
        'mac_address' => 'old:mac:00:00:00:50',

        'os_name' => 'Windows',
        'cpu_name' => 'Real CPU from spec scan',
        'cpu_cores' => 4,
        'cpu_threads' => 8,
        'ram_capacity' => 16,
        'gpu_name' => 'NVIDIA',
        'storage_capacity' => 512,
        'raw_json' => [],
    ]);

    fakeArpResponse([
        ['ip_address' => '10.0.0.200', 'mac_address' => 'aa-bb-cc-dd-ee-99', 'type' => 'dynamic'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    $this->assertDatabaseHas('computer_specs', [
        'ip_address' => '10.0.0.200',
        'mac_address' => 'aa:bb:cc:dd:ee:99',
        'cpu_name' => 'Real CPU', // preserved
    ]);
    expect(ComputerSpec::count())->toBe(1);
});

test('arp scan does not duplicate when ip and mac already match exactly', function () {
    ComputerSpec::create([
        'computer_name' => 'PC-WORKSTATION-01',
        'username' => 'System User',
        'department' => 'IT',

        'ip_address' => '192.168.1.50',
        'mac_address' => 'old:mac:00:00:00:50',

        'os_name' => 'Windows',
        'cpu_name' => 'Real CPU from spec scan',
        'cpu_cores' => 4,
        'cpu_threads' => 8,
        'ram_capacity' => 16,
        'gpu_name' => 'NVIDIA',
        'storage_capacity' => 512,
        'raw_json' => [],
    ]);

    fakeArpResponse([
        ['ip_address' => '192.168.0.5', 'mac_address' => 'aa-bb-cc-00-00-05', 'type' => 'dynamic'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(1);
});

// ── multicast / broadcast filtering ───────────────────────────────────────────

test('arp scan skips broadcast addresses with ff:ff:ff:ff:ff:ff mac', function () {
    fakeArpResponse([
        ['ip_address' => '192.168.150.255', 'mac_address' => 'ff-ff-ff-ff-ff-ff', 'type' => 'static'],
        ['ip_address' => '255.255.255.255', 'mac_address' => 'ff-ff-ff-ff-ff-ff', 'type' => 'static'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(0);
});

test('arp scan skips multicast addresses with 01:00:5e mac prefix', function () {
    fakeArpResponse([
        ['ip_address' => '224.0.0.2',    'mac_address' => '01-00-5e-00-00-02', 'type' => 'static'],
        ['ip_address' => '224.0.0.22',   'mac_address' => '01-00-5e-00-00-16', 'type' => 'static'],
        ['ip_address' => '224.0.0.251',  'mac_address' => '01-00-5e-00-00-fb', 'type' => 'static'],
        ['ip_address' => '239.255.255.250', 'mac_address' => '01-00-5e-7f-ff-fa', 'type' => 'static'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(0);
});

test('arp scan keeps valid unicast entries alongside filtered multicast/broadcast', function () {
    fakeArpResponse([
        ['ip_address' => '192.168.150.1',   'mac_address' => 'dc-2c-6e-20-6c-dc', 'type' => 'dynamic'],
        ['ip_address' => '192.168.150.255', 'mac_address' => 'ff-ff-ff-ff-ff-ff', 'type' => 'static'],
        ['ip_address' => '224.0.0.22',      'mac_address' => '01-00-5e-00-00-16', 'type' => 'static'],
        ['ip_address' => '192.168.150.24',  'mac_address' => '10-7b-44-4f-f6-4f', 'type' => 'dynamic'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(2);
    $this->assertDatabaseHas('computer_specs', ['ip_address' => '192.168.150.1']);
    $this->assertDatabaseHas('computer_specs', ['ip_address' => '192.168.150.24']);
});

// ── invalid / filtered entries ────────────────────────────────────────────────

test('arp scan skips entries with empty ip address', function () {
    fakeArpResponse([
        ['ip_address' => '', 'mac_address' => 'aa-bb-cc-dd-ee-ff', 'type' => 'dynamic'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(0);
});

test('arp scan skips entries with empty mac address', function () {
    fakeArpResponse([
        ['ip_address' => '10.0.0.1', 'mac_address' => '', 'type' => 'dynamic'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(0);
});

test('arp scan skips the all-zeros mac address', function () {
    fakeArpResponse([
        ['ip_address' => '10.0.0.1', 'mac_address' => '00-00-00-00-00-00', 'type' => 'dynamic'],
    ]);

    $this->getJson('/api/arp')->assertOk();

    expect(ComputerSpec::count())->toBe(0);
});

// ── 503 unavailable ───────────────────────────────────────────────────────────

test('arp endpoint returns 503 when host scanner is unavailable', function () {
    Http::fake([
        'host.docker.internal:8787/arp' => Http::response([], 503),
    ]);

    $this->getJson('/api/arp')
        ->assertStatus(503)
        ->assertJsonPath('message', 'The Windows host scanner could not retrieve the ARP table.');

    expect(ComputerSpec::count())->toBe(0);
});
