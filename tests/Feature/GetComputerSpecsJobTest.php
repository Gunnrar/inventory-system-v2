<?php

use App\Actions\Computer\SaveComputerSpecs;
use App\Jobs\GetComputerSpecsJob;
use Illuminate\Support\Facades\Log;

it('calls SaveComputerSpecs with the configured scan credentials', function () {
    config([
        'services.computer_scan.username' => 'scan-user',
        'services.computer_scan.password' => 'scan-pass',
    ]);

    $action = Mockery::mock(SaveComputerSpecs::class);
    $action->shouldReceive('handle')
        ->once()
        ->with('192.168.1.10', 'scan-user', 'scan-pass')
        ->andReturn([]);

    (new GetComputerSpecsJob('192.168.1.10', 'aa:bb:cc:dd:ee:01'))->handle($action);
});

it('skips the scan when the IP address is invalid', function () {
    $action = Mockery::mock(SaveComputerSpecs::class);
    $action->shouldNotReceive('handle');

    (new GetComputerSpecsJob('not-an-ip', 'aa:bb:cc:dd:ee:01'))->handle($action);
});

it('skips the scan when scan credentials are not configured', function () {
    config([
        'services.computer_scan.username' => null,
        'services.computer_scan.password' => null,
    ]);

    $action = Mockery::mock(SaveComputerSpecs::class);
    $action->shouldNotReceive('handle');

    (new GetComputerSpecsJob('192.168.1.10', 'aa:bb:cc:dd:ee:01'))->handle($action);
});

it('rethrows on scan failure so the job can retry', function () {
    Log::shouldReceive('warning')->once();

    config([
        'services.computer_scan.username' => 'scan-user',
        'services.computer_scan.password' => 'scan-pass',
    ]);

    $action = Mockery::mock(SaveComputerSpecs::class);
    $action->shouldReceive('handle')->once()->andThrow(new Exception('SSH failed'));

    expect(fn () => (new GetComputerSpecsJob('192.168.1.10', 'aa:bb:cc:dd:ee:01'))->handle($action))
        ->toThrow(Exception::class, 'SSH failed');
});
