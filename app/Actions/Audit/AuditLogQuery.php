<?php

namespace App\Actions\Audit;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class AuditLogQuery
{
    /**
     * @return Builder<AuditLog>
     */
    public function build(Request $request): Builder
    {
        $query = AuditLog::query()->with('user');

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->input('user_id'));
        }

        if ($request->filled('action')) {
            $query->where('action', $request->input('action'));
        }

        if ($request->filled('entity_type')) {
            $query->where('entity_type', $request->input('entity_type'));
        }

        if ($request->filled('entity_id')) {
            $query->where('entity_id', $request->input('entity_id'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->input('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->input('date_to'));
        }

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function (Builder $q) use ($search) {
                $q->where('entity_label', 'like', "%{$search}%")
                    ->orWhereJsonContains('metadata', $search)
                    ->orWhere('user_name', 'like', "%{$search}%")
                    ->orWhereHas('user', function (Builder $uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('username', 'like', "%{$search}%");
                    });
            });
        }

        [$sortColumn, $sortDirection] = $this->parseSort($request->input('sort', 'created_at|desc'));
        $query->orderBy($sortColumn, $sortDirection);

        return $query;
    }

    private function parseSort(string $sort): array
    {
        $allowed = ['created_at'];
        [$column, $direction] = array_pad(explode('|', $sort, 2), 2, 'desc');

        if (! in_array($column, $allowed, true)) {
            $column = 'created_at';
        }

        $direction = strtolower($direction) === 'asc' ? 'asc' : 'desc';

        return [$column, $direction];
    }
}
