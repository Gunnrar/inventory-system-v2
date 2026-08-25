import { Fragment } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import Badge from '@/components/ui/Badge';

const ACTION_VARIANTS = {
    create: 'emerald',
    update: 'sky',
    delete: 'rose',
    login: 'indigo',
    logout: 'slate',
    export: 'amber',
    scan: 'sky',
    assign: 'slate',
    unassign: 'slate',
    import: 'slate',
};

const FIELD_LABELS = {
    employee_id: 'Assigned Employee',
    assigned_employee: 'Assigned Employee',
    computer_id: 'Computer',
    department_id: 'Department',
    product_id: 'Product',
    grid_zone: 'Zone',
    ip_address: 'IP Address',
    mac_address: 'MAC Address',
};

function humanize(value) {
    if (!value) return '—';
    if (FIELD_LABELS[value]) return FIELD_LABELS[value];
    return value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');
}

function formatChangeValue(field, val) {
    if (val === null || val === undefined || val === '') return '—';
    if (typeof val === 'number' && (field === 'employee_id' || field === 'assigned_employee')) {
        return `Employee #${val}`;
    }
    if (typeof val === 'number' && field === 'computer_id') {
        return `Computer #${val}`;
    }
    if (typeof val === 'number' && field === 'department_id') {
        return `Department #${val}`;
    }
    return String(val);
}

export default function AuditLogRow({ log, expanded, onToggle }) {
    return (
        <Fragment>
            <tr className="hover:bg-slate-50/60 transition-colors align-top">
                <td className="py-4 px-5 text-xs text-slate-600 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString()}
                </td>
                <td className="py-4 px-5 text-xs font-bold text-slate-800">
                    {log.user?.name || log.user_name || 'System'}
                </td>
                <td className="py-4 px-5">
                    <Badge variant={ACTION_VARIANTS[log.action] || 'slate'}>
                        {humanize(log.action)}
                    </Badge>
                </td>
                <td className="py-4 px-5 text-xs font-medium text-slate-600">{humanize(log.entity_type)}</td>
                <td className="py-4 px-5 text-xs font-semibold text-slate-700 break-words">
                    {log.entity_label || `${log.entity_type}#${log.entity_id}`}
                </td>
                <td className="py-4 px-5 text-xs">
                    {log.changes ? (
                        <button
                            className="flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-semibold"
                            onClick={onToggle}
                        >
                            {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            {expanded ? 'Hide' : 'View'}
                        </button>
                    ) : (
                        <span className="text-slate-300">—</span>
                    )}
                </td>
            </tr>

            {expanded && log.changes && (
                <tr>
                    <td colSpan={7} className="bg-slate-50/50 px-5 py-3">
                        <div className="space-y-1">
                            {Object.entries(log.changes).map(([field, { old, new: newVal }]) => (
                                <div key={field} className="text-xs flex gap-2">
                                    <span className="font-bold text-slate-500 w-36 shrink-0">{humanize(field)}</span>
                                    <span className="text-rose-500 line-through">{formatChangeValue(field, old)}</span>
                                    <span className="text-slate-400">→</span>
                                    <span className="text-emerald-600">{formatChangeValue(field, newVal)}</span>
                                </div>
                            ))}
                        </div>
                    </td>
                </tr>
            )}
        </Fragment>
    );
}