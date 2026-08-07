import React, { useState, useEffect, useCallback, useMemo } from 'react';
import api from '@/lib/api';

function AssignEmployeeModal({ computer, onClose, onSaved }) {
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [selectedDept, setSelectedDept] = useState('All');
    const [selectedEmployeeId, setSelectedEmployeeId] = useState(computer?.employee_id ? String(computer.employee_id) : '');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let isMounted = true;
        Promise.all([
            api.get('/api/departments'),
            api.get('/api/employees')
        ]).then(([deptRes, empRes]) => {
            if (isMounted) {
                setDepartments(deptRes.data || []);
                setEmployees(empRes.data || []);
            }
        }).catch(err => {
            console.error('Failed to load metadata for assignment:', err);
        });

        return () => { isMounted = false; };
    }, []);

    // Filter employees based on department selection
    const filteredEmployees = useMemo(() => {
        if (selectedDept === 'All') return employees;
        return employees.filter(emp =>
            String(emp.department_id) === String(selectedDept) ||
            emp.department?.name === selectedDept
        );
    }, [employees, selectedDept]);

    async function handleSave() {
        setSaving(true);
        setError('');
        try {
            await api.put(`/api/computers/${computer.id}`, {
                employee_id: selectedEmployeeId ? Number(selectedEmployeeId) : null,
            });
            onSaved();
            onClose();
        } catch (e) {
            setError(e.response?.data?.message ?? 'Failed to update employee assignment.');
        } finally {
            setSaving(false);
        }
    }

    async function handleUnassign() {
        setSaving(true);
        setError('');
        try {
            await api.put(`/api/computers/${computer.id}`, {
                employee_id: null,
            });
            onSaved();
            onClose();
        } catch (e) {
            setError(e.response?.data?.message ?? 'Failed to unassign employee.');
        } finally {
            setSaving(false);
        }
    }

    const currentEmployee = computer?.employee;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
                {/* Modal Header */}
                <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-start justify-between">
                    <div>
                        <h3 className="text-lg font-black text-slate-900 tracking-tight">Assign Employee</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {computer?.name ? computer.name : 'Workstation'} ({computer?.ip_address || computer?.mac_address})
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-xl transition cursor-pointer"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-5">
                    {/* Current Status */}
                    <div className="bg-slate-50 border border-slate-200/70 rounded-2xl p-4 flex items-center justify-between">
                        <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Current Assignment</span>
                            <div className="text-sm font-bold text-slate-800 mt-0.5">
                                {currentEmployee ? currentEmployee.name : <span className="text-slate-400 italic">Unassigned</span>}
                            </div>
                            {currentEmployee?.department?.name && (
                                <span className="inline-block text-[10px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md mt-1">
                                    {currentEmployee.department.name}
                                </span>
                            )}
                        </div>
                        {currentEmployee && (
                            <button
                                type="button"
                                onClick={handleUnassign}
                                disabled={saving}
                                className="px-3 py-1.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition cursor-pointer disabled:opacity-50"
                            >
                                Unassign
                            </button>
                        )}
                    </div>

                    {/* Department Filter */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                            1. Select Department Filter
                        </label>
                        <select
                            value={selectedDept}
                            onChange={e => {
                                setSelectedDept(e.target.value);
                                setSelectedEmployeeId('');
                            }}
                            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
                        >
                            <option value="All">All Departments ({employees.length} Employees)</option>
                            {departments.map(d => (
                                <option key={d.id} value={d.id}>
                                    {d.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Employee Dropdown */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                            2. Select Employee
                        </label>
                        <select
                            value={selectedEmployeeId}
                            onChange={e => setSelectedEmployeeId(e.target.value)}
                            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
                        >
                            <option value="">— Select Employee —</option>
                            {filteredEmployees.map(emp => (
                                <option key={emp.id} value={emp.id}>
                                    {emp.name} {selectedDept === 'All' && emp.department?.name ? `(${emp.department.name})` : ''}
                                </option>
                            ))}
                        </select>
                        {filteredEmployees.length === 0 && (
                            <p className="text-xs text-amber-600 font-medium mt-1">
                                No employees found in this department.
                            </p>
                        )}
                    </div>

                    {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
                </div>

                {/* Footer */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200/70 rounded-xl transition cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition cursor-pointer shadow-sm disabled:opacity-50"
                    >
                        {saving ? 'Saving…' : 'Save Assignment'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function ComputersManagement() {
    const [computers, setComputers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [assignTarget, setAssignTarget] = useState(null);

    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const r = await api.get('/api/computers');
            setComputers(r.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    const filtered = computers.filter(c => {
        const q = search.toLowerCase();
        return (
            c.name?.toLowerCase().includes(q) ||
            c.mac_address?.toLowerCase().includes(q) ||
            c.ip_address?.toLowerCase().includes(q) ||
            c.employee?.name?.toLowerCase().includes(q) ||
            c.employee?.department?.name?.toLowerCase().includes(q)
        );
    });

    return (
        <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Computers</h1>
                <p className="text-sm text-slate-500 mt-0.5">Registered computers and employee workstation assignments.</p>
            </div>

            {/* Search */}
            <div className="relative max-w-sm">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
                </svg>
                <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search by name, MAC, IP, employee, department…"
                    className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white font-medium text-slate-800"
                />
            </div>

            {/* Table */}
            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50/30 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-200">
                                <th className="px-5 py-3.5">Computer Name</th>
                                <th className="px-5 py-3.5">MAC Address</th>
                                <th className="px-5 py-3.5">IP Address</th>
                                <th className="px-5 py-3.5">Department</th>
                                <th className="px-5 py-3.5">Assigned Employee</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-400">Loading…</td></tr>
                            ) : filtered.length === 0 ? (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-400">No computers found.</td></tr>
                            ) : filtered.map(comp => (
                                <tr key={comp.id} className="hover:bg-slate-50/60 transition-colors">
                                    <td className="px-5 py-4 text-sm font-bold text-slate-800">{comp.name || <span className="text-slate-300 italic">—</span>}</td>
                                    <td className="px-5 py-4 text-xs font-mono font-semibold text-slate-700">{comp.mac_address}</td>
                                    <td className="px-5 py-4 text-xs text-indigo-600 font-mono font-bold">{comp.ip_address || <span className="text-slate-300 italic">—</span>}</td>
                                    <td className="px-5 py-4 text-sm text-slate-600">
                                        {comp.employee?.department?.name ? (
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                                {comp.employee.department.name}
                                            </span>
                                        ) : (
                                            <span className="text-slate-300 italic text-xs">—</span>
                                        )}
                                    </td>
                                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                                        {comp.employee?.name ? (
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] font-bold uppercase border border-indigo-100">
                                                    {comp.employee.name.charAt(0)}
                                                </div>
                                                <span>{comp.employee.name}</span>
                                            </div>
                                        ) : (
                                            <span className="text-slate-400 italic text-xs">Unassigned</span>
                                        )}
                                    </td>
                                    <td className="px-5 py-4 text-right">
                                        <button
                                            onClick={() => setAssignTarget(comp)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 rounded-xl transition cursor-pointer"
                                        >
                                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                            {comp.employee ? 'Reassign' : 'Assign Employee'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {assignTarget && (
                <AssignEmployeeModal
                    computer={assignTarget}
                    onClose={() => setAssignTarget(null)}
                    onSaved={fetchAll}
                />
            )}
        </div>
    );
}
