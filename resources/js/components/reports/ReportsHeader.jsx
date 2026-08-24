import React from 'react';
import Button from '../ui/Button';

export default function ReportsHeader({ selectedDept, onDeptChange, departments, onExport }) {
    const deptNames = Array.from(new Set(
        departments.length > 0 ? departments.map(d => d.name) : ['Human Resources', 'IT', 'Marketing']
    ));

    return (
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
            <div>
                <h3 className="text-base font-extrabold text-slate-900">Hardware Audit Summary Table</h3>
                <p className="text-xs text-slate-400">Detailed list of computers and assigned specifications.</p>
            </div>

            <div className="flex items-center space-x-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Filter Dept:</label>
                <select
                    value={selectedDept}
                    onChange={e => onDeptChange(e.target.value)}
                    className="px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500/20"
                >
                    <option value="All">All Departments</option>
                    {deptNames.map(deptName => (
                        <option key={deptName} value={deptName}>{deptName}</option>
                    ))}
                </select>

                <Button
                    variant="primary"
                    size="md"
                    onClick={onExport}
                    className="inline-flex items-center space-x-2"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>Export XLSX</span>
                </Button>
            </div>
        </div>
    );
}