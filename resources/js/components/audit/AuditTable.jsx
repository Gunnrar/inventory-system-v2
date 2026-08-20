import { useState } from 'react';
import AuditLogRow from './AuditLogRow';
import Button from '@/components/ui/Button';

export default function AuditTable({ logs, meta, loading, onPageChange }) {
    const [expandedRow, setExpandedRow] = useState(null);

    return (
        <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-100">
                            <th className="py-3.5 px-5">Timestamp</th>
                            <th className="py-3.5 px-5">User</th>
                            <th className="py-3.5 px-5">Action</th>
                            <th className="py-3.5 px-5">Entity Type</th>
                            <th className="py-3.5 px-5">Entity</th>
                            <th className="py-3.5 px-5">Details</th>
                            <th className="py-3.5 px-5">IP Address</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading && (
                            <tr><td colSpan={7} className="py-10 text-center text-sm font-semibold text-slate-400">Loading audit logs...</td></tr>
                        )}

                        {!loading && logs.length === 0 && (
                            <tr><td colSpan={7} className="py-10 text-center text-sm text-slate-400">No audit entries found.</td></tr>
                        )}

                        {!loading && logs.map((log) => (
                            <AuditLogRow
                                key={log.id}
                                log={log}
                                expanded={expandedRow === log.id}
                                onToggle={() => setExpandedRow(expandedRow === log.id ? null : log.id)}
                            />
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                    {meta.total > 0 ? `Showing ${meta.from}–${meta.to} of ${meta.total}` : 'No results'}
                </span>
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" disabled={meta.current_page <= 1} onClick={() => onPageChange(meta.current_page - 1)}>
                        Previous
                    </Button>
                    <span className="text-xs text-slate-500">Page {meta.current_page} of {meta.last_page}</span>
                    <Button variant="ghost" size="sm" disabled={meta.current_page >= meta.last_page} onClick={() => onPageChange(meta.current_page + 1)}>
                        Next
                    </Button>
                </div>
            </div>
        </div>
    );
}