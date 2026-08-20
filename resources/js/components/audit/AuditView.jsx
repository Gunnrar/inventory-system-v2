import { useState } from 'react';
import { hasPermission } from '@/lib/permissions';
import useAuditLogs from '@/hooks/useAuditLogs';
import AuditFilterBar from './AuditFilterBar';
import AuditTable from './AuditTable';
import DeleteAllLogsModal from './DeleteAllLogsModal';

export default function AuditView({ currentUser }) {
    const canView = hasPermission(currentUser, 'audit', 'view');
    const canDelete = hasPermission(currentUser, 'audit', 'delete');

    const {
        logs, meta, loading, filterOptions, filters, setPage,
        updateFilter, clearFilters, exportLogs, deleteAll, deleting,
    } = useAuditLogs({ enabled: canView });

    const [deleteModalOpen, setDeleteModalOpen] = useState(false);

    if (!canView) {
        return (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-500">
                You don't have permission to view the audit trail.
            </div>
        );
    }

    const handleDeleteAll = async () => {
        await deleteAll();
        setDeleteModalOpen(false);
    };

    return (
        <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full font-sans">
            <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Audit Trail</h1>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                    A complete history of create, update, delete, and access events across the system.
                </p>
            </div>

            <AuditFilterBar
                filters={filters}
                filterOptions={filterOptions}
                onFilterChange={updateFilter}
                onClear={clearFilters}
                onExport={exportLogs}
                onDeleteAll={() => setDeleteModalOpen(true)}
                canDelete={canDelete}
            />

            <AuditTable logs={logs} meta={meta} loading={loading} onPageChange={setPage} />

            <DeleteAllLogsModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={handleDeleteAll}
                deleting={deleting}
            />
        </div>
    );
}