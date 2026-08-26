import React from 'react';
import { Loader2 } from 'lucide-react';
import SpecsToolbar from './SpecsToolbar';
import ComputerSpecRow from './ComputerSpecRow';

const COLUMNS = [
    ['ip_address', 'IP Address'],
    ['mac_address', 'MAC Address'],
    ['computer_name', 'Computer Name'],
    ['username', 'User'],
    ['department', 'Department'],
    ['cpu_name', 'Scanned'],
    ['updated_at', 'Last Updated'],
];

// The main list card: toolbar (search/dept filter) plus the specs table with
// loading / empty states and sortable column headers.
export default function ComputerSpecsTable({
    specs,
    total,
    isLoading,
    sortBy,
    sortOrder,
    isPolling,
    onSort,
    onViewSpec,
    arpEntries,
    scanScope,
    search,
    onSearchChange,
    deptFilter,
    onDeptFilterChange,
    departmentsList,
    canEdit = true,
    onAssignEmployee,
}) {
    return (
        <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden transition-colors duration-300">
            <SpecsToolbar
                search={search}
                onSearchChange={onSearchChange}
                deptFilter={deptFilter}
                onDeptFilterChange={onDeptFilterChange}
                departmentsList={departmentsList}
                shownCount={specs.length}
                totalCount={total}
            />

            {/* Table */}
            <div className="overflow-x-auto max-h-[60vh]">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50/80 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-100 sticky top-0 bg-slate-50 z-10">
                            {COLUMNS.map(([field, label]) => (
                                <th key={field} onClick={() => field !== 'cpu_name' ? onSort(field) : null}
                                    className={`py-5 px-6 sm:px-7 ${field !== 'cpu_name' ? 'cursor-pointer hover:text-slate-700' : ''} transition-colors ${field === 'updated_at' ? 'text-right' : ''} ${field === 'cpu_name' ? 'text-center' : ''}`}>
                                    <div className={`flex items-center space-x-1.5 ${field === 'updated_at' ? 'justify-end' : ''} ${field === 'cpu_name' ? 'justify-center' : ''}`}>
                                        <span>{label}</span>
                                        {field === 'cpu_name' && isPolling && (
                                            <Loader2 className="w-4 h-4 text-indigo-600 animate-spin flex-shrink-0" />
                                        )}
                                        {sortBy === field && field !== 'cpu_name' && <span className="text-indigo-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {isLoading ? (
                            <tr><td colSpan="7" className="py-16 text-center">
                                <div className="flex flex-col items-center space-y-3">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
                                    <span className="text-sm font-semibold text-slate-500">Refreshing network specs...</span>
                                </div>
                            </td></tr>
                        ) : specs.length === 0 ? (
                            <tr><td colSpan="7" className="py-16 text-center">
                                <div className="flex flex-col items-center space-y-2 text-slate-400">
                                    <svg className="w-12 h-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <h4 className="text-sm font-bold text-slate-700">No matches found</h4>
                                </div>
                            </td></tr>
                        ) : specs.map((spec) => (
                            <ComputerSpecRow
                                key={spec.id}
                                spec={spec}
                                arpEntries={arpEntries}
                                scanScope={scanScope}
                                onViewSpec={onViewSpec}
                                canEdit={canEdit}
                                onAssignEmployee={onAssignEmployee}
                            />
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}