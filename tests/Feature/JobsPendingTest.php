<?php

use App\Models\Computer;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('returns pending job count combining queue size and pending computer records', function () {
    // Create computers with pending status
    Computer::factory()->create(['scan_status' => 'pending']);
    Computer::factory()->create(['scan_status' => 'pending']);
    Computer::factory()->create(['scan_status' => 'scanned']);

    $response = $this->getJson('/api/jobs/pending');

    $response->assertStatus(200)
        ->assertJsonStructure(['pending', 'queue_size', 'pending_computers'])
        ->assertJson([
            'pending_computers' => 2,
        ]);

    expect($response->json('pending'))->toBeGreaterThanOrEqual(2);
});
