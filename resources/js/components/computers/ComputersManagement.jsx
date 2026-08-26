import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import api from '@/lib/api';
import { Loader2 } from 'lucide-react';

function AssignEmployeeModal({ computer, computers, onClose, onSaved }) {
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [selectedDept, setSelectedDept] = useState('All');
    const [selectedEmployeeId, setSelectedEmployeeId] = useState(computer?.employee_id ? String(computer.employee_id) : '');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [employeeSearch, setEmployeeSearch] = useState('');
    const dropdownRef = useRef(null);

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
    }, [computer]);

    // Handle click outside dropdown
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Get selected employee object
    const selectedEmp = useMemo(() => {
        return employees.find(e => String(e.id) === String(selectedEmployeeId));
    }, [employees, selectedEmployeeId]);

    // Map of employeeId -> computer assigned to (excluding current computer)
    const assignedEmployeeMap = useMemo(() => {
        const map = new Map();
        (computers || []).forEach(c => {
            if (c.id !== computer?.id && c.employee_id) {
                map.set(String(c.employee_id), c.name || c.computer_name || c.ip_address || `PC #${c.id}`);
            }
        });
        return map;
    }, [computers, computer]);

    // Filter employees based on department selection and search term
    const filteredEmployees = useMemo(() => {
        return employees.filter(emp => {
            const matchesDept = selectedDept === 'All' || String(emp.department_id) === String(selectedDept) || emp.department?.name === selectedDept;
            const q = employeeSearch.toLowerCase().trim();
            const matchesQuery = !q || emp.name.toLowerCase().includes(q) || (emp.department?.name && emp.department.name.toLowerCase().includes(q));
            return matchesDept && matchesQuery;
        });
    }, [employees, selectedDept, employeeSearch]);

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

    const handleSelectEmployee = (emp) => {
        if (!emp) {
            setSelectedEmployeeId('');
        } else {
            setSelectedEmployeeId(String(emp.id));
        }
        setEmployeeSearch('');
        setIsOpen(false);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-visible" onClick={(e) => e.stopPropagation()}>
                {/* Modal Header */}
                <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-start justify-between rounded-t-3xl">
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

                    {/* Department & Employee Filter */}
                    <div className="space-y-3 relative" ref={dropdownRef}>
                        <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
                            Select Employee Assignment
                        </label>

                        {/* Selected Employee Badge */}
                        {selectedEmp && (
                            <div className="flex items-center justify-between p-2.5 bg-indigo-50/80 border border-indigo-100 rounded-xl text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                    <div className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[9px] flex items-center justify-center shrink-0">
                                        {selectedEmp.name.charAt(0).toUpperCase()}
                                    </div>
                                    <span className="font-bold text-indigo-900 truncate">New Assignment: {selectedEmp.name}</span>
                                    {selectedEmp.department?.name && (
                                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-100/80 text-indigo-700 shrink-0">
                                            {selectedEmp.department.name}
                                        </span>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleSelectEmployee(null)}
                                    className="text-[10px] font-bold text-rose-600 hover:underline shrink-0 ml-2"
                                >
                                    Remove
                                </button>
                            </div>
                        )}

                        {/* Combobox Header (Department Select + Search Input) */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <select
                                value={selectedDept}
                                onChange={e => {
                                    setSelectedDept(e.target.value);
                                    setIsOpen(true);
                                }}
                                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
                            >
                                <option value="All">All Depts ({employees.length})</option>
                                {departments.map(d => (
                                    <option key={d.id} value={d.id}>{d.name}</option>
                                ))}
                            </select>

                            <div className="sm:col-span-2 relative">
                                <input
                                    type="text"
                                    value={employeeSearch}
                                    onFocus={() => setIsOpen(true)}
                                    onChange={e => {
                                        setEmployeeSearch(e.target.value);
                                        setIsOpen(true);
                                    }}
                                    placeholder="Click or type to search employee..."
                                    className="w-full pl-9 pr-8 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm"
                                />
                                <svg className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
                                </svg>
                                {employeeSearch && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEmployeeSearch('');
                                            setSelectedEmployeeId('');
                                            setIsOpen(true);
                                        }}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Floating Combobox Dropdown */}
                        {isOpen && (
                            <div className="absolute top-full left-0 right-0 mt-1 z-30 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100 p-1">
                                <button
                                    type="button"
                                    onClick={() => handleSelectEmployee(null)}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition ${selectedEmployeeId === '' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-500 hover:bg-slate-50'
                                        }`}
                                >
                                    <span>Unassigned</span>
                                    {selectedEmployeeId === '' && <span className="text-indigo-600 font-bold">✓</span>}
                                </button>

                                {filteredEmployees.length === 0 ? (
                                    <div className="p-4 text-center text-xs text-slate-400 font-medium">
                                        No matching employees found.
                                    </div>
                                ) : (
                                    filteredEmployees.map(emp => {
                                        const isSelected = String(emp.id) === String(selectedEmployeeId);
                                        const otherComputer = assignedEmployeeMap.get(String(emp.id));
                                        return (
                                            <button
                                                key={emp.id}
                                                type="button"
                                                onClick={() => handleSelectEmployee(emp)}
                                                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between transition ${isSelected ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-800 hover:bg-slate-50'
                                                    }`}
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 border border-slate-200">
                                                        {emp.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <span className="truncate">{emp.name}</span>
                                                    {otherComputer && (
                                                        <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded shrink-0" title={`Currently assigned to ${otherComputer}`}>
                                                            ⚠️ Reassign from {otherComputer}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    {emp.department?.name && (
                                                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                                            {emp.department.name}
                                                        </span>
                                                    )}
                                                    {isSelected && <span className="text-indigo-600 font-bold">✓</span>}
                                                </div>
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        )}
                    </div>

                    {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
                </div>

                {/* Footer */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 rounded-b-3xl">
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
    const [isScanningARP, setIsScanningARP] = useState(false);
    const [scanStatus, setScanStatus] = useState('');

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

    const handleScanStart = useCallback(() => {
        setIsScanningARP(true);
        setScanStatus('Initializing ARP scan...');
    }, []);

    const handleScanComplete = useCallback(() => {
        setIsScanningARP(false);
        setScanStatus('Scan complete. Refreshing device list...');
        fetchAll();
        setTimeout(() => setScanStatus(''), 3000);
    }, [fetchAll]);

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
            {/* Scan Status Banner */}
            {isScanningARP && (
                <div className="flex items-center gap-3 bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-2xl px-4 py-3 shadow-sm">
                    <Loader2 className="w-5 h-5 text-indigo-600 animate-spin flex-shrink-0" />
                    <div className="flex-1">
                        <p className="text-sm font-semibold text-indigo-900">{scanStatus || 'ARP Scan in Progress'}</p>
                        <p className="text-xs text-indigo-700 mt-0.5">This may take a few moments depending on the subnet size...</p>
                    </div>
                </div>
            )}

            {/* Header */}
            <header className="sticky top-4 z-30 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl md:rounded-3xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all">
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
                        placeholder="Search"
                        className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white font-medium text-slate-800"
                    />
                </div>
            </header>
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
                    computers={computers}
                    onClose={() => setAssignTarget(null)}
                    onSaved={fetchAll}
                />
            )}
        </div>
    );
}
