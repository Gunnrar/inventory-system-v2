<?php

use App\Models\ComputerSpec;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('can upload and parse computer specs', function () {
    $payload = [
        'Computer' => [
            'Name' => 'PROGRAMMER-TEST',
            'UUID' => '12345678-abcd-1234-abcd-1234567890ab',
            'User' => 'testuser',
            'Manufacturer' => 'Dell Inc.',
            'Model' => 'OptiPlex 7080',
        ],
        'BIOS' => [
            'Manufacturer' => 'Dell',
            'Version' => '1.2.3',
            'SerialNumber' => 'DELL123',
        ],
        'Motherboard' => [
            'Manufacturer' => 'Dell Inc.',
            'Product' => '0ABCD',
            'SerialNumber' => 'BOARD123',
        ],
        'CPU' => [
            'Name' => 'Intel Core i7-10700 CPU @ 2.90GHz',
            'Manufacturer' => 'GenuineIntel',
            'Cores' => 8,
            'Threads' => 16,
            'MaxClockMHz' => 2901,
        ],
        'Memory' => [
            [
                'CapacityGB' => 8,
                'SpeedMHz' => 2933,
                'PartNumber' => 'PARTA',
                'SerialNumber' => 'SERA',
            ],
            [
                'CapacityGB' => 8,
                'SpeedMHz' => 2933,
                'PartNumber' => 'PARTB',
                'SerialNumber' => 'SERB',
            ],
        ],
        'Storage' => [
            [
                'Model' => 'NVMe SSD 512GB',
                'SizeGB' => 476.92,
                'Interface' => 'NVMe',
                'SerialNumber' => 'SSDA',
            ],
        ],
        'GPU' => [
            [
                'Name' => 'Intel(R) UHD Graphics 630',
                'DriverVersion' => '27.20.100.8280',
            ],
        ],
        'Network' => [
            'IPv4' => '192.168.1.100',
            'MAC' => 'AA-BB-CC-DD-EE-FF',
        ],
        'OperatingSystem' => [
            'Name' => 'Microsoft Windows 10 Pro',
            'Version' => '10.0.19045',
            'Build' => '19045',
        ],
    ];

    $response = $this->postJson('/api/computer-specs', $payload);

    $response->assertStatus(217);

    $this->assertDatabaseHas('computer_specs', [
        'computer_name' => 'PROGRAMMER-TEST',
        'uuid' => '12345678-abcd-1234-abcd-1234567890ab',
        'username' => 'testuser',
        'ip_address' => '192.168.1.100',
        'mac_address' => 'AA-BB-CC-DD-EE-FF',
        'os_name' => 'Microsoft Windows 10 Pro',
        'cpu_name' => 'Intel Core i7-10700 CPU @ 2.90GHz',
        'cpu_cores' => 8,
        'cpu_threads' => 16,
        'ram_capacity' => 16.0,
        'gpu_name' => 'Intel(R) UHD Graphics 630',
        'storage_capacity' => 476.92,
    ]);
});

test('can list computer specifications', function () {
    ComputerSpec::create([
        'computer_name' => 'SPEC-A',
        'uuid' => 'uuid-a',
        'username' => 'user-a',
        'ip_address' => '10.0.0.1',
        'mac_address' => '00-11-22-33-44-55',
        'os_name' => 'Windows 11',
        'cpu_name' => 'Ryzen 5',
        'cpu_cores' => 6,
        'cpu_threads' => 12,
        'ram_capacity' => 16,
        'gpu_name' => 'NVIDIA GTX 1660',
        'storage_capacity' => 500,
        'raw_json' => [],
    ]);

    $response = $this->get('/api/computer-specs');

    $response->assertStatus(200)
        ->assertJsonCount(1)
        ->assertJsonFragment(['computer_name' => 'SPEC-A']);
});

test('can export specs to CSV', function () {
    ComputerSpec::create([
        'computer_name' => 'EXPORT-MACHINE',
        'uuid' => 'uuid-export',
        'username' => 'user-export',
        'ip_address' => '192.168.2.2',
        'mac_address' => '55-44-33-22-11-00',
        'os_name' => 'Windows 10',
        'cpu_name' => 'Core i5',
        'cpu_cores' => 4,
        'cpu_threads' => 8,
        'ram_capacity' => 8,
        'gpu_name' => 'Intel HD Graphics',
        'storage_capacity' => 256,
        'raw_json' => [],
    ]);

    $response = $this->get('/api/computer-specs/export');

    $response->assertStatus(200);
    $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

    $content = $response->streamedContent();
    expect($content)->toContain('EXPORT-MACHINE')
        ->toContain('uuid-export')
        ->toContain('user-export')
        ->toContain('Intel HD Graphics');
});

test('can upload and parse arbitrary flexible specifications', function () {
    $payload = [
        'hostname' => 'FLEXIBLE-LAPTOP',
        'processor' => 'AMD Ryzen 9 5900X',
        'cores' => 12,
        'threads' => 24,
        'ram' => '32 GB',
        'storage' => '2 TB',
        'graphics' => 'NVIDIA GeForce RTX 3080',
        'operating_system' => 'Windows 11 Home',
        'ip' => '10.0.0.50',
        'mac' => '11-22-33-44-55-66',
        'serial' => 'UUID-XYZ-123',
    ];

    // Post to the endpoint - since it's arbitrary and flexible, it should not fail validation.
    // We also pass the filename header as X-File-Name.
    $response = $this->withHeaders([
        'X-File-Name' => 'import-laptop.json',
    ])->postJson('/api/computer-specs', $payload);

    $response->assertStatus(217);

    // Verify it extracted and saved correctly using heuristics
    $this->assertDatabaseHas('computer_specs', [
        'computer_name' => 'FLEXIBLE-LAPTOP',
        'uuid' => 'UUID-XYZ-123',
        'ip_address' => '10.0.0.50',
        'mac_address' => '11-22-33-44-55-66',
        'os_name' => 'Windows 11 Home',
        'cpu_name' => 'AMD Ryzen 9 5900X',
        'cpu_cores' => 12,
        'cpu_threads' => 24,
        'ram_capacity' => 32.0,
        'gpu_name' => 'NVIDIA GeForce RTX 3080',
        'storage_capacity' => 2048.0, // 2 TB * 1024 = 2048 GB
    ]);

    // Check that we can list it
    $listResponse = $this->get('/api/computer-specs');
    $listResponse->assertStatus(200)
        ->assertJsonFragment(['computer_name' => 'FLEXIBLE-LAPTOP', 'ram_capacity' => 32]);

    // Check that CSV export works and contains the data
    $csvResponse = $this->get('/api/computer-specs/export');
    $csvResponse->assertStatus(200);
    $content = $csvResponse->streamedContent();
    expect($content)->toContain('FLEXIBLE-LAPTOP')
        ->toContain('UUID-XYZ-123')
        ->toContain('NVIDIA GeForce RTX 3080')
        ->toContain('2048');
});
