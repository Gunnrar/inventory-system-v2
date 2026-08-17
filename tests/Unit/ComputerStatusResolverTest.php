<?php

use App\Services\ComputerStatusResolver;

beforeEach(function () {
    $this->resolver = new ComputerStatusResolver;
});

it('correctly determines whether an ip is in scan scope for ranges and subnets', function () {
    $scope = [
        'type' => 'full',
        'subnets' => ['192.168.10', '192.168.150'],
        'ranges' => [
            ['subnet' => '192.168.10', 'max_host' => 10],
            ['subnet' => '192.168.150', 'max_host' => 255],
        ],
    ];

    // Subnet 192.168.10 with max_host 10
    expect($this->resolver->isInScope('192.168.10.4', $scope))->toBeTrue();
    expect($this->resolver->isInScope('192.168.10.10', $scope))->toBeTrue();
    expect($this->resolver->isInScope('192.168.10.11', $scope))->toBeFalse();
    expect($this->resolver->isInScope('192.168.10.55', $scope))->toBeFalse();

    // Subnet 192.168.150 with max_host 255 (Full ARP default)
    expect($this->resolver->isInScope('192.168.150.87', $scope))->toBeTrue();
    expect($this->resolver->isInScope('192.168.150.203', $scope))->toBeTrue();
    expect($this->resolver->isInScope('192.168.150.255', $scope))->toBeTrue();

    // Unscanned subnet
    expect($this->resolver->isInScope('10.0.0.1', $scope))->toBeFalse();
    expect($this->resolver->isInScope('192.168.20.1', $scope))->toBeFalse();

    // Invalid IP
    expect($this->resolver->isInScope('invalid-ip', $scope))->toBeFalse();
    expect($this->resolver->isInScope('', $scope))->toBeFalse();
});

it('handles individual subnet scan scopes with custom max_host', function () {
    $scope = [
        'type' => 'subnet',
        'subnets' => ['192.168.20'],
        'ranges' => [
            ['subnet' => '192.168.20.X', 'max_host' => 5],
        ],
    ];

    expect($this->resolver->isInScope('192.168.20.1', $scope))->toBeTrue();
    expect($this->resolver->isInScope('192.168.20.5', $scope))->toBeTrue();
    expect($this->resolver->isInScope('192.168.20.6', $scope))->toBeFalse();
    expect($this->resolver->isInScope('192.168.10.1', $scope))->toBeFalse();
});

it('normalizes subnet representations properly', function () {
    expect($this->resolver->normalizeSubnetPrefix('192.168.1.X'))->toBe('192.168.1');
    expect($this->resolver->normalizeSubnetPrefix('192.168.1.x'))->toBe('192.168.1');
    expect($this->resolver->normalizeSubnetPrefix('192.168.1.'))->toBe('192.168.1');
    expect($this->resolver->normalizeSubnetPrefix('192.168.1'))->toBe('192.168.1');
    expect($this->resolver->subnetPrefix('192.168.1.50'))->toBe('192.168.1');
    expect($this->resolver->hostOctet('192.168.1.50'))->toBe(50);
});

it('checks discovery by matching ip or mac address case-insensitively', function () {
    $entries = [
        ['ip_address' => '192.168.1.10', 'mac_address' => 'AA-BB-CC-DD-EE-01'],
        ['ip_address' => '192.168.1.20', 'mac_address' => '00:00:00:00:00:00'],
    ];

    // IP match
    expect($this->resolver->isDiscovered('192.168.1.10', null, $entries))->toBeTrue();
    expect($this->resolver->isDiscovered('192.168.1.20', null, $entries))->toBeTrue();

    // MAC match (different formats)
    expect($this->resolver->isDiscovered('192.168.1.99', 'aa:bb:cc:dd:ee:01', $entries))->toBeTrue();
    expect($this->resolver->isDiscovered('192.168.1.99', 'AA:BB:CC:DD:EE:01', $entries))->toBeTrue();
    expect($this->resolver->isDiscovered('192.168.1.99', 'aa-bb-cc-dd-ee-01', $entries))->toBeTrue();

    // Broadcast or zero MAC ignored for MAC-only match
    expect($this->resolver->isDiscovered('192.168.1.99', '00:00:00:00:00:00', $entries))->toBeFalse();

    // Not discovered
    expect($this->resolver->isDiscovered('192.168.1.30', '11:22:33:44:55:66', $entries))->toBeFalse();
});

it('resolves status deterministically according to all scan and spec scenarios', function () {
    $scanScope = [
        'type' => 'full',
        'subnets' => ['192.168.1'],
        'ranges' => [['subnet' => '192.168.1', 'max_host' => 255]],
    ];
    $entries = [
        ['ip_address' => '192.168.1.10', 'mac_address' => 'aa:bb:cc:dd:ee:01'],
        ['ip_address' => '192.168.1.11', 'mac_address' => 'aa:bb:cc:dd:ee:02'],
    ];

    // 1. Inside scope + Discovered + Spec scan pending
    $statusPending = $this->resolver->resolveStatus('192.168.1.10', 'aa:bb:cc:dd:ee:01', $scanScope, $entries, 'pending');
    expect($statusPending['in_scope'])->toBeTrue();
    expect($statusPending['is_reachable'])->toBeTrue();
    expect($statusPending['online_status'])->toBe('pending');
    expect($statusPending['spec_status'])->toBe('pending');

    // 2. Inside scope + Discovered + Spec scan succeeded
    $statusScanned = $this->resolver->resolveStatus('192.168.1.10', 'aa:bb:cc:dd:ee:01', $scanScope, $entries, 'scanned');
    expect($statusScanned['in_scope'])->toBeTrue();
    expect($statusScanned['is_reachable'])->toBeTrue();
    expect($statusScanned['online_status'])->toBe('online');
    expect($statusScanned['spec_status'])->toBe('scanned');

    // 3. Inside scope + Discovered + Spec scan failed (Reachable = YES, Specs = failed)
    $statusSpecFailed = $this->resolver->resolveStatus('192.168.1.10', 'aa:bb:cc:dd:ee:01', $scanScope, $entries, 'failed');
    expect($statusSpecFailed['in_scope'])->toBeTrue();
    expect($statusSpecFailed['is_reachable'])->toBeTrue();
    expect($statusSpecFailed['online_status'])->toBe('online'); // Stays online!
    expect($statusSpecFailed['spec_status'])->toBe('failed');

    // 4. Inside scope + NOT Discovered (tested in scope but unreachable)
    $statusNotDiscovered = $this->resolver->resolveStatus('192.168.1.203', 'aa:bb:cc:dd:ee:99', $scanScope, $entries, 'scanned');
    expect($statusNotDiscovered['in_scope'])->toBeTrue();
    expect($statusNotDiscovered['is_reachable'])->toBeFalse();
    expect($statusNotDiscovered['online_status'])->toBe('offline');
    expect($statusNotDiscovered['spec_status'])->toBe('failed'); // Marked failed because unreachable in current scan!

    // 5. Outside scope -> PRESERVES previous reachable state if known, without assuming online from scanned status
    $statusOutOfScopeWithPrev = $this->resolver->resolveStatus('10.0.0.5', 'aa:bb:cc:dd:ee:88', $scanScope, $entries, 'scanned', true);
    expect($statusOutOfScopeWithPrev['in_scope'])->toBeFalse();
    expect($statusOutOfScopeWithPrev['is_reachable'])->toBeTrue();
    expect($statusOutOfScopeWithPrev['online_status'])->toBe('online');
    expect($statusOutOfScopeWithPrev['spec_status'])->toBe('scanned');

    $statusOutOfScopeNoPrev = $this->resolver->resolveStatus('10.0.0.5', 'aa:bb:cc:dd:ee:88', $scanScope, $entries, 'scanned', null);
    expect($statusOutOfScopeNoPrev['in_scope'])->toBeFalse();
    expect($statusOutOfScopeNoPrev['is_reachable'])->toBeNull();
    expect($statusOutOfScopeNoPrev['online_status'])->toBe('unknown'); // Not forced online merely because scan_status is scanned
    expect($statusOutOfScopeNoPrev['spec_status'])->toBe('scanned');
});
