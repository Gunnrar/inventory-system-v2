<?php

namespace App\Services;

use App\Models\AuditLog;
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

    public static function diff(Model $model, array $before): array
    {
        $sensitive = ['password', 'remember_token'];
        $changes = [];

        foreach ($model->getChanges() as $key => $newValue) {
            if (in_array($key, $sensitive, true) || in_array($key, ['updated_at'], true)) {
                continue;
            }

            $changes[$key] = [
                'old' => $before[$key] ?? null,
                'new' => $newValue,
            ];
        }

        return $changes;
    }
}
