<?php

use App\Actions\Arp\SyncArpEntriesAction;
use App\Jobs\GetComputerSpecsJob;
use App\Models\Computer;
use App\Models\RoutedSubnet;
use App\Services\Arp\RoutedSubnetDiscoverer;
use App\Services\ArpScannerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use phpseclib3\Net\SSH2;

uses(RefreshDatabase::class);

function mockArpScanner(array $result): void
{
    $mock = Mockery::mock(ArpScannerService::class);
    $mock->shouldReceive('getArpTable')
        ->once()
        ->andReturn($result);

    app()->instance(ArpScannerService::class, $mock);
}

function mockArpScannerThrows(Exception $exception): void
{
    $mock = Mockery::mock(ArpScannerService::class);
    $mock->shouldReceive('getArpTable')
        ->once()
        ->andThrow($exception);

    app()->instance(ArpScannerService::class, $mock);
}

it('does not create computers during arp scan — only dispatches jobs', function () {
    Queue::fake();

    mockArpScanner([
        'entries' => [
            ['ip_address' => '192.168.1.10', 'mac_address' => 'AA-BB-CC-DD-EE-01'],
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    // No Computer record is inserted by the ARP scan itself.
    $this->assertDatabaseCount('computers', 0);

    // The job is dispatched to do the actual scan + record creation.
    Queue::assertPushed(GetComputerSpecsJob::class, function (GetComputerSpecsJob $job) {
        return $job->ipAddress === '192.168.1.10' && $job->macAddress === 'aa:bb:cc:dd:ee:01';
    });
});

it('marks an existing computer as pending during arp scan', function () {
    Queue::fake();

    $computer = Computer::factory()->create([
        'mac_address' => 'aa:bb:cc:dd:ee:01',
        'ip_address' => '192.168.1.10',
        'name' => 'Reception Desk',
        'scan_status' => 'scanned',
    ]);

    mockArpScanner([
        'entries' => [
            ['ip_address' => '192.168.1.10', 'mac_address' => 'aa:bb:cc:dd:ee:01'],
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    // The existing computer is marked pending (gray) but NOT removed.
    $this->assertDatabaseHas('computers', [
        'id' => $computer->id,
        'ip_address' => '192.168.1.10',
        'name' => 'Reception Desk',
        'scan_status' => 'pending',
    ]);

    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('marks an existing computer as pending when matched by ip', function () {
    Queue::fake();

    $computer = Computer::factory()->create([
        'mac_address' => 'aa:bb:cc:dd:ee:99',
        'ip_address' => '192.168.1.10',
        'name' => 'Reception Desk',
        'scan_status' => 'scanned',
    ]);

    // ARP entry has a different MAC but same IP
    mockArpScanner([
        'entries' => [
            ['ip_address' => '192.168.1.10', 'mac_address' => 'AA-BB-CC-DD-EE-01'],
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    $this->assertDatabaseHas('computers', [
        'id' => $computer->id,
        'scan_status' => 'pending',
    ]);

    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('does not update an existing computer during arp scan', function () {
    Queue::fake();

    $computer = Computer::factory()->create([
        'mac_address' => 'aa:bb:cc:dd:ee:01',
        'ip_address' => '192.168.1.99',
        'name' => 'Reception Desk',
    ]);

    mockArpScanner([
        'entries' => [
            ['ip_address' => '192.168.1.10', 'mac_address' => 'aa:bb:cc:dd:ee:01'],
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    // The existing computer is left untouched — only a job is dispatched.
    $this->assertDatabaseHas('computers', [
        'id' => $computer->id,
        'ip_address' => '192.168.1.99',
        'name' => 'Reception Desk',
    ]);

    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('preserves an existing computer record untouched during arp scan', function () {
    Queue::fake();
    Computer::factory()->create([
        'mac_address' => 'aa:bb:cc:dd:ee:01',
        'ip_address' => '192.168.1.10',
        'name' => 'Reception Desk',
    ]);

    mockArpScanner([
        'entries' => [
            ['ip_address' => '192.168.1.10', 'mac_address' => 'aa:bb:cc:dd:ee:01'],
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    $this->assertDatabaseHas('computers', [
        'ip_address' => '192.168.1.10',
        'name' => 'Reception Desk',
    ]);

    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('does not create computers and dispatches only one job for duplicate ip/mac pairs', function () {
    Queue::fake();

    mockArpScanner([
        'entries' => [
            ['ip_address' => '192.168.1.10', 'mac_address' => 'aa:bb:cc:dd:ee:01'],
            ['ip_address' => '192.168.1.10', 'mac_address' => 'AA-BB-CC-DD-EE-01'],
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    $this->assertDatabaseCount('computers', 0);
    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('skips invalid entries (missing fields, null, broadcast, multicast macs)', function () {
    Queue::fake();

    mockArpScanner([
        'entries' => [
            ['ip_address' => '', 'mac_address' => 'aa:bb:cc:dd:ee:01'],
            ['ip_address' => '192.168.1.10', 'mac_address' => ''],
            ['ip_address' => '192.168.1.11', 'mac_address' => '00:00:00:00:00:00'],
            ['ip_address' => '192.168.1.12', 'mac_address' => 'ff:ff:ff:ff:ff:ff'],
            ['ip_address' => '192.168.1.13', 'mac_address' => '01:00:5e:00:00:01'],
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    $this->assertDatabaseCount('computers', 0);
    Queue::assertNotPushed(GetComputerSpecsJob::class);
});

it('returns the raw scanner result as json', function () {
    Queue::fake();

    $payload = [
        'entries' => [
            ['ip_address' => '192.168.1.10', 'mac_address' => 'aa:bb:cc:dd:ee:01'],
        ],
        'source' => 'http',
    ];

    mockArpScanner($payload);

    $this->getJson('/api/arp')
        ->assertOk()
        ->assertJson($payload);
});

it('returns the exception code and message when the scanner fails', function () {
    Queue::fake();
    mockArpScannerThrows(new Exception('Scanner unreachable', 502));

    $this->getJson('/api/arp')
        ->assertStatus(502)
        ->assertJson(['message' => 'Scanner unreachable']);

    $this->assertDatabaseCount('computers', 0);
    Queue::assertNotPushed(GetComputerSpecsJob::class);
});

it('falls back to 503 when the exception has no valid http code', function () {
    Queue::fake();
    mockArpScannerThrows(new Exception('SSH connection timed out'));

    $this->getJson('/api/arp')->assertStatus(503);
    Queue::assertNotPushed(GetComputerSpecsJob::class);
});

it('dispatches a GetComputerSpecsJob for each discovered computer', function () {
    Queue::fake();

    mockArpScanner([
        'entries' => [
            ['ip_address' => '192.168.1.10', 'mac_address' => 'AA-BB-CC-DD-EE-01'],
            ['ip_address' => '192.168.1.11', 'mac_address' => 'AA-BB-CC-DD-EE-02'],
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    Queue::assertPushed(GetComputerSpecsJob::class, 2);

    Queue::assertPushed(GetComputerSpecsJob::class, function (GetComputerSpecsJob $job) {
        return $job->ipAddress === '192.168.1.10' && $job->macAddress === 'aa:bb:cc:dd:ee:01';
    });

    Queue::assertPushed(GetComputerSpecsJob::class, function (GetComputerSpecsJob $job) {
        return $job->ipAddress === '192.168.1.11' && $job->macAddress === 'aa:bb:cc:dd:ee:02';
    });
});

it('does not dispatch a job for invalid arp entries', function () {
    Queue::fake();

    mockArpScanner([
        'entries' => [
            ['ip_address' => '', 'mac_address' => 'aa:bb:cc:dd:ee:01'],
            ['ip_address' => '192.168.1.11', 'mac_address' => '00:00:00:00:00:00'],
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    Queue::assertNotPushed(GetComputerSpecsJob::class);
});

it('dispatches only one job for duplicate ip/mac pairs within the same scan', function () {
    Queue::fake();

    mockArpScanner([
        'entries' => [
            ['ip_address' => '192.168.1.10', 'mac_address' => 'aa:bb:cc:dd:ee:01'],
            ['ip_address' => '192.168.1.10', 'mac_address' => 'AA-BB-CC-DD-EE-01'],
        ],
    ]);

    $this->getJson('/api/arp')->assertOk();

    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('keeps devices outside the current max-host range unchanged', function () {
    Queue::fake();

    $inside = Computer::factory()->create([
        'ip_address' => '192.168.20.4',
        'mac_address' => 'aa:bb:cc:dd:ee:04',
        'scan_status' => 'scanned',
    ]);

    $outside = Computer::factory()->create([
        'ip_address' => '192.168.20.5',
        'mac_address' => 'aa:bb:cc:dd:ee:05',
        'scan_status' => 'scanned',
    ]);

    app(SyncArpEntriesAction::class)->execute(
        [['ip_address' => '192.168.20.4', 'mac_address' => 'AA-BB-CC-DD-EE-04']],
        [
            'type' => 'subnet',
            'subnets' => ['192.168.20'],
            'ranges' => [['subnet' => '192.168.20', 'max_host' => 4]],
        ]
    );

    $this->assertDatabaseHas('computers', ['id' => $inside->id, 'scan_status' => 'pending']);
    $this->assertDatabaseHas('computers', ['id' => $outside->id, 'scan_status' => 'scanned']);

    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('only updates computers whose subnets are included in the current scan scope', function () {
    Queue::fake();

    $subnetA = Computer::factory()->create([
        'ip_address' => '192.168.10.5',
        'mac_address' => 'aa:bb:cc:dd:ee:01',
        'scan_status' => 'scanned',
    ]);

    $subnetB = Computer::factory()->create([
        'ip_address' => '192.168.20.5',
        'mac_address' => 'aa:bb:cc:dd:ee:02',
        'scan_status' => 'scanned',
    ]);

    $subnetC = Computer::factory()->create([
        'ip_address' => '192.168.150.5',
        'mac_address' => 'aa:bb:cc:dd:ee:03',
        'scan_status' => 'scanned',
    ]);

    app(SyncArpEntriesAction::class)->execute(
        [['ip_address' => '192.168.20.5', 'mac_address' => 'AA-BB-CC-DD-EE-02']],
        ['type' => 'subnet', 'subnets' => ['192.168.20']]
    );

    $this->assertDatabaseHas('computers', ['id' => $subnetA->id, 'scan_status' => 'scanned']);
    $this->assertDatabaseHas('computers', ['id' => $subnetB->id, 'scan_status' => 'pending']);
    $this->assertDatabaseHas('computers', ['id' => $subnetC->id, 'scan_status' => 'scanned']);

    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('accepts directly discovered arp subnets even when they are not configured as routed subnets', function () {
    Queue::fake();

    $hostMachine = Computer::factory()->create([
        'ip_address' => '192.168.150.87',
        'mac_address' => 'aa:bb:cc:dd:ee:87',
        'scan_status' => 'scanned',
    ]);

    app(SyncArpEntriesAction::class)->execute(
        [['ip_address' => '192.168.150.87', 'mac_address' => 'AA-BB-CC-DD-EE-87']],
        [
            'type' => 'full',
            'subnets' => ['192.168.150'],
            'ranges' => [['subnet' => '192.168.150', 'max_host' => 255]],
        ]
    );

    $this->assertDatabaseHas('computers', ['id' => $hostMachine->id, 'scan_status' => 'pending']);
    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('marks in-scope undiscovered devices as failed while preserving out-of-scope devices', function () {
    Queue::fake();

    // In-scope and discovered
    $discovered = Computer::factory()->create([
        'ip_address' => '192.168.10.4',
        'mac_address' => 'aa:bb:cc:dd:ee:04',
        'scan_status' => 'scanned',
    ]);

    // In-scope (192.168.10 <= 10) but NOT discovered in this scan
    $undiscoveredInScope = Computer::factory()->create([
        'ip_address' => '192.168.10.8',
        'mac_address' => 'aa:bb:cc:dd:ee:08',
        'scan_status' => 'scanned',
    ]);

    // Out-of-scope (host 55 > 10)
    $outOfScopeMax = Computer::factory()->create([
        'ip_address' => '192.168.10.55',
        'mac_address' => 'aa:bb:cc:dd:ee:55',
        'scan_status' => 'scanned',
    ]);

    // Out-of-scope (different subnet entirely)
    $outOfScopeSubnet = Computer::factory()->create([
        'ip_address' => '192.168.150.87',
        'mac_address' => 'aa:bb:cc:dd:ee:87',
        'scan_status' => 'scanned',
    ]);

    app(SyncArpEntriesAction::class)->execute(
        [['ip_address' => '192.168.10.4', 'mac_address' => 'AA-BB-CC-DD-EE-04']],
        [
            'type' => 'subnet',
            'subnets' => ['192.168.10'],
            'ranges' => [['subnet' => '192.168.10', 'max_host' => 10]],
        ]
    );

    // Discovered -> pending
    $this->assertDatabaseHas('computers', ['id' => $discovered->id, 'scan_status' => 'pending']);

    // In-scope and not found -> failed
    $this->assertDatabaseHas('computers', ['id' => $undiscoveredInScope->id, 'scan_status' => 'failed']);

    // Out of scope -> preserved as scanned
    $this->assertDatabaseHas('computers', ['id' => $outOfScopeMax->id, 'scan_status' => 'scanned']);
    $this->assertDatabaseHas('computers', ['id' => $outOfScopeSubnet->id, 'scan_status' => 'scanned']);

    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('marks full arp scan in-scope undiscovered devices as failed', function () {
    Queue::fake();

    $discovered = Computer::factory()->create([
        'ip_address' => '192.168.150.87',
        'mac_address' => 'aa:bb:cc:dd:ee:87',
        'scan_status' => 'scanned',
    ]);

    $missingInArp = Computer::factory()->create([
        'ip_address' => '192.168.150.203',
        'mac_address' => 'aa:bb:cc:dd:ee:03',
        'scan_status' => 'scanned',
    ]);

    $unscannedSubnet = Computer::factory()->create([
        'ip_address' => '10.0.0.1',
        'mac_address' => 'aa:bb:cc:dd:ee:01',
        'scan_status' => 'scanned',
    ]);

    app(SyncArpEntriesAction::class)->execute(
        [['ip_address' => '192.168.150.87', 'mac_address' => 'AA-BB-CC-DD-EE-87']],
        [
            'type' => 'full',
            'subnets' => ['192.168.150'],
            'ranges' => [['subnet' => '192.168.150', 'max_host' => 255]],
        ]
    );

    $this->assertDatabaseHas('computers', ['id' => $discovered->id, 'scan_status' => 'pending']);
    $this->assertDatabaseHas('computers', ['id' => $missingInArp->id, 'scan_status' => 'failed']);
    $this->assertDatabaseHas('computers', ['id' => $unscannedSubnet->id, 'scan_status' => 'scanned']);

    Queue::assertPushed(GetComputerSpecsJob::class, 1);
});

it('individual subnet scan only scopes the requested subnet', function () {
    Queue::fake();

    RoutedSubnet::factory()->create(['subnet' => '192.168.10', 'max_host' => 10]);
    RoutedSubnet::factory()->create(['subnet' => '192.168.20', 'max_host' => 55]);
    RoutedSubnet::factory()->create(['subnet' => '192.168.150', 'max_host' => 255]);

    $ssh = Mockery::mock(SSH2::class);
    $discoverer = Mockery::mock(RoutedSubnetDiscoverer::class)->makePartial();
    $discoverer->shouldReceive('connect')->once()->andReturn($ssh);
    $discoverer->shouldReceive('discoverSubnet')->once()->with($ssh, '192.168.10', 10)->andReturn([]);
    app()->instance(RoutedSubnetDiscoverer::class, $discoverer);

    $response = $this->postJson('/api/arp/scan', ['subnet' => '192.168.10'])->assertOk();

    expect($response->json('scan_scope.subnets'))->toBe(['192.168.10']);
    expect($response->json('scan_scope.ranges'))->toBe([['subnet' => '192.168.10', 'max_host' => 10]]);

    // No discovered hosts -> no spec jobs dispatched for the other subnets.
    Queue::assertNotPushed(GetComputerSpecsJob::class);
});

it('individual subnet scan rejects an unconfigured subnet', function () {
    $discoverer = Mockery::mock(RoutedSubnetDiscoverer::class)->makePartial();
    app()->instance(RoutedSubnetDiscoverer::class, $discoverer);

    $this->postJson('/api/arp/scan', ['subnet' => '192.168.99'])->assertStatus(422);
});

it('does not run a full scan when no enabled subnets are configured', function () {
    Queue::fake();

    // A pre-existing computer must remain untouched — no pending/failed change.
    $computer = Computer::factory()->create([
        'ip_address' => '192.168.10.5',
        'mac_address' => 'aa:bb:cc:dd:ee:05',
        'scan_status' => 'scanned',
    ]);

    // No routed subnets exist at all -> the Full Scan has no targets.
    expect(RoutedSubnet::count())->toBe(0);

    // The guard must fire before any discovery or syncing runs.
    $response = $this->getJson('/api/arp')->assertStatus(422);

    // The response explains why nothing ran.
    expect($response->json('message'))->toBe('No enabled subnets are configured for scanning.');
    expect($response->json('scan_scope.subnets'))->toBe([]);

    // No discovery side effects: no jobs dispatched, scan state preserved.
    Queue::assertNotPushed(GetComputerSpecsJob::class);
    $this->assertDatabaseHas('computers', [
        'id' => $computer->id,
        'scan_status' => 'scanned',
    ]);
});
