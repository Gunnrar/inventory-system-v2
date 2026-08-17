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



    // Hardware Products Breakdown Per Type (Excludes BIOS and OS)
    const productTypeStats = useMemo(() => {
        const counts = {};
        const assignments = {};
        const excludedTypes = ['BIOS', 'OS', 'OPERATING SYSTEM', 'OPERATING_SYSTEM'];

        products.forEach(p => {
            const typeName = (p.type || 'Other').toUpperCase();
            if (excludedTypes.includes(typeName)) return;
            counts[typeName] = (counts[typeName] || 0) + 1;
            assignments[typeName] = (assignments[typeName] || 0) + (p.product_assignments_count || 0);
        });

        const coreTypes = ['MONITOR', 'STORAGE', 'RAM', 'GPU', 'CPU', 'MOTHERBOARD'];
        const allTypes = Array.from(new Set([...coreTypes, ...Object.keys(counts)]))
            .filter(type => !excludedTypes.includes(type.toUpperCase()))
            .sort();

        return allTypes.map(type => {
            const count = counts[type] || 0;
            const assigned = assignments[type] || 0;
            return {
                type: type.charAt(0) + type.slice(1).toLowerCase(),
                modelCount: count,
                assignedUnits: assigned,
                percentage: totalProducts > 0 ? Math.round((count / totalProducts) * 100) : 0,
            };
        });
    }, [products, totalProducts]);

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
        link.setAttribute('download', `inventory_audit_report_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

    };

    const handleExport = async () => {
        try {

            const params = {};
            if (selectedDept && selectedDept !== 'All') {
                params.department = selectedDept;
            }
            const response = await api.get('/api/computer-specs/export', {
                params,
                responseType: 'blob',
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const a = document.createElement('a');
            a.href = url;

            const contentDisposition = response.headers['content-disposition'];
            let filename = 'computer_specifications.xlsx';
            if (contentDisposition) {
                const match = contentDisposition.match(/filename="?([^"]+)"?/);
                if (match) {
                    filename = match[1];
                }
            }

            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Export failed:', error);
        }
    };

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

                        <Button
                            variant="primary"
                            size="md"
                            onClick={handleExport}
                            className="inline-flex items-center space-x-2"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            <span>Export XLSX</span>
                        </Button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-100">
                                <th className="py-3.5 px-5">Workstation</th>
                                <th className="py-3.5 px-5">IP / MAC Address</th>
                                <th className="py-3.5 px-5">User & Dept</th>
                                <th className="py-3.5 px-5">CPU</th>
                                <th className="py-3.5 px-5">Motherboard</th>
                                <th className="py-3.5 px-5">GPU</th>
                                <th className="py-3.5 px-5">RAM</th>
                                <th className="py-3.5 px-5">Storage</th>
                                <th className="py-3.5 px-5">Monitor</th>
                                <th className="py-3.5 px-5">Last Updated</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {isLoading ? (
                                <tr><td colSpan={11} className="py-10 text-center text-sm font-semibold text-slate-400">Loading audit report...</td></tr>
                            ) : filteredComputers.length === 0 ? (
                                <tr><td colSpan={11} className="py-10 text-center text-sm text-slate-400">No workstation entries match current filter.</td></tr>
                            ) : filteredComputers.map(comp => {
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

                                const renderMulti = (list) => {
                                    if (list.length === 0) {
                                        return <span className="text-slate-300 italic">—</span>;
                                    }
                                    return (
                                        <div>
                                            <span className="inline-block text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 mb-1">
                                                {list.length}x
                                            </span>
                                            <div className="text-slate-700 break-words">{joinNames(list)}</div>
                                        </div>
                                    );
                                };

                                return (
                                    <tr key={comp.id} className="hover:bg-slate-50/60 transition-colors align-top">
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
                                            {cpu?.product?.name || <span className="text-slate-300 italic">—</span>}
                                        </td>
                                        <td className="py-4 px-5 text-xs font-medium break-words">
                                            {motherboard?.product?.name || <span className="text-slate-300 italic">—</span>}
                                        </td>
                                        <td className="py-4 px-5 text-xs font-medium">
                                            {renderMulti(gpu)}
                                        </td>
                                        <td className="py-4 px-5 text-xs font-medium">
                                            {renderMulti(ram)}
                                        </td>
                                        <td className="py-4 px-5 text-xs font-medium">
                                            {renderMulti(storage)}
                                        </td>
                                        <td className="py-4 px-5 text-xs font-medium">
                                            {renderMulti(monitor)}
                                        </td>
                                        <td className="py-4 px-5 text-xs font-medium break-words">
                                            {bios?.product?.name || <span className="text-slate-300 italic">—</span>}
                                        </td>
                                        <td className="py-4 px-5 text-[11px] text-slate-500 break-words">
                                            {comp.updated_at ? new Date(comp.updated_at).toLocaleString() : '—'}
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
