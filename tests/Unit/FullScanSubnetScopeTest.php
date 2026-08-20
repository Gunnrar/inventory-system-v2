<?php

namespace Tests\Unit;

use App\Actions\Arp\SyncArpEntriesAction;
use App\Jobs\GetComputerSpecsJob;
use App\Models\Computer;
use App\Models\RoutedSubnet;
use App\Services\Arp\ArpOutputParser;
use App\Services\Arp\HttpArpFetcher;
use App\Services\Arp\RoutedSubnetDiscoverer;
use App\Services\Arp\SshArpFetcher;
use App\Services\ArpScannerService;
use App\Services\ComputerStatusResolver;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class FullScanSubnetScopeTest extends TestCase
{
    use RefreshDatabase;

    /** @var MockInterface&RoutedSubnetDiscoverer */
    private $discoverer;

    protected function setUp(): void
    {
        parent::setUp();

        // Partial mock: configuredSubnets() reads the real (in-memory) DB while
        // discover() is stubbed per-test so no SSH/Windows host is required.
        $this->discoverer = Mockery::mock(RoutedSubnetDiscoverer::class)->makePartial();
        $this->app->instance(RoutedSubnetDiscoverer::class, $this->discoverer);
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    /** Build a real ArpScannerService with mocked fetchers, real parser/resolver. */
    private function service(HttpArpFetcher $http, SshArpFetcher $ssh): ArpScannerService
    {
        return new ArpScannerService($http, $ssh, new ArpOutputParser, new ComputerStatusResolver);
    }

    private function httpStub(array $entries): HttpArpFetcher
    {
        $m = Mockery::mock(HttpArpFetcher::class);
        $m->shouldReceive('fetch')->andReturn([
            'output' => '',
            'entries' => $entries,
            'ran_at' => 'now',
            'source' => 'http-scanner',
        ]);

        return $m;
    }

    public function test_full_scan_scope_contains_only_db_configured_subnets(): void
    {
        RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 255]);
        RoutedSubnet::create(['subnet' => '192.168.20', 'max_host' => 255]);
        RoutedSubnet::create(['subnet' => '192.168.150', 'max_host' => 255]);

        // Discovery returns nothing; the direct ARP table instead reports a
        // host on the scanner host's OWN local subnet (10.50.1) which is not
        // configured. That subnet must NOT become a Full Scan target.
        $this->discoverer->shouldReceive('discover')->once()->andReturn([]);
        $http = $this->httpStub([
            ['ip_address' => '10.50.1.5', 'mac_address' => 'aa:bb:cc:dd:ee:ff'],
            ['ip_address' => '192.168.150.87', 'mac_address' => '11:22:33:44:55:66'],
        ]);

        $result = $this->service($http, Mockery::mock(SshArpFetcher::class))->getArpTable();
        $scope = $result['scan_scope'];

        $this->assertSame(['192.168.10', '192.168.20', '192.168.150'], $scope['subnets']);
        $this->assertNotContains('10.50.1', $scope['subnets']);
        $this->assertArrayNotHasKey('direct_arp', $scope);

        $this->assertCount(3, $scope['ranges']);
        $this->assertSame(['subnet' => '192.168.10', 'max_host' => 255], $scope['ranges'][0]);
        $this->assertSame(['subnet' => '192.168.20', 'max_host' => 255], $scope['ranges'][1]);
        $this->assertSame(['subnet' => '192.168.150', 'max_host' => 255], $scope['ranges'][2]);

        // The scanner-local host is still surfaced as a discovered entry (ARP as
        // a discovery mechanism) but is not a scan target.
        $this->assertNotEmpty($result['entries']);
    }

    public function test_full_scan_respects_configured_max_host(): void
    {
        RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 10]);

        $this->discoverer->shouldReceive('discover')->once()->andReturn([]);
        $http = $this->httpStub([]);

        $scope = $this->service($http, Mockery::mock(SshArpFetcher::class))->getArpTable()['scan_scope'];

        $this->assertSame([['subnet' => '192.168.10', 'max_host' => 10]], $scope['ranges']);

        $resolver = new ComputerStatusResolver;
        $this->assertTrue($resolver->isInScope('192.168.10.10', $scope));
        $this->assertFalse($resolver->isInScope('192.168.10.11', $scope));
        $this->assertFalse($resolver->isInScope('192.168.10.255', $scope));
    }

    public function test_removing_a_subnet_removes_it_from_full_scan(): void
    {
        RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 255]);
        $gone = RoutedSubnet::create(['subnet' => '192.168.20', 'max_host' => 255]);

        $this->discoverer->shouldReceive('discover')->andReturn([]);
        $http = $this->httpStub([]);
        $service = $this->service($http, Mockery::mock(SshArpFetcher::class));

        $this->assertContains('192.168.20', $service->getArpTable()['scan_scope']['subnets']);

        $gone->delete();

        $this->assertNotContains('192.168.20', $service->getArpTable()['scan_scope']['subnets']);
        $this->assertSame(['192.168.10'], $service->getArpTable()['scan_scope']['subnets']);
    }

    public function test_adding_a_subnet_adds_it_to_full_scan(): void
    {
        RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 255]);

        $this->discoverer->shouldReceive('discover')->andReturn([]);
        $http = $this->httpStub([]);
        $service = $this->service($http, Mockery::mock(SshArpFetcher::class));

        $this->assertSame(['192.168.10'], $service->getArpTable()['scan_scope']['subnets']);

        RoutedSubnet::create(['subnet' => '192.168.30', 'max_host' => 255]);

        $this->assertContains('192.168.30', $service->getArpTable()['scan_scope']['subnets']);
    }

    public function test_full_scan_does_not_fail_when_arp_unavailable(): void
    {
        RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 255]);
        RoutedSubnet::create(['subnet' => '192.168.20', 'max_host' => 255]);
        RoutedSubnet::create(['subnet' => '192.168.150', 'max_host' => 255]);

        // Both direct ARP fetchers are unavailable and routed discovery throws —
        // the Full Scan must still succeed, scoping from the DB.
        $http = Mockery::mock(HttpArpFetcher::class);
        $http->shouldReceive('fetch')->once()->andReturn(null);
        $ssh = Mockery::mock(SshArpFetcher::class);
        $ssh->shouldReceive('fetch')->once()->andThrow(new \Exception('ssh down'));

        $this->discoverer->shouldReceive('discover')->once()->andThrow(new \Exception('host unreachable'));

        $result = $this->service($http, $ssh)->getArpTable();

        $this->assertSame([], $result['entries']);
        $this->assertSame(['192.168.10', '192.168.20', '192.168.150'], $result['scan_scope']['subnets']);
    }

    public function test_existing_computers_outside_configured_range_are_preserved(): void
    {
        Queue::fake();
        // Only 192.168.10 with max_host 10 is configured.
        RoutedSubnet::create(['subnet' => '192.168.10', 'max_host' => 10]);

        $inRange = Computer::factory()->create([
            'ip_address' => '192.168.10.4',
            'mac_address' => 'aa:bb:cc:dd:ee:04',
            'scan_status' => 'scanned',
        ]);
        $outOfRangeHost = Computer::factory()->create([
            'ip_address' => '192.168.10.55', // host octet 55 > max_host 10
            'mac_address' => 'aa:bb:cc:dd:ee:55',
            'scan_status' => 'scanned',
        ]);
        $otherSubnet = Computer::factory()->create([
            'ip_address' => '192.168.150.87', // not a configured subnet at all
            'mac_address' => 'aa:bb:cc:dd:ee:87',
            'scan_status' => 'scanned',
        ]);

        $this->discoverer->shouldReceive('discover')->once()->andReturn([
            ['ip_address' => '192.168.10.4', 'mac_address' => 'aa:bb:cc:dd:ee:04'],
        ]);
        $http = $this->httpStub([]);
        $result = $this->service($http, Mockery::mock(SshArpFetcher::class))->getArpTable();

        app(SyncArpEntriesAction::class)->execute($result['entries'], $result['scan_scope']);

        // Discovered + in scope -> pending + a spec job queued.
        $this->assertDatabaseHas('computers', ['id' => $inRange->id, 'scan_status' => 'pending']);
        Queue::assertPushed(GetComputerSpecsJob::class, 1);

        // Host octet beyond max_host is out of scope -> preserved untouched.
        $this->assertDatabaseHas('computers', ['id' => $outOfRangeHost->id, 'scan_status' => 'scanned']);
        // A different, unconfigured subnet is out of scope -> preserved untouched.
        $this->assertDatabaseHas('computers', ['id' => $otherSubnet->id, 'scan_status' => 'scanned']);
    }
}
