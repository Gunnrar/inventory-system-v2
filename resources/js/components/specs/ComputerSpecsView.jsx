import React, { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

// ─── Static mock dataset of computer specifications ──────────────────────────
const MOCK_SPECS = [
    {
        id: 1, computer_name: 'IT-WORKSTATION-01',
        uuid: 'D47A6E91-8D92-4B8A-A1C8-E9E392F835A1',
        username: 'john.doe', department: 'IT', ip_address: '192.168.10.12',
        mac_address: '00:1A:2B:3C:4D:5E', os_name: 'Windows 11 Pro',
        cpu_name: 'Intel Core i7-13700K', cpu_cores: 16, cpu_threads: 24,
        ram_capacity: 32, gpu_name: 'NVIDIA GeForce RTX 4070', storage_capacity: 1000,
        updated_at: '2026-07-20T12:00:00.000000Z',
        raw_json: { System: { HostName: 'IT-WORKSTATION-01', OS: 'Windows 11 Pro', Username: 'john.doe' }, Processor: { Model: 'Intel Core i7-13700K', Cores: 16, Logical: 24 }, Memory: { TotalGB: 32, Type: 'DDR5' }, Display: { Adapter: 'NVIDIA GeForce RTX 4070 (12GB)' }, Storage: [{ Device: 'NVMe SSD', SizeGB: 1000 }], Network: { IPv4: '192.168.10.12', MAC: '00:1A:2B:3C:4D:5E' } }
    },
    {
        id: 2, computer_name: 'MKT-MACBOOK-05',
        uuid: 'A3E4E8A5-D629-4F8A-94B8-F6E294A8E0F1',
        username: 'jane.smith', department: 'Marketing', ip_address: '192.168.10.45',
        mac_address: '00:1A:2B:3C:4D:5F', os_name: 'macOS Sequoia 15.1',
        cpu_name: 'Apple M3 Max', cpu_cores: 14, cpu_threads: 14,
        ram_capacity: 36, gpu_name: 'Apple M3 Max 30-Core GPU', storage_capacity: 1000,
        updated_at: '2026-07-20T11:52:00.000000Z',
        raw_json: { Hardware: { Model: 'MacBook Pro 16-inch', Chip: 'Apple M3 Max', Cores: 14, MemoryGB: 36 }, Graphics: 'Apple M3 Max 30-Core GPU', Storage: { SizeGB: 1000 }, Network: { IPv4: '192.168.10.45', MAC: '00:1A:2B:3C:4D:5F' }, Software: { OS: 'macOS Sequoia 15.1', User: 'jane.smith' } }
    },
    {
        id: 3, computer_name: 'ENG-LINUX-02',
        uuid: 'C37F8E45-98A1-4F2E-9C80-5C2849F17E6F',
        username: 'alex.mercer', department: 'Engineering', ip_address: '10.0.1.110',
        mac_address: '00:1A:2B:3C:4D:60', os_name: 'Ubuntu 24.04 LTS',
        cpu_name: 'AMD Ryzen 9 7900X', cpu_cores: 12, cpu_threads: 24,
        ram_capacity: 64, gpu_name: 'NVIDIA GeForce RTX 4080', storage_capacity: 2000,
        updated_at: '2026-07-20T11:15:00.000000Z',
        raw_json: { hostname: 'ENG-LINUX-02', kernel: 'Linux 6.8.0-generic', distro: 'Ubuntu 24.04 LTS', cpu: { model: 'AMD Ryzen 9 7900X', cores: 12, threads: 24 }, memory: '64GB DDR5 5600MHz', gpu: 'NVIDIA GeForce RTX 4080 (16GB)', disks: [{ path: '/dev/nvme0n1', size: '2.0TB' }], ip: '10.0.1.110', mac: '00:1A:2B:3C:4D:60' }
    },
    {
        id: 4, computer_name: 'HR-LAPTOP-03',
        uuid: 'B4E7C1A2-892A-4F8C-A3C9-5F2D49E839A2',
        username: 'sarah.connor', department: 'HR', ip_address: '192.168.10.88',
        mac_address: '00:1A:2B:3C:4D:61', os_name: 'Windows 10 Pro',
        cpu_name: 'Intel Core i5-1135G7', cpu_cores: 4, cpu_threads: 8,
        ram_capacity: 16, gpu_name: 'Intel Iris Xe Graphics', storage_capacity: 512,
        updated_at: '2026-07-20T09:30:00.000000Z',
        raw_json: { OS: 'Windows 10 Pro 22H2', User: 'sarah.connor', Host: 'HR-LAPTOP-03', CPU: 'Intel Core i5-1135G7 @ 2.40GHz', RAM: '16 GB', GPU: 'Intel Iris Xe Graphics', Storage: '512 GB NVMe', IP: '192.168.10.88' }
    },
    {
        id: 5, computer_name: 'IT-SUPPORT-02',
        uuid: 'F4A8E2B1-9D2C-4F7A-81E9-E2D4F3A8C5B3',
        username: 'miles.dyson', department: 'IT', ip_address: '192.168.10.22',
        mac_address: '00:1A:2B:3C:4D:62', os_name: 'Windows 11 Pro',
        cpu_name: 'Intel Core i5-12400', cpu_cores: 6, cpu_threads: 12,
        ram_capacity: 16, gpu_name: 'Intel UHD Graphics 730', storage_capacity: 512,
        updated_at: '2026-07-20T08:12:00.000000Z',
        raw_json: { System: 'IT-SUPPORT-02', OS: 'Windows 11 Pro', User: 'miles.dyson', Processor: 'Intel Core i5-12400', RAM: '16GB', Graphics: 'Intel UHD Graphics 730', Disk: '512GB SSD', Network: { IPv4: '192.168.10.22', MAC: '00:1A:2B:3C:4D:62' } }
    },
    {
        id: 6, computer_name: 'MKT-CREATIVE-01',
        uuid: 'E4B9C2D1-7F8A-4B2E-9C3E-A5D7C2B4E9A1',
        username: 'ellen.ripley', department: 'Marketing', ip_address: '192.168.20.101',
        mac_address: '00:1A:2B:3C:4D:63', os_name: 'Windows 11 Pro',
        cpu_name: 'AMD Ryzen 7 7800X3D', cpu_cores: 8, cpu_threads: 16,
        ram_capacity: 32, gpu_name: 'NVIDIA GeForce RTX 4070 Ti', storage_capacity: 2000,
        updated_at: '2026-07-19T17:45:00.000000Z',
        raw_json: { OS: 'Windows 11 Pro', User: 'ellen.ripley', PC_Name: 'MKT-CREATIVE-01', CPU: 'AMD Ryzen 7 7800X3D 8-Core', RAM: '32 GB DDR5', Graphics: 'NVIDIA GeForce RTX 4070 Ti', SSD: '2.0 TB NVMe', IP: '192.168.20.101' }
    },
    {
        id: 7, computer_name: 'SALES-TABLET-01',
        uuid: 'C4A9D3B2-8E7C-4A2D-9B3E-5C2D4E3A8F9B',
        username: 'thomas.anderson', department: 'Sales', ip_address: '10.0.1.150',
        mac_address: '00:1A:2B:3C:4D:64', os_name: 'Windows 11 Home',
        cpu_name: 'Intel Core i3-1215U', cpu_cores: 6, cpu_threads: 8,
        ram_capacity: 8, gpu_name: 'Intel UHD Graphics', storage_capacity: 256,
        updated_at: '2026-07-17T10:00:00.000000Z',
        raw_json: { hostname: 'SALES-TABLET-01', user: 'thomas.anderson', OS: 'Windows 11 Home', CPU: 'Intel Core i3-1215U', RAM: '8GB', GPU: 'Intel UHD Graphics', Disk: '256GB SSD', IP: '10.0.1.150' }
    }
];

export default function ComputerSpecsView() {
    const [specs, setSpecs] = useState(MOCK_SPECS);
    const [isLoading, setIsLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');
    const [selectedSpec, setSelectedSpec] = useState(null);
    const [sortBy, setSortBy] = useState('updated_at');
    const [sortOrder, setSortOrder] = useState('desc');
    const [showRawJson, setShowRawJson] = useState(false);
    const [showSpecModal, setShowSpecModal] = useState(false);
    const [isScanModalOpen, setIsScanModalOpen] = useState(false);
    const [scanModalTitle, setScanModalTitle] = useState('Scan Results');
    const [scanType, setScanType] = useState('arp');
    const [isScanLoading, setIsScanLoading] = useState(false);
    const [scanOutput, setScanOutput] = useState('');
    const [scanError, setScanError] = useState('');
    const [scanRanAt, setScanRanAt] = useState('');
    const [scanSource, setScanSource] = useState('');

    const handleRefresh = () => {
        setIsLoading(true);
        setSearch('');
        setDeptFilter('All');
        setSortBy('updated_at');
        setSortOrder('desc');
        setSelectedSpec(null);
        setTimeout(() => { setSpecs(MOCK_SPECS); setIsLoading(false); }, 900);
    };

    const handleExport = () => {
        const columns = ['IP Address', 'Computer Name', 'User', 'Department', 'CPU Name', 'CPU Cores', 'CPU Threads', 'RAM (GB)', 'GPU', 'Storage (GB)', 'UUID', 'Last Updated'];
        const rows = specs.map(s => [s.ip_address, s.computer_name, s.username, s.department, s.cpu_name, s.cpu_cores, s.cpu_threads, s.ram_capacity, s.gpu_name, s.storage_capacity, s.uuid, new Date(s.updated_at).toLocaleString()]);
        const csv = 'data:text/csv;charset=utf-8,\uFEFF' + [columns.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
        const a = document.createElement('a');
        a.setAttribute('href', encodeURI(csv));
        a.setAttribute('download', 'computer_specifications.csv');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const handleArp = async () => {
        setScanModalTitle('ARP Table');
        setScanType('arp');
        setIsScanModalOpen(true);
        setIsScanLoading(true);
        setScanError('');
        setScanOutput('');
        setScanSource('');

        try {
            const response = await fetch('/api/arp');
            const data = await response.json();

            if (!response.ok) throw new Error(data.message || 'Unable to retrieve the ARP table.');

            const formattedOutput = typeof data.output === 'string'
                ? data.output
                : JSON.stringify(data.output || data.entries || data, null, 2);

            setScanOutput(formattedOutput || 'No ARP entries found.');
            setScanRanAt(data.ran_at || data.scanned_at || '');
            setScanSource(data.source || '');
        } catch (error) {
            setScanError(error.message || 'Unable to retrieve the ARP table.');
        } finally {
            setIsScanLoading(false);
        }
    };

    const handleComputerSpecs = async () => {
        setScanModalTitle('Computer Specifications Output');
        setScanType('specs');
        setIsScanModalOpen(true);
        setIsScanLoading(true);
        setScanError('');
        setScanOutput('');
        setScanSource('');

        try {
            const response = await fetch('/api/computer/specs');
            const data = await response.json();

            if (!response.ok) throw new Error(data.message || 'Unable to retrieve computer specifications.');

            const payload = data.data || data;
            setScanOutput(JSON.stringify(payload, null, 2));
            setScanRanAt(data.scanned_at || data.timestamp || '');
            setScanSource(data.source || '');
        } catch (error) {
            setScanError(error.message || 'Unable to retrieve computer specifications.');
        } finally {
            setIsScanLoading(false);
        }
    };

    const handleSort = (field) => {
        if (sortBy === field) setSortOrder(o => o === 'asc' ? 'desc' : 'asc');
        else { setSortBy(field); setSortOrder('asc'); }
    };

    const handleViewSpec = (spec) => {
        setSelectedSpec(spec);
        setShowRawJson(false);
        setShowSpecModal(true);
    };

    const handleCloseSpec = () => {
        setSelectedSpec(null);
        setShowRawJson(false);
        setShowSpecModal(false);
    };

    const filteredSpecs = specs.filter(s => {
        const q = search.toLowerCase();
        const matchSearch = [s.ip_address, s.computer_name, s.username, s.os_name, s.cpu_name, s.gpu_name].some(v => v && v.toLowerCase().includes(q));
        const dept = s.department || 'Other';
        const matchDept = deptFilter === 'All' || (deptFilter === 'IT' ? dept.toUpperCase() === 'IT' : deptFilter === 'Marketing' ? dept.toLowerCase() === 'marketing' : dept.toUpperCase() !== 'IT' && dept.toLowerCase() !== 'marketing');
        return matchSearch && matchDept;
    });

    const sortedSpecs = [...filteredSpecs].sort((a, b) => {
        let va = a[sortBy] ?? '', vb = b[sortBy] ?? '';
        if (typeof va === 'string') va = va.toLowerCase();
        if (typeof vb === 'string') vb = vb.toLowerCase();
        return va < vb ? (sortOrder === 'asc' ? -1 : 1) : va > vb ? (sortOrder === 'asc' ? 1 : -1) : 0;
    });

    return (
        <>
            <header className="flex items-center justify-between pb-4 border-b border-slate-200/80">
                <div>
                    <h2 className="text-2xl font-black tracking-tight text-slate-900">Computer Specifications</h2>
                    <span className="text-xs text-slate-500 font-medium">Golden Arrow Solution Inc. (Preview Mode)</span>
                </div>
                <div className="flex items-center space-x-3">
                    <Button variant="outline" size="md" onClick={handleArp} className="inline-flex items-center space-x-2">
                        <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
                        </svg>
                        <span>Scan ARP</span>
                    </Button>
                    <Button variant="outline" size="md" onClick={handleComputerSpecs} className="inline-flex items-center space-x-2">
                        <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                        </svg>
                        <span>Get Computer Specs</span>
                    </Button>
                    <Button
                        variant="outline"
                        size="md"
                        onClick={handleRefresh}
                        disabled={isLoading}
                        className="inline-flex items-center space-x-2"
                    >
                        {isLoading ? (
                            <svg className="w-4 h-4 animate-spin text-indigo-500" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                        ) : (
                            <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                            </svg>
                        )}
                        <span>{isLoading ? 'Refreshing...' : 'Refresh'}</span>
                    </Button>
                    <Button
                        variant="primary"
                        size="md"
                        onClick={handleExport}
                        className="inline-flex items-center space-x-2"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        <span>Export CSV</span>
                    </Button>
                </div>
            </header>

            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
                {/* Toolbar */}
                <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4 flex-grow max-w-4xl">
                        {/* Search */}
                        <div className="relative flex-grow">
                            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </span>
                            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                                placeholder="Search by IP, name, user, CPU, GPU..."
                                className="block w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl text-sm placeholder-slate-400 font-medium transition-all outline-none" />
                        </div>
                        {/* Dept filter pills */}
                        <div className="flex items-center bg-slate-100/80 p-1.5 rounded-2xl self-start lg:self-auto border border-slate-200/60">
                            {['All', 'IT', 'Marketing', 'Other'].map(d => (
                                <button key={d} onClick={() => setDeptFilter(d)}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${deptFilter === d ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                                    {d === 'All' ? 'All Departments' : d}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="text-right text-xs font-bold text-slate-400 tracking-wide font-mono uppercase">
                        Showing {sortedSpecs.length} of {specs.length} IPs
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/30 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-100">
                                {[['ip_address', 'IP Address'], ['computer_name', 'Computer Name'], ['username', 'User & Dept'], ['updated_at', 'Last Updated']].map(([field, label]) => (
                                    <th key={field} onClick={() => handleSort(field)}
                                        className={`py-4 px-6 cursor-pointer hover:text-slate-700 transition-colors ${field === 'updated_at' ? 'text-right' : ''}`}>
                                        <div className={`flex items-center space-x-1.5 ${field === 'updated_at' ? 'justify-end' : ''}`}>
                                            <span>{label}</span>
                                            {sortBy === field && <span className="text-indigo-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>}
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {isLoading ? (
                                <tr><td colSpan="4" className="py-16 text-center">
                                    <div className="flex flex-col items-center space-y-3">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
                                        <span className="text-sm font-semibold text-slate-500">Refreshing network specs...</span>
                                    </div>
                                </td></tr>
                            ) : sortedSpecs.length === 0 ? (
                                <tr><td colSpan="4" className="py-16 text-center">
                                    <div className="flex flex-col items-center space-y-2 text-slate-400">
                                        <svg className="w-12 h-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <h4 className="text-sm font-bold text-slate-700">No matches found</h4>
                                    </div>
                                </td></tr>
                            ) : sortedSpecs.map(spec => {
                                const dept = spec.department || 'Other';
                                let deptColor = 'bg-slate-50 text-slate-600 border-slate-200';
                                if (dept.toUpperCase() === 'IT') deptColor = 'bg-teal-50 text-teal-700 border-teal-200';
                                else if (dept.toLowerCase() === 'marketing') deptColor = 'bg-pink-50 text-pink-700 border-pink-200';

                                return (
                                    <tr key={spec.id} onClick={() => handleViewSpec(spec)}
                                        className="group hover:bg-slate-50/80 cursor-pointer transition-colors">
                                        <td className="py-4 px-6">
                                            <div className="flex items-center space-x-2.5">
                                                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 group-hover:scale-125 transition-transform" />
                                                <span className="font-mono text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{spec.ip_address || 'N/A'}</span>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6">
                                            <div className="text-sm font-bold text-slate-700 group-hover:text-slate-900">{spec.computer_name}</div>
                                        </td>
                                        <td className="py-4 px-6">
                                            <div className="flex items-center space-x-2.5">
                                                <div className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[10px] font-bold text-indigo-600 uppercase">
                                                    {(spec.username || 'U').substring(0, 2)}
                                                </div>
                                                <div>
                                                    <div className="text-sm font-semibold text-slate-700">{spec.username || 'Unknown'}</div>
                                                    <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded border mt-0.5 ${deptColor}`}>{dept}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6 text-right">
                                            <div className="text-xs font-semibold text-slate-600 font-mono">
                                                {spec.updated_at ? new Date(spec.updated_at).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' }) : 'N/A'}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Spec detail modal using Modal component */}
            <Modal
                isOpen={showSpecModal}
                onClose={handleCloseSpec}
                title={selectedSpec ? selectedSpec.computer_name : 'Spec Details'}
                size="xl"
            >
                {selectedSpec && (
                    <div className="space-y-6">
                        {/* Tabs */}
                        <div className="flex space-x-4 border-b border-slate-100 pb-2">
                            {[['Specifications', false], ['Raw JSON', true]].map(([label, isRaw]) => (
                                <button key={label} onClick={() => setShowRawJson(isRaw)}
                                    className={`py-2 text-sm font-semibold border-b-2 transition-all cursor-pointer ${showRawJson === isRaw ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                                    {label}
                                </button>
                            ))}
                        </div>

                        {!showRawJson ? (
                            <>
                                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60">
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Ownership & Identifiers</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Username</span>
                                            <span className="text-sm font-bold text-slate-800 flex items-center space-x-1.5 mt-0.5">
                                                <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                                <span>{selectedSpec.username || 'N/A'}</span>
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Department</span>
                                            <span className="text-sm font-bold text-slate-800 block mt-0.5">{selectedSpec.department || 'Other'}</span>
                                        </div>
                                        <div className="md:col-span-2">
                                            <span className="text-[10px] text-slate-400 font-bold uppercase block">UUID</span>
                                            <span className="text-xs font-mono text-slate-600 block mt-0.5 bg-white p-2 rounded-lg border border-slate-150 overflow-x-auto">{selectedSpec.uuid || 'N/A'}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Hardware Configuration</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {[
                                            { label: 'Processor (CPU)', value: `${selectedSpec.cpu_name || 'N/A'} — ${selectedSpec.cpu_cores}C / ${selectedSpec.cpu_threads}T`, icon: 'M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z', color: 'bg-indigo-50 text-indigo-600' },
                                            { label: 'Memory (RAM)', value: selectedSpec.ram_capacity ? `${selectedSpec.ram_capacity} GB` : 'N/A', icon: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4', color: 'bg-cyan-50 text-cyan-600' },
                                            { label: 'Graphics (GPU)', value: selectedSpec.gpu_name || 'N/A', icon: 'M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z', color: 'bg-purple-50 text-purple-600' },
                                            { label: 'Storage', value: selectedSpec.storage_capacity ? `${selectedSpec.storage_capacity} GB` : 'N/A', icon: 'M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4', color: 'bg-emerald-50 text-emerald-600' },
                                        ].map(({ label, value, icon, color }) => (
                                            <div key={label} className="border border-slate-150 hover:border-slate-250 rounded-2xl p-4 flex items-start space-x-3.5 transition-all">
                                                <div className={`p-2.5 rounded-xl shrink-0 ${color}`}>
                                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} /></svg>
                                                </div>
                                                <div>
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{label}</span>
                                                    <h4 className="text-sm font-extrabold text-slate-800 mt-0.5">{value}</h4>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-col">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2 block">JSON Source Payload</span>
                                <pre className="bg-slate-900 text-cyan-400 text-xs p-4 rounded-2xl overflow-auto font-mono max-h-[500px] leading-relaxed border border-slate-950 shadow-inner">
                                    {JSON.stringify(selectedSpec.raw_json || selectedSpec, null, 2)}
                                </pre>
                            </div>
                        )}

                        <div className="text-right text-[10px] text-slate-400 font-mono border-t border-slate-100 pt-4">
                            Last Checkin: {selectedSpec.updated_at ? new Date(selectedSpec.updated_at).toLocaleString() : 'N/A'}
                        </div>
                    </div>
                )}
            </Modal>

            <Modal isOpen={isScanModalOpen} onClose={() => setIsScanModalOpen(false)} title={scanModalTitle}>
                <div className="space-y-4">
                    <p className="text-sm text-slate-600">
                        {scanType === 'arp'
                            ? <>Results from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">arp -a</code> scanner service.</>
                            : <>Results from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">Get-ComputerSpecs.ps1</code> scanner service.</>
                        }
                    </p>
                    {isScanLoading ? (
                        <div className="flex items-center justify-center gap-3 py-12 text-sm font-semibold text-slate-500">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-b-indigo-600" />
                            {scanType === 'arp' ? 'Running ARP scan...' : 'Gathering computer specifications...'}
                        </div>
                    ) : scanError ? (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">{scanError}</div>
                    ) : (
                        <>
                            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-6 text-cyan-400">{scanOutput}</pre>
                            <div className="flex justify-between items-center text-[11px] font-medium text-slate-400">
                                {scanSource && <span>Source: <code className="font-mono text-slate-600 uppercase">{scanSource}</code></span>}
                                {scanRanAt && <span>Retrieved {new Date(scanRanAt).toLocaleString()}</span>}
                            </div>
                        </>
                    )}
                    <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={() => setIsScanModalOpen(false)}>Close</Button>
                        <Button onClick={scanType === 'arp' ? handleArp : handleComputerSpecs} isLoading={isScanLoading}>Run again</Button>
                    </div>
                </div>
            </Modal>
        </>
    );
}
