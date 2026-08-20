import { Download, Trash2, X } from 'lucide-react';
import Button from '@/components/ui/Button';

function FilterSelect({ label, value, onChange, options, width = 'w-40' }) {
    return (
        <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{label}</label>
            <select
                className={`mt-1 block ${width} px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500/20`}
                value={value}
                onChange={(e) => onChange(e.target.value)}
            >
                {options}
            </select>
        </div>
    );
}

function humanize(value) {
    if (!value) return '—';
    return value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');
}

export default function AuditFilterBar({ filters, filterOptions, onFilterChange, onClear, onExport, onDeleteAll, canDelete }) {
    return (
        <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm p-6 space-y-4">
            <div className="flex flex-wrap items-end gap-3">
                <FilterSelect
                    label="User"
                    value={filters.user_id}
                    onChange={(v) => onFilterChange('user_id', v)}
                    options={
                        <>
                            <option value="">All Users</option>
                            {filterOptions.users.map((u) => (
                                <option key={u.id} value={u.id}>{u.name}</option>
                            ))}
                        </>
                    }
                />

                <FilterSelect
                    label="Action"
                    value={filters.action}
                    onChange={(v) => onFilterChange('action', v)}
                    width="w-36"
                    options={
                        <>
                            <option value="">All Actions</option>
                            {filterOptions.actions.map((a) => (
                                <option key={a} value={a}>{humanize(a)}</option>
                            ))}
                        </>
                    }
                />

                <FilterSelect
                    label="Entity Type"
                    value={filters.entity_type}
                    onChange={(v) => onFilterChange('entity_type', v)}
                    options={
                        <>
                            <option value="">All Entities</option>
                            {filterOptions.entity_types.map((t) => (
                                <option key={t} value={t}>{humanize(t)}</option>
                            ))}
                        </>
                    }
                />

                <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">From</label>
                    <input
                        type="date"
                        className="mt-1 block px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500/20"
                        value={filters.date_from}
                        onChange={(e) => onFilterChange('date_from', e.target.value)}
                    />
                </div>

                <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">To</label>
                    <input
                        type="date"
                        className="mt-1 block px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500/20"
                        value={filters.date_to}
                        onChange={(e) => onFilterChange('date_to', e.target.value)}
                    />
                </div>

                <div className="flex-1 min-w-[160px]">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Search</label>
                    <input
                        type="text"
                        placeholder="Search entity, user..."
                        className="mt-1 block w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500/20"
                        value={filters.search}
                        onChange={(e) => onFilterChange('search', e.target.value)}
                    />
                </div>
            </div>
            <div className="flex justify-end gap-2">
                <button
                    className="flex items-center gap-2 bg-slate-100/80 border border-slate-200/60 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200/60 transition-colors"
                    onClick={onClear}>
                    <X className="w-4 h-4 mr-1" />
                    Clear Filter
                </button>

                <button
                    className="flex items-center gap-2 bg-slate-100/80 border border-slate-200/60 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200/60 transition-colors"
                    onClick={onExport}>
                    <Download className="w-4 h-4 mr-1" />
                    Export CSV
                </button>

                {canDelete && (
                    <button
                        className="flex items-center gap-2 bg-slate-100/80 border border-slate-200/60 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200/60 transition-colors"
                        onClick={onDeleteAll}>
                        <Trash2 className="w-4 h-4 mr-1" />
                        Clear All Logs
                    </button>
                )}
            </div>
        </div>
    );
}