import React, { useState, useEffect } from 'react';
import EmployeeModal from './EmployeeModal';

export default function Employees({ refreshTrigger, onUpdate }) {
    const [employees, setEmployees] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);

    const fetchEmployees = async () => {
        setIsLoading(true);
        try {
            const response = await fetch('/api/employees');
            const data = await response.json();
            setEmployees(data);
        } catch (error) {
            console.error('Error fetching employees:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchEmployees();
    }, [refreshTrigger]);

    const handleDelete = async (id, name) => {
        if (!confirm(`Are you sure you want to delete employee ${name}? This will permanently remove them from the company directory.`)) {
            return;
        }

        try {
            const response = await fetch(`/api/employees/${id}`, {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
                }
            });
            if (response.ok) {
                fetchEmployees();
                onUpdate();
            } else {
                alert('Failed to delete employee.');
            }
        } catch (error) {
            console.error('Error deleting employee:', error);
        }
    };

    // Calculate unique departments dynamically
    const safeEmployees = Array.isArray(employees) ? employees : [];
    const departments = ['All', ...new Set(safeEmployees.map(e => e.department))];

    // Filter employees
    const filteredEmployees = safeEmployees.filter(emp => {
        const matchesSearch = (emp.name && emp.name.toLowerCase().includes(search.toLowerCase())) ||
            (emp.email && emp.email.toLowerCase().includes(search.toLowerCase())) ||
            (emp.assigned_cpu && emp.assigned_cpu.toLowerCase().includes(search.toLowerCase())) ||
            (emp.assigned_gpu && emp.assigned_gpu.toLowerCase().includes(search.toLowerCase()));
        const matchesDept = deptFilter === 'All' || emp.department === deptFilter;

        return matchesSearch && matchesDept;
    });

    if (isLoading && employees.length === 0) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm text-slate-800 dark:text-slate-100 transition-colors duration-300">
            {/* Header section */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-slate-200 dark:border-slate-800 gap-4 mb-6">
                <div>
                    <h2 className="text-xl font-bold bg-gradient-to-r from-indigo-550 to-cyan-550 dark:from-indigo-400 dark:to-cyan-400 bg-clip-text text-transparent">
                        Employees specs allocations
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Register company staff members and catalog their active workstation computer specs.</p>
                </div>
                <button
                    onClick={() => { setSelectedEmployee(null); setIsModalOpen(true); }}
                    className="flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-medium rounded-lg text-sm shadow-sm transition-all self-start md:self-auto"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Add Employee</span>
                </button>
            </div>

            {/* Filter bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                {/* Search */}
                <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Search Staff</label>
                    <div className="relative">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-sm transition-colors"
                            placeholder="Search Name, Email, CPU, GPU..."
                        />
                        <svg className="absolute left-3 top-2.5 w-4 h-4 text-slate-405 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </div>
                </div>

                {/* Department Filter */}
                <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Filter Department</label>
                    <select
                        value={deptFilter}
                        onChange={(e) => setDeptFilter(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-sm transition-colors"
                    >
                        {departments.map(dept => (
                            <option key={dept} value={dept}>{dept}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Employee Specs Grid */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-850 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                            <th className="py-3 px-4">Employee Details</th>
                            <th className="py-3 px-4">Department</th>
                            <th className="py-3 px-4">CPU Assigned</th>
                            <th className="py-3 px-4">GPU Assigned</th>
                            <th className="py-3 px-4">RAM Assigned</th>
                            <th className="py-3 px-4">Storage Assigned</th>
                            <th className="py-3 px-4 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150 dark:divide-slate-850">
                        {filteredEmployees.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="py-12 text-center text-slate-500 text-sm">
                                    <p className="font-semibold">No employees found</p>
                                    <p className="text-xs mt-1 text-slate-650">Verify filter conditions or add a new profile.</p>
                                </td>
                            </tr>
                        ) : (
                            filteredEmployees.map((emp) => (
                                <tr key={emp.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                                    {/* Profile details */}
                                    <td className="py-4 px-4">
                                        <div className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{emp.name}</div>
                                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">{emp.email}</div>
                                    </td>

                                    {/* Department */}
                                    <td className="py-4 px-4 text-slate-600 dark:text-slate-350">
                                        <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full font-medium border border-slate-200 dark:border-slate-750">
                                            {emp.department}
                                        </span>
                                    </td>

                                    {/* CPU */}
                                    <td className="py-4 px-4 text-slate-600 dark:text-slate-400 font-medium">
                                        {emp.assigned_cpu || <span className="text-slate-400 dark:text-slate-600 italic">None assigned</span>}
                                    </td>

                                    {/* GPU */}
                                    <td className="py-4 px-4 text-slate-600 dark:text-slate-400">
                                        {emp.assigned_gpu || <span className="text-slate-400 dark:text-slate-600 italic">None assigned</span>}
                                    </td>

                                    {/* RAM */}
                                    <td className="py-4 px-4 text-slate-600 dark:text-slate-400">
                                        {emp.assigned_ram || <span className="text-slate-400 dark:text-slate-600 italic">None assigned</span>}
                                    </td>

                                    {/* Storage */}
                                    <td className="py-4 px-4 text-slate-600 dark:text-slate-400">
                                        {emp.assigned_storage || <span className="text-slate-400 dark:text-slate-600 italic">None assigned</span>}
                                    </td>

                                    {/* Actions */}
                                    <td className="py-4 px-4 text-center">
                                        <div className="flex items-center justify-center space-x-1">
                                            {/* Edit */}
                                            <button
                                                onClick={() => { setSelectedEmployee(emp); setIsModalOpen(true); }}
                                                className="p-1.5 text-indigo-650 dark:text-indigo-400 hover:text-indigo-750 dark:hover:text-indigo-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
                                                title="Edit Profile"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                </svg>
                                            </button>

                                            {/* Delete */}
                                            <button
                                                onClick={() => handleDelete(emp.id, emp.name)}
                                                className="p-1.5 text-rose-650 dark:text-rose-500 hover:text-rose-750 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
                                                title="Delete Profile"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <EmployeeModal
                isOpen={isModalOpen}
                onClose={() => { setIsModalOpen(false); setSelectedEmployee(null); }}
                onSave={() => { fetchEmployees(); onUpdate(); }}
                employee={selectedEmployee}
            />
        </div>
    );
}
