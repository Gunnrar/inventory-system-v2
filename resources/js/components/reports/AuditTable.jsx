import React from 'react';

const COLUMNS = [
    'Workstation', 'IP / MAC Address', 'User & Dept', 'CPU', 'Motherboard',
    'GPU', 'RAM', 'Storage', 'Monitor', 'BIOS', 'Last Updated'
];

const Placeholder = () => <span className="text-slate-300 italic">—</span>;

function RenderMulti({ list, joinNames }) {
    if (list.length === 0) return <Placeholder />;
    return (
        <div>
            <span className="inline-block text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 mb-1">
                {list.length}x
            </span>
            <div className="text-slate-700 break-words">{joinNames(list)}</div>
        </div>
    );
}

function AuditRow({ comp }) {
    const assignments = comp.product_assignments || [];

    const findFirst = (type) =>
        assignments.find(a => a.product?.type?.toLowerCase() === type.toLowerCase());
    const findAll = (type) =>
        assignments.filter(a => a.product?.type?.toLowerCase() === type.toLowerCase());
    const joinNames = (list) => list.map(a => a.product?.name).filter(Boolean).join('; ');

    const cpu = findFirst('cpu');
    const ram = findAll('ram');
    const storage = findAll('storage');
    const gpu = findAll('gpu');
    const motherboard = findFirst('motherboard');
    const bios = findFirst('bios');
    const monitor = findAll('monitor');
    const dept = comp.employee_department || comp.department || 'Unassigned';

    return (
        <tr className="hover:bg-slate-50/60 transition-colors align-top">
            <td className="py-4 px-4 text-xs font-bold text-slate-800 break-words">
                {comp.computer_name || comp.name || `PC-${comp.id}`}
            </td>
            <td className="py-4 px-5 font-mono text-[11px] text-slate-600">
                <div className="font-bold text-indigo-600 break-words">{comp.ip_address || 'N/A'}</div>
                <div className="text-[10px] text-slate-400 break-words">{comp.mac_address}</div>
            </td>
            <td className="py-4 px-5 text-xs">
                <div className="font-bold text-slate-800 break-words">{comp.employee_name || comp.username || 'Unassigned'}</div>
                <span className="inline-block text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 mt-0.5">
                    {dept}
                </span>
            </td>
            <td className="py-4 px-5 text-xs font-semibold text-slate-700 break-words">
                {cpu?.product?.name || <Placeholder />}
            </td>
            <td className="py-4 px-5 text-xs font-medium break-words">
                {motherboard?.product?.name || <Placeholder />}
            </td>
            <td className="py-4 px-5 text-xs font-medium">
                <RenderMulti list={gpu} joinNames={joinNames} />
            </td>
            <td className="py-4 px-5 text-xs font-medium">
                <RenderMulti list={ram} joinNames={joinNames} />
            </td>
            <td className="py-4 px-5 text-xs font-medium">
                <RenderMulti list={storage} joinNames={joinNames} />
            </td>
            <td className="py-4 px-5 text-xs font-medium">
                <RenderMulti list={monitor} joinNames={joinNames} />
            </td>
            <td className="py-4 px-5 text-xs font-medium break-words">
                {bios?.product?.name || <Placeholder />}
            </td>
            <td className="py-4 px-5 text-[11px] text-slate-500 break-words">
                {comp.updated_at ? new Date(comp.updated_at).toLocaleString() : '—'}
            </td>
        </tr>
    );
}

export default function AuditTable({ computers, isLoading }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-slate-50 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-100">
                        {COLUMNS.map(col => (
                            <th key={col} className="py-3.5 px-5">{col}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {isLoading ? (
                        <tr><td colSpan={COLUMNS.length} className="py-10 text-center text-sm font-semibold text-slate-400">Loading audit report...</td></tr>
                    ) : computers.length === 0 ? (
                        <tr><td colSpan={COLUMNS.length} className="py-10 text-center text-sm text-slate-400">No workstation entries match current filter.</td></tr>
                    ) : computers.map(comp => (
                        <AuditRow key={comp.id} comp={comp} />
                    ))}
                </tbody>
            </table>
        </div>
    );
}