import React, { useState, useEffect, useMemo, useRef } from 'react';
import api from '@/lib/api';
import { Search, Building2, UserX, Check } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

export default function AssignEmployeeModal({
    isOpen,
    computer,
    computers = [],
    onClose,
    onSaved,
}) {
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [selectedDept, setSelectedDept] = useState('All');
    const [selectedEmployeeId, setSelectedEmployeeId] = useState(
        computer?.employee_id ? String(computer.employee_id) : ''
    );
    const [saving, setSaving] = useState(false);
    const [loadingData, setLoadingData] = useState(false);
    const [error, setError] = useState('');
    const [employeeSearch, setEmployeeSearch] = useState('');
    const searchInputRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;

        setSelectedEmployeeId(computer?.employee_id ? String(computer.employee_id) : '');
        setSelectedDept('All');
        setEmployeeSearch('');
        setError('');

        // Auto-focus search input once modal mounts
        const focusTimer = setTimeout(() => {
            searchInputRef.current?.focus();
        }, 50);

        let isMounted = true;
        setLoadingData(true);

        Promise.all([
            api.get('/api/departments'),
            api.get('/api/employees'),
        ]).then(([deptRes, empRes]) => {
            if (isMounted) {
                setDepartments(deptRes.data || []);
                setEmployees(empRes.data || []);
            }
        }).catch(err => {
            console.error('Failed to load employee assignment metadata:', err);
            if (isMounted) setError('Failed to load employee list.');
        }).finally(() => {
            if (isMounted) setLoadingData(false);
        });

        return () => {
            isMounted = false;
            clearTimeout(focusTimer);
        };
    }, [isOpen, computer]);

    // Map of employeeId -> computer assigned to (excluding current computer)
    const employeeAssignedMap = useMemo(() => {
        const map = new Map();
        (computers || []).forEach(c => {
            if (c.id !== computer?.id && c.employee_id) {
                map.set(String(c.employee_id), c.name || c.computer_name || c.ip_address || `PC #${c.id}`);
            }
        });
        return map;
    }, [computers, computer]);

    const selectedEmp = useMemo(() => {
        return employees.find(e => String(e.id) === String(selectedEmployeeId));
    }, [employees, selectedEmployeeId]);

    const filteredEmployees = useMemo(() => {
        return employees.filter(emp => {
            const matchesDept = selectedDept === 'All' ||
                String(emp.department_id) === String(selectedDept) ||
                emp.department?.name === selectedDept;

            const q = employeeSearch.toLowerCase().trim();
            const matchesQuery = !q ||
                emp.name.toLowerCase().includes(q) ||
                (emp.department?.name && emp.department.name.toLowerCase().includes(q));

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

    const currentEmployeeName = computer?.employee_name || computer?.employee?.name;
    const currentDeptName = computer?.employee_department || computer?.employee?.department?.name || computer?.department;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={currentEmployeeName ? 'Reassign Employee' : 'Assign Employee to Computer'}
            size="md"
        >
            <div className="flex flex-col gap-4">
                {/* Computer Sub-info */}
                <div className="-mt-2 text-xs text-slate-500 font-medium">
                    {computer?.computer_name || computer?.name || 'Workstation'} ({computer?.ip_address || computer?.mac_address || 'No IP'})
                </div>

                {/* Current Status Card */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 flex items-center justify-between">
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Currently Assigned</span>
                        <div className="text-sm font-bold text-slate-800 mt-0.5 flex items-center gap-2">
                            {currentEmployeeName ? (
                                <>
                                    <span>{currentEmployeeName}</span>
                                    {currentDeptName && (
                                        <span className="inline-block text-[10px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md">
                                            {currentDeptName}
                                        </span>
                                    )}
                                </>
                            ) : (
                                <span className="text-slate-400 italic text-xs font-medium">Unassigned (No employee assigned)</span>
                            )}
                        </div>
                    </div>
                    {currentEmployeeName && (
                        <button
                            type="button"
                            onClick={handleUnassign}
                            disabled={saving}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition cursor-pointer disabled:opacity-50"
                            title="Unassign current employee"
                        >
                            <UserX className="w-3.5 h-3.5" />
                            <span>Unassign</span>
                        </button>
                    )}
                </div>

                {/* Filter and Search */}
                <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                autoFocus
                                value={employeeSearch}
                                onChange={e => setEmployeeSearch(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        if (filteredEmployees.length === 1) {
                                            setSelectedEmployeeId(String(filteredEmployees[0].id));
                                        } else if (filteredEmployees.length > 1 && !selectedEmployeeId) {
                                            setSelectedEmployeeId(String(filteredEmployees[0].id));
                                        } else if (selectedEmployeeId) {
                                            handleSave();
                                        }
                                    }
                                }}
                                placeholder="Search employees by name..."
                                className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>
                        <select
                            value={selectedDept}
                            onChange={e => setSelectedDept(e.target.value)}
                            className="px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 max-w-[140px]"
                        >
                            <option value="All">All Depts</option>
                            {departments.map(d => (
                                <option key={d.id} value={d.name}>{d.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Employee Selection List */}
                    <div className="h-48 overflow-y-auto border border-slate-200/80 rounded-2xl divide-y divide-slate-100 bg-white flex flex-col">
                        {loadingData ? (
                            <div className="h-full flex items-center justify-center p-8 text-center text-xs text-slate-400 font-semibold">
                                Loading employees...
                            </div>
                        ) : filteredEmployees.length === 0 ? (
                            <div className="h-full flex items-center justify-center p-8 text-center text-xs text-slate-400 font-semibold">
                                No employees found matching filter.
                            </div>
                        ) : (
                            filteredEmployees.map(emp => {
                                const isSelected = String(emp.id) === String(selectedEmployeeId);
                                const otherComputer = employeeAssignedMap.get(String(emp.id));

                                return (
                                    <div
                                        key={emp.id}
                                        onClick={() => setSelectedEmployeeId(isSelected ? '' : String(emp.id))}
                                        className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                                            isSelected
                                                ? 'bg-indigo-50/80 border-l-4 border-indigo-600'
                                                : 'hover:bg-slate-50'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                                isSelected
                                                    ? 'bg-indigo-600 text-white'
                                                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                                            }`}>
                                                {emp.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-xs font-extrabold text-slate-900 truncate flex items-center gap-1.5">
                                                    <span>{emp.name}</span>
                                                    {otherComputer && (
                                                        <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded" title={`Currently assigned to ${otherComputer}`}>
                                                            ⚠️ Reassign from {otherComputer}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-[10px] text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                                                    <Building2 className="w-3 h-3 text-slate-400" />
                                                    <span>{emp.department?.name || 'General Department'}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="shrink-0 ml-3">
                                            {isSelected ? (
                                                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                                                    <Check className="w-3.5 h-3.5" />
                                                </span>
                                            ) : (
                                                <span className="w-6 h-6 rounded-full border border-slate-200 bg-white" />
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {error && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                        {error}
                    </div>
                )}

                {/* Footer Controls */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <div className="text-xs text-slate-500">
                        {selectedEmp ? (
                            <span className="font-bold text-slate-800">
                                Selected: <span className="text-indigo-600">{selectedEmp.name}</span>
                            </span>
                        ) : (
                            <span className="italic">No employee selected</span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <Button
                            variant="primary"
                            size="md"
                            onClick={handleSave}
                            disabled={saving || !selectedEmployeeId}
                            className="text-xs font-bold"
                        >
                            {saving ? 'Saving...' : 'Confirm Assignment'}
                        </Button>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
