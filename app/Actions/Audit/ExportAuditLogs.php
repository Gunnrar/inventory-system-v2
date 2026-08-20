<?php

namespace App\Actions\Audit;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExportAuditLogs
{
    public function execute(Request $request): StreamedResponse
    {
        $query = (new AuditLogQuery)->build($request);

        $filename = 'audit_logs_'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($query) {
            $handle = fopen('php://output', 'w');

            fputcsv($handle, ['Timestamp', 'User', 'Action', 'Entity Type', 'Entity', 'Details (JSON)', 'IP Address']);

            $query->orderByDesc('created_at')->chunk(500, function ($rows) use ($handle) {
                foreach ($rows as $row) {
                    fputcsv($handle, [
                        $row->created_at->toDateTimeString(),
                        $row->user_name ?? $row->user->name ?? 'System',
                        $row->action,
                        $row->entity_type,
                        $row->entity_label ?? ($row->entity_type.'#'.$row->entity_id),
                        $row->changes ? json_encode($row->changes) : '',
                        $row->ip_address,
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename='.$filename,
        ]);
    }
}
