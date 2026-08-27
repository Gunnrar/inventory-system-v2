<?php

use App\Models\AuditLog;
use App\Models\Computer;
use App\Models\Employee;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function itAdmin(): User
{
    return User::factory()->create([
        'role' => 'IT Administrator',
        'permissions' => [],
    ]);
}

function nonAdminWithout(string $module, string $action): User
{
    $permissions = [$module => ['view' => true, 'create' => false, 'edit' => false, 'delete' => false]];
    $permissions[$module][$action] = false;

    return User::factory()->create([
        'role' => 'Support Staff',
        'permissions' => [
            $module => $permissions,
        ],
    ]);
}

test('unauthenticated requests are rejected', function () {
    $this->getJson('/api/audit-logs')->assertStatus(401);
});

test('non-admin without audit view permission gets 403', function () {
    $user = nonAdminWithout('audit', 'view');

    $this->withSession(['user_id' => $user->id])
        ->getJson('/api/audit-logs')
        ->assertStatus(403);
});

test('IT Administrator gets 200', function () {
    $admin = itAdmin();

    $this->withSession(['user_id' => $admin->id])
        ->getJson('/api/audit-logs')
        ->assertStatus(200);
});

test('index returns paginated structure', function () {
    $admin = itAdmin();
    AuditLog::factory()->count(5)->create();

    $response = $this->withSession(['user_id' => $admin->id])
        ->getJson('/api/audit-logs');

    $response->assertStatus(200)
        ->assertJsonStructure(['data', 'current_page', 'total', 'per_page', 'last_page']);
});

test('filters narrow results by user_id, action, entity_type, date range, and search', function () {
    $admin = itAdmin();
    $targetUser = User::factory()->create();

    AuditLog::factory()->create([
        'user_id' => $targetUser->id,
        'action' => 'create',
        'entity_type' => 'department',
        'entity_label' => 'Engineering',
        'created_at' => now()->subDays(1),
    ]);

    AuditLog::factory()->create([
        'user_id' => null,
        'action' => 'delete',
        'entity_type' => 'computer',
        'entity_label' => 'PC-999',
        'created_at' => now()->subDays(30),
    ]);

    $session = $this->withSession(['user_id' => $admin->id]);

    $session->getJson('/api/audit-logs?user_id='.$targetUser->id)
        ->assertJsonCount(1, 'data');

    $session->getJson('/api/audit-logs?action=delete')
        ->assertJsonPath('data.0.action', 'delete');

    $session->getJson('/api/audit-logs?entity_type=department')
        ->assertJsonPath('data.0.entity_type', 'department');

    $session->getJson('/api/audit-logs?date_from='.now()->subDays(2)->toDateString().'&date_to='.now()->toDateString())
        ->assertJsonCount(1, 'data');

    $session->getJson('/api/audit-logs?search=Engineering')
        ->assertJsonCount(1, 'data');
});

test('export returns a CSV with correct headers', function () {
    $admin = itAdmin();
    AuditLog::factory()->count(3)->create();

    $response = $this->withSession(['user_id' => $admin->id])
        ->get('/api/audit-logs/export');

    $response->assertStatus(200);
    $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');
    $this->assertStringContainsString('attachment; filename=audit_logs_', $response->headers->get('Content-Disposition'));
});

test('export CSV stream contains expected column headers and row data', function () {
    $admin = itAdmin();
    AuditLog::factory()->create([
        'user_name' => 'Admin Test User',
        'action' => 'create',
        'entity_type' => 'computer',
        'entity_label' => 'PC-EXPORT-CHECK',
        'ip_address' => '10.20.30.40',
    ]);

    $response = $this->withSession(['user_id' => $admin->id])
        ->get('/api/audit-logs/export');

    $response->assertStatus(200);
    $content = $response->streamedContent();

    expect($content)->toContain('Timestamp,User,Action,"Entity Type",Entity,"Details (JSON)","IP Address"')
        ->and($content)->toContain('Admin Test User')
        ->and($content)->toContain('create')
        ->and($content)->toContain('PC-EXPORT-CHECK')
        ->and($content)->toContain('10.20.30.40');
});

test('IT Administrator can delete all logs', function () {
    $admin = itAdmin();
    AuditLog::factory()->count(5)->create();

    $this->withSession(['user_id' => $admin->id])
        ->deleteJson('/api/audit-logs')
        ->assertStatus(200);

    expect(AuditLog::count())->toBe(0);
});

test('non-admin without audit delete permission gets 403', function () {
    $user = nonAdminWithout('audit', 'delete');
    AuditLog::factory()->count(3)->create();

    $this->withSession(['user_id' => $user->id])
        ->deleteJson('/api/audit-logs')
        ->assertStatus(403);

    expect(AuditLog::count())->toBe(3);
});

test('creating a department records a matching audit log entry', function () {
    $admin = itAdmin();

    $this->withSession(['user_id' => $admin->id])
        ->postJson('/api/departments', ['name' => 'Legal'])
        ->assertStatus(201);

    $log = AuditLog::where('entity_type', 'department')->where('action', 'create')->first();

    expect($log)->not->toBeNull()
        ->and($log->user_id)->toBe($admin->id)
        ->and($log->entity_label)->toBe('Legal');
});

test('logging in records a login audit entry', function () {
    $user = User::factory()->create([
        'username' => 'jdoe',
        'password' => bcrypt('password123'),
    ]);

    $this->postJson('/api/login', [
        'username' => 'jdoe',
        'password' => 'password123',
    ])->assertStatus(200);

    $log = AuditLog::where('action', 'login')->where('user_id', $user->id)->first();

    expect($log)->not->toBeNull();
});

test('assigning employee to computer records human readable names in audit log changes', function () {
    $admin = itAdmin();
    $employee1 = Employee::create(['name' => 'Juan Dela Cruz']);
    $employee2 = Employee::create(['name' => 'Maria Santos']);
    $computer = Computer::create([
        'name' => 'PC-023',
        'mac_address' => '11:22:33:44:55:66',
        'employee_id' => $employee1->id,
    ]);

    $this->withSession(['user_id' => $admin->id])
        ->putJson("/api/computers/{$computer->id}", [
            'employee_id' => $employee2->id,
        ])
        ->assertStatus(200);

    $log = AuditLog::where('entity_type', 'computer')
        ->where('entity_id', $computer->id)
        ->latest('id')
        ->first();

    expect($log)->not->toBeNull()
        ->and($log->action)->toBe('reassign')
        ->and($log->changes['assigned_employee']['old'])->toBe('Juan Dela Cruz')
        ->and($log->changes['assigned_employee']['new'])->toBe('Maria Santos');
});

test('resolveEntityName provides graceful fallback for deleted entities', function () {
    $fallbackEmp = AuditLogger::resolveEntityName('employee_id', 99999);
    expect($fallbackEmp)->toBe('Deleted Employee (ID: 99999)');

    $fallbackComp = AuditLogger::resolveEntityName('computer_id', 99999);
    expect($fallbackComp)->toBe('Deleted Computer (ID: 99999)');

    $unassigned = AuditLogger::resolveEntityName('employee_id', null);
    expect($unassigned)->toBe('Unassigned');
});
