<?php

use App\Actions\Computer\SaveComputerSpecs;
use App\Jobs\GetComputerSpecsJob;
use Illuminate\Support\Facades\Log;

it('passes empty credentials so the service can use COMPUTER_PASSWORDS fallback', function () {
    config([
        'services.computer_scan.username' => 'scan-user',
        'services.computer_scan.password' => 'scan-pass',
    ]);

    $action = Mockery::mock(SaveComputerSpecs::class);
    $action->shouldReceive('handle')
        ->once()
        ->with('192.168.1.10', '', '')
        ->andReturn([]);

    (new GetComputerSpecsJob('192.168.1.10', 'aa:bb:cc:dd:ee:01'))->handle($action);
});

it('skips the scan when the IP address is invalid', function () {
    $action = Mockery::mock(SaveComputerSpecs::class);
    $action->shouldNotReceive('handle');

    (new GetComputerSpecsJob('not-an-ip', 'aa:bb:cc:dd:ee:01'))->handle($action);
});

it('uses empty credentials so the service can fall back to COMPUTER_PASSWORDS', function () {
    config([
        'services.computer_scan.username' => null,
        'services.computer_scan.password' => null,
    ]);

    $action = Mockery::mock(SaveComputerSpecs::class);
    $action->shouldReceive('handle')
        ->once()
        ->with('192.168.1.10', '', '')
        ->andReturn([]);

    (new GetComputerSpecsJob('192.168.1.10', 'aa:bb:cc:dd:ee:01'))->handle($action);
});

it('rethrows on scan failure so the job can retry', function () {
    Log::shouldReceive('warning')->once();

    config([
        'services.computer_scan.username' => 'scan-user',
        'services.computer_scan.password' => 'scan-pass',
    ]);

    $action = Mockery::mock(SaveComputerSpecs::class);
    $action->shouldReceive('handle')->once()->with('192.168.1.10', '', '')->andThrow(new Exception('SSH failed'));

    expect(fn () => (new GetComputerSpecsJob('192.168.1.10', 'aa:bb:cc:dd:ee:01'))->handle($action))
        ->toThrow(Exception::class, 'SSH failed');
});
