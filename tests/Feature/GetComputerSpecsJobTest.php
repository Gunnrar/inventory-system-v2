<?php

use App\Jobs\GetComputerSpecsJob;
use App\Services\ComputerSpecService;
use Illuminate\Support\Facades\Log;

it('calls SaveComputerSpecs with the configured scan credentials', function () {
    config([
        'services.computer_scan.username' => 'scan-user',
        'services.computer_scan.password' => 'scan-pass',
    ]);

    $service = Mockery::mock(ComputerSpecService::class);
    $service->shouldReceive('scanRemoteHost')
        ->once()
        ->with('192.168.1.10', 'scan-user', 'scan-pass')
        ->andReturn(null);

    (new GetComputerSpecsJob('192.168.1.10', 'aa:bb:cc:dd:ee:01'))->handle($service);
});

it('skips the scan when the IP address is invalid', function () {
    $service = Mockery::mock(ComputerSpecService::class);
    $service->shouldNotReceive('scanRemoteHost');

    (new GetComputerSpecsJob('not-an-ip', 'aa:bb:cc:dd:ee:01'))->handle($service);
});

it('skips the scan when scan credentials are not configured', function () {
    config([
        'services.computer_scan.username' => null,
        'services.computer_scan.password' => null,
    ]);

    $service = Mockery::mock(ComputerSpecService::class);
    $service->shouldNotReceive('scanRemoteHost');

    (new GetComputerSpecsJob('192.168.1.10', 'aa:bb:cc:dd:ee:01'))->handle($service);
});

it('rethrows on scan failure so the job can retry', function () {
    Log::shouldReceive('warning')->once();

    config([
        'services.computer_scan.username' => 'scan-user',
        'services.computer_scan.password' => 'scan-pass',
    ]);

    $service = Mockery::mock(ComputerSpecService::class);
    $service->shouldReceive('scanRemoteHost')->once()->andThrow(new Exception('SSH failed'));

    expect(fn () => (new GetComputerSpecsJob('192.168.1.10', 'aa:bb:cc:dd:ee:01'))->handle($service))
        ->toThrow(Exception::class, 'SSH failed');
});
