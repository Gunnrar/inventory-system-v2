import React, { useState, useMemo } from 'react';
import useReportsData from '../../hooks/useReportsData';
import { exportAuditReportCsv, exportComputerSpecsXlsx } from '../../lib/reportExport';
import ReportsHeader from './ReportsHeader';
import AuditTable from './AuditTable';

export default function ReportsManagement({ currentUser }) {
    const { computers, departments, isLoading } = useReportsData();
    const [selectedDept, setSelectedDept] = useState('All');

    const filteredComputers = useMemo(() => {
        if (selectedDept === 'All') return computers;
        return computers.filter(c => {
            const dept = c.employee_department || c.department || 'Unassigned';
            return dept.toUpperCase() === selectedDept.toUpperCase();
        });
    }, [computers, selectedDept]);

    return (
        <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full font-sans">
            {/* Header */}
            <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight">Reports & Asset Analytics</h1>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">Real-time hardware distribution, network workstation metrics, and inventory audit reports.</p>
                </div>
            </div>

            {/* Filtered Inventory Audit Table Preview */}
            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
                <ReportsHeader
                    selectedDept={selectedDept}
                    onDeptChange={setSelectedDept}
                    departments={departments}
                    onExport={() => exportComputerSpecsXlsx(selectedDept)}
                />
                <AuditTable computers={filteredComputers} isLoading={isLoading} />
            </div>
        </div>
    );
}