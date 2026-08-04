import React, { useState, useEffect, useCallback, useMemo } from 'react';
import api from '@/lib/api';
import Button from '../ui/Button';

export default function ReportsManagement({ currentUser }) {
    const [computers, setComputers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedDept, setSelectedDept] = useState('All');

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [compRes, deptRes, empRes, prodRes] = await Promise.all([
                api.get('/api/computer-specs'),
                api.get('/api/departments'),
                api.get('/api/employees'),
                api.get('/api/products')
            ]);
            setComputers(compRes.data || []);
            setDepartments(deptRes.data || []);
            setEmployees(empRes.data || []);
            setProducts(prodRes.data || []);
        } catch (error) {
            console.error('Error loading reports data:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const filteredComputers = useMemo(() => {
        if (selectedDept === 'All') return computers;
        return computers.filter(c => {
            const dept = c.employee_department || c.department || 'Unassigned';
            return dept.toUpperCase() === selectedDept.toUpperCase();
        });
    }, [computers, selectedDept]);

    // Statistics calculations
    const totalComputers = computers.length;
    const totalAssignedPCs = computers.filter(c => c.employee_id || c.employee_name || c.username).length;
    const totalEmployees = employees.length;
    const totalDepartments = departments.length;
    const totalProducts = products.length;

    // Department Breakdown
    const deptStats = useMemo(() => {
        const counts = {};
        computers.forEach(c => {
            const dept = c.employee_department || c.department || 'Unassigned';
            counts[dept] = (counts[dept] || 0) + 1;
        });
        return Object.entries(counts).map(([name, count]) => ({
            name,
            count,
            percentage: totalComputers > 0 ? Math.round((count / totalComputers) * 100) : 0
        })).sort((a, b) => b.count - a.count);
    }, [computers, totalComputers]);

    // Recent Scan Logs (sorted by updated_at descending)
    const recentScanLogs = useMemo(() => {
        return [...computers].sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0));
    }, [computers]);

    // RAM Distribution
    const ramStats = useMemo(() => {
        const counts = { '8 GB or Less': 0, '16 GB': 0, '32 GB+': 0, 'Unspecified': 0 };
        computers.forEach(c => {
            const ramVal = c.ram_capacity || 0;
            if (ramVal === 0) counts['Unspecified']++;
            else if (ramVal <= 1) counts['8 GB or Less']++;
            else if (ramVal === 2) counts['16 GB']++;
            else counts['32 GB+']++;
        });
        return Object.entries(counts).map(([name, count]) => ({
            name,
            count,
            percentage: totalComputers > 0 ? Math.round((count / totalComputers) * 100) : 0
        }));
    }, [computers, totalComputers]);

    // Monitors Breakdown
    const monitorCount = useMemo(() => {
        let count = 0;
        computers.forEach(c => {
            const assignments = c.product_assignments || [];
            const monitors = assignments.filter(a => a.product?.type?.toLowerCase() === 'monitor');
            count += monitors.length;
        });
        return count;
    }, [computers]);

    // Export Comprehensive Inventory Audit Report CSV
    const handleExportAuditReport = () => {
        const headers = [
            'Computer Name', 'IP Address', 'MAC Address', 'User', 'Department',
            'CPU Processor', 'GPU Graphics', 'RAM Count', 'Storage Drives', 'Operating System', 'Monitor', 'Last Updated'
        ];

        const rows = filteredComputers.map(c => {
            const assignments = c.product_assignments || [];
            const monitor = assignments.find(a => a.product?.type?.toLowerCase() === 'monitor');
            return [
                c.computer_name || 'N/A',
                c.ip_address || 'N/A',
                c.mac_address || 'N/A',
                c.employee_name || c.username || 'Unassigned',
                c.employee_department || c.department || 'Unassigned',
                c.cpu_name || 'N/A',
                c.gpu_name || 'N/A',
                c.ram_capacity || 0,
                c.storage_capacity || 0,
                c.os_name || 'N/A',
                c.monitor_name || monitor?.product?.name || 'N/A',
                c.updated_at ? new Date(c.updated_at).toLocaleString() : 'N/A'
            ];
        });

        const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' +
            [headers.join(','), ...rows.map(r => r.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n');

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `inventory_audit_report_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full font-sans">
            {/* Header */}
            <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight">Reports & Asset Analytics</h1>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">Real-time hardware distribution, network workstation metrics, and inventory audit reports.</p>
                </div>
                <div className="flex items-center space-x-3">
                    <Button variant="outline" size="md" onClick={fetchData} disabled={isLoading} className="inline-flex items-center space-x-2">
                        <svg className={`w-4 h-4 text-slate-500 ${isLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        <span>{isLoading ? 'Loading...' : 'Refresh Data'}</span>
                    </Button>
                    <Button variant="primary" size="md" onClick={handleExportAuditReport} className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span>Export Full Report CSV</span>
                    </Button>
                </div>
            </div>

            {/* Key Metrics Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Scanned PCs</span>
                        <div className="text-2xl font-black text-slate-900 mt-0.5">{totalComputers}</div>
                        <span className="text-[10px] font-semibold text-emerald-600 flex items-center mt-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1" />
                            {totalAssignedPCs} Assigned ({totalComputers > 0 ? Math.round((totalAssignedPCs/totalComputers)*100) : 0}%)
                        </span>
                    </div>
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Employees</span>
                        <div className="text-2xl font-black text-slate-900 mt-0.5">{totalEmployees}</div>
                        <span className="text-[10px] font-semibold text-slate-500 block mt-1">Across {totalDepartments} Departments</span>
                    </div>
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl border border-purple-100">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hardware Products</span>
                        <div className="text-2xl font-black text-slate-900 mt-0.5">{totalProducts}</div>
                        <span className="text-[10px] font-semibold text-slate-500 block mt-1">Cataloged Components</span>
                    </div>
                    <div className="p-3 bg-cyan-50 text-cyan-600 rounded-2xl border border-cyan-100">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" /></svg>
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Monitors Logged</span>
                        <div className="text-2xl font-black text-slate-900 mt-0.5">{monitorCount}</div>
                        <span className="text-[10px] font-semibold text-amber-600 block mt-1">Monitors / Displays</span>
                    </div>
                    <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl border border-amber-100">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                    </div>
                </div>
            </div>

            {/* Department Breakdown & Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Department Workstation Distribution */}
                <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900">Department Workstations</h3>
                            <p className="text-xs text-slate-400">Distribution of computers across company departments.</p>
                        </div>
                        <span className="text-xs font-mono font-bold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg">
                            {deptStats.length} Depts
                        </span>
                    </div>

                    <div className="space-y-3 pt-1">
                        {deptStats.length === 0 ? (
                            <p className="text-xs text-slate-400 italic">No department workstation data available.</p>
                        ) : deptStats.map((item, idx) => (
                            <div key={idx} className="space-y-1">
                                <div className="flex justify-between text-xs font-bold text-slate-700">
                                    <span>{item.name}</span>
                                    <span className="font-mono text-slate-500">{item.count} PC(s) ({item.percentage}%)</span>
                                </div>
                                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                                        style={{ width: `${item.percentage}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Last Scanned Computer Specs Logs */}
                <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900">Last Scanned Computer Specs Logs</h3>
                            <p className="text-xs text-slate-400">Chronological history log of workstation inventory scans.</p>
                        </div>
                        <span className="text-xs font-mono font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg border border-emerald-200">
                            Scan Activity
                        </span>
                    </div>

                    <div className="space-y-3 pt-1 max-h-[320px] overflow-y-auto pr-1">
                        {recentScanLogs.length === 0 ? (
                            <p className="text-xs text-slate-400 italic">No scan logs available.</p>
                        ) : recentScanLogs.map((log, idx) => (
                            <div key={idx} className="bg-slate-50 border border-slate-150 rounded-2xl p-3.5 flex items-center justify-between gap-3 hover:border-indigo-200 transition-all">
                                <div className="flex items-center space-x-3 min-w-0">
                                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 shrink-0">
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex items-center space-x-2">
                                            <span className="text-xs font-bold text-slate-800 truncate">{log.computer_name || 'Workstation'}</span>
                                            <span className="text-[10px] font-mono text-indigo-600 font-bold bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 shrink-0">{log.ip_address || 'N/A'}</span>
                                        </div>
                                        <div className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">
                                            User: <span className="font-semibold text-slate-700">{log.employee_name || log.username || 'Unassigned'}</span>
                                            {log.cpu_name && <span className="ml-2 text-slate-400">({log.cpu_name})</span>}
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right shrink-0">
                                    <span className="text-[10px] font-bold text-slate-500 block font-mono">
                                        {log.updated_at ? new Date(log.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-mono">
                                        {log.updated_at ? new Date(log.updated_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : ''}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Filtered Inventory Audit Table Preview */}
            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
                    <div>
                        <h3 className="text-base font-extrabold text-slate-900">Hardware Audit Summary Table</h3>
                        <p className="text-xs text-slate-400">Detailed list of computers and assigned specifications.</p>
                    </div>

                    {/* Department Filter */}
                    <div className="flex items-center space-x-2">
                        <label className="text-xs font-bold text-slate-500 uppercase">Filter Dept:</label>
                        <select
                            value={selectedDept}
                            onChange={e => setSelectedDept(e.target.value)}
                            className="px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800 outline-none focus:ring-1 focus:ring-indigo-500/20"
                        >
                            <option value="All">All Departments</option>
                            {Array.from(new Set(departments.length > 0 ? departments.map(d => d.name) : ['Human Resources', 'IT', 'Marketing'])).map(deptName => (
                                <option key={deptName} value={deptName}>{deptName}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-100">
                                <th className="py-3.5 px-6">Workstation</th>
                                <th className="py-3.5 px-6">IP / MAC Address</th>
                                <th className="py-3.5 px-6">User & Department</th>
                                <th className="py-3.5 px-6">CPU Processor</th>
                                <th className="py-3.5 px-6">GPU Graphics</th>
                                <th className="py-3.5 px-6">Monitor / Display</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {isLoading ? (
                                <tr><td colSpan={6} className="py-10 text-center text-sm font-semibold text-slate-400">Loading audit report...</td></tr>
                            ) : filteredComputers.length === 0 ? (
                                <tr><td colSpan={6} className="py-10 text-center text-sm text-slate-400">No workstation entries match current filter.</td></tr>
                            ) : filteredComputers.map(comp => {
                                const assignments = comp.product_assignments || [];
                                const monitor = assignments.find(a => a.product?.type?.toLowerCase() === 'monitor');
                                const dept = comp.employee_department || comp.department || 'Unassigned';

                                return (
                                    <tr key={comp.id} className="hover:bg-slate-50/60 transition-colors">
                                        <td className="py-4 px-6 text-sm font-bold text-slate-800">
                                            {comp.computer_name || `PC-${comp.id}`}
                                        </td>
                                        <td className="py-4 px-6 font-mono text-xs text-slate-600">
                                            <div>{comp.ip_address || 'N/A'}</div>
                                            <div className="text-[10px] text-slate-400">{comp.mac_address}</div>
                                        </td>
                                        <td className="py-4 px-6 text-xs">
                                            <div className="font-bold text-slate-800">{comp.employee_name || comp.username || 'Unassigned'}</div>
                                            <span className="inline-block text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 mt-0.5">
                                                {dept}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6 text-xs font-semibold text-slate-700">
                                            {comp.cpu_name || <span className="text-slate-300 italic">—</span>}
                                        </td>
                                        <td className="py-4 px-6 text-xs text-slate-600">
                                            {comp.gpu_name || <span className="text-slate-300 italic">—</span>}
                                        </td>
                                        <td className="py-4 px-6 text-xs font-mono font-semibold text-slate-700">
                                            {comp.monitor_name || monitor?.product?.name || <span className="text-slate-300 italic">—</span>}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
