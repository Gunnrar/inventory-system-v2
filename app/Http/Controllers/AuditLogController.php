<?php

namespace App\Http\Controllers;

use App\Actions\Audit\AuditLogQuery;
use App\Actions\Audit\ExportAuditLogs;
use App\Models\AuditLog;
use App\Models\User;
use App\Traits\AuthorizesPermissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AuditLogController extends Controller
{
    use AuthorizesPermissions;

    public function index(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'audit', 'view');

        $perPage = min((int) $request->input('per_page', 15), 100);

        $logs = (new AuditLogQuery)->build($request)->paginate($perPage);

        return response()->json($logs);
    }

    public function export(Request $request, ExportAuditLogs $exporter): StreamedResponse
    {
        $this->checkPermission($request, 'audit', 'view');

        return $exporter->execute($request);
    }

    public function filters(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'audit', 'view');

        $users = User::whereIn('id', AuditLog::query()->whereNotNull('user_id')->distinct()->pluck('user_id'))
            ->get(['id', 'name']);

        $actions = AuditLog::query()->distinct()->orderBy('action')->pluck('action');

        $entityTypes = AuditLog::query()->distinct()->orderBy('entity_type')->pluck('entity_type');

        return response()->json([
            'users' => $users,
            'actions' => $actions,
            'entity_types' => $entityTypes,
        ]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'audit', 'delete');

        AuditLog::query()->delete();

        return response()->json(['message' => 'All audit logs deleted.']);
    }
}
