<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Computer;
use App\Models\Department;
use App\Models\Employee;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class AuditLogger
{
    public static function log(
        Request $request,
        string $action,
        string $entityType,
        ?int $entityId = null,
        ?string $entityLabel = null,
        ?array $changes = null,
        ?array $metadata = null,
    ): AuditLog {
        $userId = $request->session()->get('user_id') ?? $request->user()?->id;
        $user = $userId ? User::find($userId) : null;

        return AuditLog::record(
            userId: $userId,
            userName: $user?->name,
            action: $action,
            entityType: $entityType,
            entityId: $entityId,
            entityLabel: $entityLabel,
            changes: $changes,
            metadata: $metadata,
            ipAddress: $request->ip(),
        );
    }

    public static function resolveEntityName(string $field, mixed $id): ?string
    {
        if ($id === null || $id === '') {
            return 'Unassigned';
        }

        switch ($field) {
            case 'employee_id':
                $emp = Employee::find($id);

                return $emp ? $emp->name : "Deleted Employee (ID: {$id})";

            case 'department_id':
                $dept = Department::find($id);

                return $dept ? $dept->name : "Deleted Department (ID: {$id})";

            case 'computer_id':
                $comp = Computer::find($id);

                return $comp ? ($comp->name ?: ($comp->mac_address ?: "Computer #{$id}")) : "Deleted Computer (ID: {$id})";

            case 'product_id':
                $prod = Product::find($id);

                return $prod ? $prod->name : "Deleted Product (ID: {$id})";

            default:
                return (string) $id;
        }
    }

    public static function diff(Model $model, array $before): array
    {
        $sensitive = ['password', 'remember_token'];
        $changes = [];

        foreach ($model->getChanges() as $key => $newValue) {
            if (in_array($key, $sensitive, true) || in_array($key, ['updated_at'], true)) {
                continue;
            }

            $oldValue = $before[$key] ?? null;

            if (in_array($key, ['employee_id', 'department_id', 'computer_id', 'product_id'], true)) {
                $humanKey = match ($key) {
                    'employee_id' => 'assigned_employee',
                    'department_id' => 'department',
                    'computer_id' => 'computer',
                    'product_id' => 'product',
                };
                $changes[$humanKey] = [
                    'old' => self::resolveEntityName($key, $oldValue),
                    'new' => self::resolveEntityName($key, $newValue),
                ];
            } else {
                $changes[$key] = [
                    'old' => $oldValue,
                    'new' => $newValue,
                ];
            }
        }

        return $changes;
    }
}
