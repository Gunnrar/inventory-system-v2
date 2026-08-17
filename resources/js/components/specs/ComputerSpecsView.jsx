import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import api from '@/lib/api';
import { hasPermission } from '@/lib/permissions';
import RoutedSubnetSettingsModal from './RoutedSubnetSettingsModal';
import { Loader2 } from 'lucide-react';

export default function ComputerSpecsView({ currentUser }) {
    const isITAdmin = !currentUser?.role || currentUser.role === 'IT Administrator';
    const [specs, setSpecs] = useState([]);
    const [departmentsList, setDepartmentsList] = useState([]);
    const [employeesList, setEmployeesList] = useState([]);
    const [showEmployeeSuggestions, setShowEmployeeSuggestions] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');
    const [selectedSpec, setSelectedSpec] = useState(null);
    const [editForm, setEditForm] = useState({ computer_name: '', username: '', department: '' });
    const [isSavingEdit, setIsSavingEdit] = useState(false);
    const [editError, setEditError] = useState('');
    const [sortBy, setSortBy] = useState('updated_at');
    const [sortOrder, setSortOrder] = useState('desc');
    const [userSorted, setUserSorted] = useState(false);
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
    const [showRemoteForm, setShowRemoteForm] = useState(false);
    const [isRoutedSubnetsModalOpen, setIsRoutedSubnetsModalOpen] = useState(false);

    const [remoteForm, setRemoteForm] = useState({ ip: '', username: '', password: '' });
    const [isRemoteScanning, setIsRemoteScanning] = useState(false);
    const [remoteScanError, setRemoteScanError] = useState('');
    const [isPolling, setIsPolling] = useState(false);
    const [arpEntries, setArpEntries] = useState([]);
    const [isScanningSubnet, setIsScanningSubnet] = useState(false);
    const [subnetScanStatus, setSubnetScanStatus] = useState('');

    const fetchSpecs = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await api.get('/api/computer-specs');
            setSpecs(response.data);
        } catch (error) {
            console.error('Error fetching computer specs:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Silent version — updates table data without triggering the loading spinner
    const silentFetchSpecs = useCallback(async () => {
        try {
            const response = await api.get('/api/computer-specs');
            setSpecs(response.data);
        } catch (error) {
            console.error('Error fetching computer specs:', error);
        }
    }, []);

    const fetchDepartments = useCallback(async () => {
        try {
            const response = await api.get('/api/departments');
            setDepartmentsList(response.data);
        } catch (e) {
            console.error(e);
        }
    }, []);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await api.get('/api/employees');
            setEmployeesList(response.data);
        } catch (e) {
            console.error(e);
        }
    }, []);

    const employeeSuggestions = useMemo(() => {
        const query = editForm.username ? editForm.username.trim().toLowerCase() : '';
        if (!query) return employeesList;
        return employeesList.filter(e =>
            e.name.toLowerCase().includes(query) ||
            (e.department?.name && e.department.name.toLowerCase().includes(query))
        );
    }, [employeesList, editForm.username]);

    const filteredEmployees = useMemo(() => {
        if (!editForm.department) return employeesList;
        return employeesList.filter(emp => emp.department?.name === editForm.department);
    }, [employeesList, editForm.department]);

    useEffect(() => {
        fetchSpecs();
        fetchDepartments();
        fetchEmployees();
    }, [fetchSpecs, fetchDepartments, fetchEmployees]);

    // Poll pending job count only while a scan is in progress.
    // Stops automatically once the queue drains to zero.
    const prevPendingRef = useRef(null);
    useEffect(() => {
        if (!isPolling) return;

        const intervalId = setInterval(async () => {
            try {
                const res = await api.get('/api/jobs/pending');
                const current = res.data.pending ?? 0;
                if (prevPendingRef.current !== null && current < prevPendingRef.current) {
                    silentFetchSpecs();
                }
                prevPendingRef.current = current;

                // Stop polling once the queue is empty
                if (current === 0) {
                    setIsPolling(false);
                }
            } catch { /* ignore */ }
        }, 2000);
        return () => clearInterval(intervalId);
    }, [isPolling, silentFetchSpecs]);

    const handleRefresh = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setIsLoading(true);
        try {
            await Promise.all([fetchSpecs(), fetchDepartments()]);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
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

    const handleArp = async () => {
        setScanModalTitle('ARP Table');
        setScanType('arp');
        setIsScanModalOpen(true);
        setIsScanLoading(true);
        setScanError('');
        setScanOutput('');
        setScanSource('');
        // Reset ARP entries so the online/offline dots show as unknown
        // (light gray) while a new scan is in progress
        setArpEntries([]);

        try {
            const response = await api.get('/api/arp');
            const data = response.data;

            let formattedOutput = '';
            if (Array.isArray(data.entries) && data.entries.length > 0) {
                const indent = ' '.repeat(4);
                const innerIndent = ' '.repeat(8);
                const items = data.entries.map((entry, index) => {
                    return `${indent}[${index}] => Array\n${indent}(\n` +
                        Object.entries(entry).map(([key, val]) => `${innerIndent}[${key}] => ${val}`).join('\n') +
                        `\n${indent})`;
                }).join('\n\n');
                formattedOutput = `Array\n(\n${items}\n)`;
            } else if (typeof data.output === 'string') {
                formattedOutput = data.output;
            } else {
                formattedOutput = JSON.stringify(data.output || data.entries || data, null, 2);
            }

            setScanOutput(formattedOutput || 'No ARP entries found.');
            setScanRanAt(data.ran_at || data.scanned_at || '');
            setScanSource(data.source || '');

            // Store ARP entries for online/offline indicator
            setArpEntries(data.entries || []);

            // Silently refresh the table immediately, then poll while background scan jobs complete
            await silentFetchSpecs();
            prevPendingRef.current = null;
            setIsPolling(true);
        } catch (error) {
            const message = error.response?.data?.message || error.message || 'Unable to retrieve the ARP table.';
            setScanError(message);
        } finally {
            setIsScanLoading(false);
        }
    };

    const handleComputerSpecs = () => {
        //hardcoded cause im lazy
        setRemoteForm({ ip: '192.168.150.', username: 'IT ADMIN', password: 'golden12345@' });
        setRemoteScanError('');
        setShowRemoteForm(true);
    };

    const handleRemoteScanSubmit = async () => {
        const { ip, username, password } = remoteForm;
        if (!ip || !username || !password) {
            setRemoteScanError('Please fill in all fields: IP Address, Username, and Password.');
            return;
        }

        setIsRemoteScanning(true);
        setRemoteScanError('');
        setScanModalTitle('Remote Computer Specs');
        setScanType('specs');
        setScanOutput('');
        setScanError('');
        setScanSource('');
        setScanRanAt('');
        setShowRemoteForm(false);
        setIsScanModalOpen(true);
        setIsScanLoading(true);

        try {
            const response = await api.post('/api/computer-specs/remote', { ip, username, password });
            const data = response.data;

            setScanOutput(JSON.stringify(data.inventory || data, null, 2));
            setScanRanAt(data.scanned_at || data.timestamp || '');
            setScanSource(data.target_ip || ip);

            // Refresh specs dashboard table to include the newly scanned spec
            await fetchSpecs();
        } catch (error) {
            const message = error.response?.data?.message || error.message || 'Unable to scan remote computer.';
            setScanError(message);
        } finally {
            setIsScanLoading(false);
            setIsRemoteScanning(false);
        }
    };

    const handleSort = (field) => {
        setUserSorted(true);
        if (sortBy === field) setSortOrder(o => o === 'asc' ? 'desc' : 'asc');
        else { setSortBy(field); setSortOrder('asc'); }
    };

    const handleViewSpec = (spec) => {
        fetchDepartments();
        fetchEmployees();
        setSelectedSpec(spec);
        setEditForm({
            computer_name: spec.computer_name || '',
            username: spec.employee_name || spec.username || '',
            department: spec.employee_department || spec.department || '',
        });
        setEditError('');
        setShowEmployeeSuggestions(false);
        setShowRawJson(false);
        setShowSpecModal(true);
    };

    const handleCloseSpec = () => {
        setSelectedSpec(null);
        setShowRawJson(false);
        setShowSpecModal(false);
    };

    const handleSaveEdit = async () => {
        if (!selectedSpec) return;
        setIsSavingEdit(true);
        setEditError('');
        try {
            const response = await api.put(`/api/computer-specs/${selectedSpec.id}`, editForm);
            setSelectedSpec(response.data);
            await Promise.all([fetchSpecs(), fetchEmployees()]);
        } catch (error) {
            console.error('Error updating spec:', error);
            const message = error.response?.data?.message || 'Failed to update computer specification. Please try again.';
            setEditError(message);
        } finally {
            setIsSavingEdit(false);
        }
    };

    const handleClearAll = async () => {
        if (!window.confirm('Are you sure you want to clear all computer specifications from the dashboard list?')) {
            return;
        }

        try {
            await api.delete('/api/computer-specs');
            setSpecs([]);
        } catch (error) {
            console.error('Error clearing computer specs:', error);
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return 'N/A';
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return dateStr;
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        } catch (e) {
            return dateStr;
        }
    };

    const filteredSpecs = specs.filter(s => {
        const q = search.toLowerCase();
        const matchSearch = [s.ip_address, s.mac_address, s.computer_name, s.employee_name, s.username, s.os_name, s.cpu_name, s.gpu_name].some(v => v && v.toLowerCase().includes(q));
        const dept = s.employee_department || s.department || 'Unassigned';
        const matchDept = deptFilter === 'All' || dept.toUpperCase() === deptFilter.toUpperCase();
        return matchSearch && matchDept;
    });

    const isScanned = (s) => s.scan_status === 'scanned';

    // Normalize MAC addresses for comparison: lowercase + standardize
    // separator to colons so dash/colon and case differences don't cause
    // false negatives when matching ARP entries against computer specs.
    const normalizeMac = (mac) => (mac || '').toLowerCase().replace(/-/g, ':');

    const isOnline = (spec) => {
        // No ARP scan has been run in this browser session (e.g. after a
        // page refresh).  Fall back to the persisted scan_status so the
        // online/offline indicator preserves the last known state instead
        // of resetting to the default offline/gray every time the page
        // loads.  Only an actual scan should change the indicator.
        if (arpEntries.length === 0) {
            if (spec.scan_status === 'scanned') return true;
            if (spec.scan_status === 'failed') return false;
            return null; // pending or never scanned → unknown
        }

        const specMac = normalizeMac(spec.mac_address);
        const specIp = (spec.ip_address || '').trim();
        return arpEntries.some(e => {
            // Match by normalized MAC address (primary) — handles case/format
            const arpMac = normalizeMac(e.mac_address);
            if (specMac && arpMac && specMac === arpMac) return true;
            // Fall back to IP address match — needed for routed-subnet entries
            // where MAC resolution via nbtstat may have failed or returned a
            // different adapter's MAC than the WMI scan discovered.
            const arpIp = (e.ip_address || '').trim();
            if (specIp && arpIp && specIp === arpIp) return true;
            return false;
        });
    };

    const sortedSpecs = [...filteredSpecs].sort((a, b) => {
        // Default view: successfully scanned machines grouped at top, most recent first.
        // Once the user clicks a column header, fall back to normal full-list sorting.
        if (!userSorted) {
            const aScanned = isScanned(a) ? 1 : 0;
            const bScanned = isScanned(b) ? 1 : 0;
            if (aScanned !== bScanned) return bScanned - aScanned;
            return new Date(b.updated_at) - new Date(a.updated_at);
        }

        let va = a[sortBy] ?? '', vb = b[sortBy] ?? '';
        if (typeof va === 'string') va = va.toLowerCase();
        if (typeof vb === 'string') vb = vb.toLowerCase();
        return va < vb ? (sortOrder === 'asc' ? -1 : 1) : va > vb ? (sortOrder === 'asc' ? 1 : -1) : 0;
    });

    return (
        <>
            <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full font-sans">
                {/* Scan Status Banner */}
                {isScanningSubnet && (
                    <div className="flex items-center gap-3 bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-2xl px-4 py-3 shadow-sm">
                        <Loader2 className="w-5 h-5 text-indigo-600 animate-spin flex-shrink-0" />
                        <div className="flex-1">
                            <p className="text-sm font-semibold text-indigo-900">{subnetScanStatus || 'Subnet Scan in Progress'}</p>
                            <p className="text-xs text-indigo-700 mt-0.5">Scanning devices in the network...</p>
                        </div>
                    </div>
                )}

                <header className="sticky top-4 z-30 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl md:rounded-3xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all">
                    <div>
                        <h2 className="text-2xl font-black tracking-tight text-slate-900">Computer Specifications</h2>
                        <span className="text-xs text-slate-500 font-medium">Golden Arrow Solution Inc. (Inventory Dashboard)</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {hasPermission(currentUser, 'specs', 'edit') && (
                            <Button variant="outline" size="md" onClick={() => setIsRoutedSubnetsModalOpen(true)} className="inline-flex items-center space-x-2">
                                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                                <span>Manage Subnets</span>
                            </Button>
                        )}
                        <Button variant="outline" size="md" onClick={handleArp} className="inline-flex items-center space-x-2">
                            <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
                            </svg>
                            <span>Full Scan</span>
                        </Button>
                        <Button variant="outline" size="md" onClick={handleComputerSpecs} className="inline-flex items-center space-x-2">
                            <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                            </svg>
                            <span>Get Specs</span>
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
                        {isITAdmin && (
                            <button
                                type="button"
                                onClick={handleClearAll}
                                disabled={specs.length === 0}
                                className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Clear all computer specifications"
                            >
                                <svg className="w-4 h-4 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span>Clear List</span>
                            </button>
                        )}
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

                <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden transition-colors duration-300">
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
                                    placeholder="Search by IP, MAC, name, user, CPU, GPU..."
                                    className="block w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl text-sm placeholder-slate-400 font-medium transition-all outline-none text-slate-800" />
                            </div>
                            {/* Dept filter pills */}
                            <div className="relative">
                                <select
                                    value={deptFilter}
                                    onChange={e => setDeptFilter(e.target.value)}
                                    className="appearance-none bg-slate-100/80 border border-slate-200/60 rounded-xl pl-4 pr-9 py-2.5 text-xs font-bold text-slate-700 cursor-pointer outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20"
                                >
                                    <option value="All">All Departments</option>
                                    {departmentsList.map(d => (
                                        <option key={d.name} value={d.name}>{d.name}</option>
                                    ))}
                                </select>
                                <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        </div>
                        <div className="text-right text-xs font-bold text-slate-400 tracking-wide font-mono uppercase">
                            Showing {sortedSpecs.length} of {specs.length} IPs
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto max-h-[calc(100vh-280px)] overflow-y-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/80 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-100 sticky top-0 bg-slate-50 z-10">
                                    {[
                                        ['ip_address', 'IP Address'],
                                        ['mac_address', 'MAC Address'],
                                        ['computer_name', 'Computer Name'],
                                        ['username', 'User & Dept'],
                                        ['cpu_name', 'Scanned'],
                                        ['updated_at', 'Last Updated']
                                    ].map(([field, label]) => (
                                        <th key={field} onClick={() => field !== 'cpu_name' ? handleSort(field) : null}
                                            className={`py-4 px-6 ${field !== 'cpu_name' ? 'cursor-pointer hover:text-slate-700' : ''} transition-colors ${field === 'updated_at' ? 'text-right' : ''} ${field === 'cpu_name' ? 'text-center' : ''}`}>
                                            <div className={`flex items-center space-x-1.5 ${field === 'updated_at' ? 'justify-end' : ''} ${field === 'cpu_name' ? 'justify-center' : ''}`}>
                                                <span>{label}</span>
                                                {field === 'cpu_name' && isPolling && (
                                                    <Loader2 className="w-4 h-4 text-indigo-600 animate-spin flex-shrink-0" />
                                                )}
                                                {sortBy === field && field !== 'cpu_name' && <span className="text-indigo-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>}
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {isLoading ? (
                                    <tr><td colSpan="6" className="py-16 text-center">
                                        <div className="flex flex-col items-center space-y-3">
                                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
                                            <span className="text-sm font-semibold text-slate-500">Refreshing network specs...</span>
                                        </div>
                                    </td></tr>
                                ) : sortedSpecs.length === 0 ? (
                                    <tr><td colSpan="6" className="py-16 text-center">
                                        <div className="flex flex-col items-center space-y-2 text-slate-400">
                                            <svg className="w-12 h-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <h4 className="text-sm font-bold text-slate-700">No matches found</h4>
                                        </div>
                                    </td></tr>
                                ) : sortedSpecs.map(spec => {
                                    const dept = spec.employee_department || spec.department || 'Unassigned';
                                    let deptColor = 'bg-teal-50 text-teal-700 border-teal-200';
                                    if (['HR', 'HUMAN RESOURCES'].includes(dept.toUpperCase())) deptColor = 'bg-purple-50 text-purple-700 border-purple-200';
                                    else if (dept.toLowerCase() === 'marketing') deptColor = 'bg-pink-50 text-pink-700 border-pink-200';

                                    return (
                                        <tr key={spec.id} onClick={() => handleViewSpec(spec)}
                                            className="group hover:bg-slate-50/80 cursor-pointer transition-colors">
                                            <td className="py-4 px-6">
                                                <div className="flex items-center space-x-2.5">
                                                    {(() => {
                                                        const status = spec.scan_status;
                                                        const online = isOnline(spec);

                                                        // Pending scan → yellow network icon (waiting for result)
                                                        if (status === 'pending') {
                                                            return (
                                                                <span title="Scanning..." className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-100 shadow-sm shadow-amber-200 group-hover:scale-125 transition-transform">
                                                                    <svg className="w-3 h-3 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                    </svg>
                                                                </span>
                                                            );
                                                        }

                                                        // Scanned or failed → show actual online/offline state
                                                        if (status === 'scanned' || status === 'failed') {
                                                            if (online) {
                                                                return (
                                                                    <span title="Online" className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 shadow-sm shadow-emerald-200 group-hover:scale-125 transition-transform">
                                                                        <svg className="w-3 h-3 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                        </svg>
                                                                    </span>
                                                                );
                                                            }
                                                            return (
                                                                <span title="Not detected by ARP" className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-200 shadow-sm shadow-slate-300 group-hover:scale-125 transition-transform">
                                                                    <svg className="w-3 h-3 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                    </svg>
                                                                </span>
                                                            );
                                                        }

                                                        // Unknown / never scanned → light gray network icon
                                                        return (
                                                            <span title="Unknown" className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 shadow-sm shadow-slate-200 group-hover:scale-125 transition-transform">
                                                                <svg className="w-3 h-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                </svg>
                                                            </span>
                                                        );
                                                    })()}
                                                    <button
                                                        type="button"
                                                        onClick={(e) => { e.stopPropagation(); handleViewSpec(spec); }}
                                                        className="font-mono text-sm font-bold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors text-left focus:outline-none cursor-pointer"
                                                        title="Click to view computer specifications"
                                                    >
                                                        {spec.ip_address || 'N/A'}
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6">
                                                <span className="font-mono text-xs font-semibold text-slate-600">{spec.mac_address || 'N/A'}</span>
                                            </td>
                                            <td className="py-4 px-6">
                                                <div className="text-sm font-bold text-slate-700 group-hover:text-slate-900">{spec.computer_name}</div>
                                            </td>
                                            <td className="py-4 px-6">
                                                <div className="flex items-center space-x-2.5">
                                                    <div className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[10px] font-bold text-indigo-600 uppercase">
                                                        {(spec.employee_name || spec.username || 'U').substring(0, 2)}
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-semibold text-slate-700">{spec.employee_name || spec.username || 'Unknown'}</div>
                                                        <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded border mt-0.5 ${deptColor}`}>{dept}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-center">
                                                {spec.scan_status === 'pending' ? (
                                                    <span title="Scanning..." className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 shadow-sm shadow-slate-200">
                                                        <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shadow-sm shadow-slate-400/60 animate-pulse" />
                                                    </span>
                                                ) : spec.scan_status === 'scanned' ? (
                                                    <span title="Scanned" className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 shadow-sm shadow-emerald-200">
                                                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/60" />
                                                    </span>
                                                ) : (
                                                    <span title={spec.scan_status === 'failed' ? 'Scan failed' : 'Pending scan'} className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-50 shadow-sm shadow-red-100">
                                                        <span className="w-2.5 h-2.5 rounded-full bg-red-400 shadow-sm shadow-red-400/60" />
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-4 px-6 text-right">
                                                <div className="text-xs font-semibold text-slate-600 font-mono">
                                                    {formatDate(spec.updated_at)}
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
                    {selectedSpec && (() => {
                        const raw = selectedSpec?.raw_json || {};
                        const assignments = selectedSpec?.product_assignments || [];

                        const biosAssignment = assignments.find(a => a.product?.type?.toLowerCase() === 'bios');
                        const mbAssignment = assignments.find(a => a.product?.type?.toLowerCase() === 'motherboard');
                        const cpuAssignment = assignments.find(a => a.product?.type?.toLowerCase() === 'cpu');
                        const gpuAssignment = assignments.find(a => a.product?.type?.toLowerCase() === 'gpu');
                        const osAssignment = assignments.find(a => a.product?.type?.toLowerCase() === 'os');
                        const ramAssignments = assignments.filter(a => a.product?.type?.toLowerCase() === 'ram');
                        const storageAssignments = assignments.filter(a => a.product?.type?.toLowerCase() === 'storage');

                        const biosData = raw.BIOS || raw.bios || {};
                        const biosManufacturer = biosData.Manufacturer || biosData.manufacturer || biosAssignment?.product?.name || 'Standard BIOS';
                        const biosSerial = biosData.SerialNumber || biosData.serialnumber || biosData.Serial || biosAssignment?.serial_number || 'N/A';

                        const motherboardData = raw.Motherboard || raw.motherboard || raw.BaseBoard || {};
                        const mbManufacturer = motherboardData.Manufacturer || motherboardData.manufacturer || (mbAssignment?.product?.name ? mbAssignment.product.name.split(' ')[0] : 'Standard Motherboard');
                        const mbProduct = motherboardData.Product || motherboardData.product || selectedSpec.motherboard_product || mbAssignment?.product?.name || 'Standard Baseboard';
                        const mbSerial = motherboardData.SerialNumber || motherboardData.serialnumber || (mbAssignment?.serial_number && mbAssignment.serial_number !== 'None' ? mbAssignment.serial_number : 'N/A');

                        const cpuData = raw.CPU || raw.cpu || {};
                        const cpuName = selectedSpec.cpu_name || cpuData.Name || cpuAssignment?.product?.name || 'Unknown Processor';

                        // RAM parsing

                        const ramSticks = (raw.RAM || raw.Ram || []).map((stick, idx) => {
                            // Name looks like "CT8G4SFS8266 8 GB" — capacity is the trailing "<number> GB"
                            const name = stick.Name || '';
                            const capacityMatch = name.match(/(\d+(?:\.\d+)?)\s*GB\s*$/i);
                            const capacityGb = capacityMatch ? capacityMatch[1] : null;
                            const partNumber = capacityMatch
                                ? name.slice(0, capacityMatch.index).trim()
                                : name.trim();

                            return {
                                BankLabel: `Slot ${idx + 1}`,
                                CapacityGB: capacityGb,
                                PartNumber: partNumber || 'RAM Module',
                                SerialNumber: stick.SerialNumber || 'N/A',
                            };
                        });
                        const parsedRamSticks = ramSticks.filter(s => s.CapacityGB !== null);
                        const ramData = raw.RAM || raw.ram || raw.Memory || raw.PhysicalMemory || {};

                        const ramSticksToDisplay = parsedRamSticks.length > 0
                            ? parsedRamSticks
                            : ramAssignments.map((a, idx) => {
                                const name = a.product?.name || '';
                                const capacityMatch = name.match(/(\d+(?:\.\d+)?)\s*GB\s*$/i);
                                const capacityGb = capacityMatch ? capacityMatch[1] : null;
                                const partNumber = capacityMatch ? name.slice(0, capacityMatch.index).trim() : name;

                                return {
                                    BankLabel: `Slot ${idx + 1}`,
                                    CapacityGB: capacityGb || '?',
                                    PartNumber: partNumber || 'RAM Module',
                                    SerialNumber: a.serial_number || 'N/A',
                                };
                            });


                        const ramCount = ramData.Count || ramSticks.length || (selectedSpec.ram_capacity ? selectedSpec.ram_capacity : ramAssignments.length);

                        const calculatedRamGB = ramSticks.reduce((sum, stick) => {
                            const val = parseFloat(stick.CapacityGB || stick.Capacity || stick.SizeGB || stick.size || 0);
                            return sum + (isNaN(val) ? 0 : val);
                        }, 0);
                        const displayRamGB = calculatedRamGB > 0 ? calculatedRamGB : (selectedSpec.ram_capacity || ramAssignments.length * 8);

                        // Storage parsing
                        const storageData = raw.Storage || raw.storage || raw.Disks || raw.Drives || {};
                        const parsedStorageDrives = Array.isArray(storageData)
                            ? storageData
                            : (Array.isArray(storageData.Drives) ? storageData.Drives : (storageData.Model ? [storageData] : []));

                        const storageDrives = parsedStorageDrives.length > 0
                            ? parsedStorageDrives
                            : storageAssignments.map((a, idx) => ({
                                Model: a.product?.name || 'Storage Drive',
                                SizeGB: 256,
                                MediaType: (a.product?.name && (a.product.name.toLowerCase().includes('ssd') || a.product.name.toLowerCase().includes('nvme'))) ? 'SSD' : 'HDD',
                                SerialNumber: a.serial_number || 'N/A',
                            }));

                        const storageCount = storageData.Count || storageDrives.length || (selectedSpec.storage_capacity ? selectedSpec.storage_capacity : storageAssignments.length);

                        const calculatedStorageGB = storageDrives.reduce((sum, drive) => {
                            const val = parseFloat(drive.SizeGB || drive.CapacityGB || drive.size || 0);
                            return sum + (isNaN(val) ? 0 : val);
                        }, 0);
                        const displayStorageGB = calculatedStorageGB > 0 ? calculatedStorageGB : (selectedSpec.storage_capacity || storageAssignments.length * 256);

                        // GPU parsing
                        const gpuList = Array.isArray(raw.GPU || raw.gpu)
                            ? (raw.GPU || raw.gpu)
                            : (raw.GPU || raw.gpu ? [raw.GPU || raw.gpu] : []);

                        const gpuName = selectedSpec.gpu_name || gpuList[0]?.Name || gpuAssignment?.product?.name || 'N/A';
                        // const osName = selectedSpec.os_name || raw?.OperatingSystem?.Name || osAssignment?.product?.name || 'Windows';

                        // Monitor parsing
                        const monitorAssignments = assignments.filter(a => a.product?.type?.toLowerCase() === 'monitor');
                        const monitorData = raw.Monitor || raw.monitor || {};
                        const parsedMonitors = Array.isArray(monitorData)
                            ? monitorData
                            : (Array.isArray(monitorData.Monitors) ? monitorData.Monitors : (monitorData.Name ? [monitorData] : []));

                        const monitorsList = parsedMonitors.length > 0
                            ? parsedMonitors
                            : monitorAssignments.map((a) => ({
                                Name: a.product?.name || 'Monitor / Display',
                                SerialNumber: a.serial_number || 'N/A',
                            }));

                        return (
                            <div className="space-y-6">
                                {/* Tabs */}
                                <div className="flex space-x-4 border-b border-slate-100 pb-2">
                                    {[['Specifications', false], ['Raw JSON', true]].map(([label, isRaw]) => (
                                        <button type="button" key={label} onClick={() => setShowRawJson(isRaw)}
                                            className={`py-2 text-sm font-semibold border-b-2 transition-all cursor-pointer ${showRawJson === isRaw ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                                            {label}
                                        </button>
                                    ))}
                                </div>

                                {!showRawJson ? (
                                    <div className="space-y-6">
                                        {/* Workstation Ownership & Identifiers (Static Synced Info) */}
                                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60">
                                            <div className="flex items-center justify-between mb-4">
                                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Workstation Ownership & Identifiers</h3>
                                                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-lg">
                                                    Synced with Computers & Employees
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                                <div>
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Computer Name</span>
                                                    <div className="text-sm font-bold text-slate-800 bg-white p-2.5 rounded-xl border border-slate-200/80">
                                                        {selectedSpec.computer_name || selectedSpec.name || <span className="text-slate-300 italic">—</span>}
                                                    </div>
                                                </div>

                                                <div>
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Assigned Person / User</span>
                                                    <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center gap-2">
                                                        <div className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] font-bold uppercase border border-indigo-100 shrink-0">
                                                            {(selectedSpec.employee_name || selectedSpec.username || 'U').substring(0, 1)}
                                                        </div>
                                                        <span className="text-sm font-bold text-slate-800 truncate">
                                                            {selectedSpec.employee_name || selectedSpec.username || <span className="text-slate-400 italic font-medium">Unassigned</span>}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div>
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Department</span>
                                                    <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                                                        {selectedSpec.employee_department || selectedSpec.department ? (
                                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                                                                {selectedSpec.employee_department || selectedSpec.department}
                                                            </span>
                                                        ) : (
                                                            <span className="text-xs text-slate-400 italic font-medium">Unassigned</span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div>
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">IP Address</span>
                                                    <div className="text-xs font-mono font-bold text-indigo-600 bg-white p-2.5 rounded-xl border border-slate-200/80">
                                                        {selectedSpec.ip_address || 'N/A'}
                                                    </div>
                                                </div>

                                                <div>
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">MAC Address</span>
                                                    <div className="text-xs font-mono font-semibold text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200/80">
                                                        {selectedSpec.mac_address || 'N/A'}
                                                    </div>
                                                </div>

                                                <div>
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Scan Status</span>
                                                    <div className="text-xs font-semibold text-emerald-600 bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center gap-1.5">
                                                        <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-xs shadow-emerald-500/50" />
                                                        {selectedSpec.scan_status || 'Online / Synced'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div >

                                        {/* Full Hardware Specifications List */}
                                        < div className="space-y-4" >
                                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                                                <span>Hardware Specifications & Core Features</span>
                                            </h3>

                                            <div className="grid grid-cols-1 gap-4">
                                                {/* BIOS Card */}
                                                <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                                    <div className="p-2.5 rounded-xl shrink-0 bg-blue-50 text-blue-600 border border-blue-100">
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">BIOS Details</span>
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-1">
                                                            <div className="text-xs">
                                                                <span className="text-slate-400 font-semibold block text-[10px] uppercase">Manufacturer</span>
                                                                <span className="font-bold text-slate-800">{biosManufacturer}</span>
                                                            </div>
                                                            <div className="text-xs">
                                                                <span className="text-slate-400 font-semibold block text-[10px] uppercase">Serial Number</span>
                                                                <span className="font-mono font-bold text-slate-700">{biosSerial}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Motherboard Card */}
                                                <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                                    <div className="p-2.5 rounded-xl shrink-0 bg-slate-100 text-slate-700 border border-slate-200">
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Motherboard (BaseBoard)</span>
                                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-1">
                                                            <div className="text-xs">
                                                                <span className="text-slate-400 font-semibold block text-[10px] uppercase">Manufacturer</span>
                                                                <span className="font-bold text-slate-800">{mbManufacturer}</span>
                                                            </div>
                                                            <div className="text-xs">
                                                                <span className="text-slate-400 font-semibold block text-[10px] uppercase">Product / Model</span>
                                                                <span className="font-bold text-slate-800">{mbProduct}</span>
                                                            </div>
                                                            <div className="text-xs">
                                                                <span className="text-slate-400 font-semibold block text-[10px] uppercase">Serial Number</span>
                                                                <span className="font-mono font-bold text-slate-700">{mbSerial}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* CPU Card */}
                                                <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                                    <div className="p-2.5 rounded-xl shrink-0 bg-indigo-50 text-indigo-600 border border-indigo-100">
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Processor (CPU)</span>
                                                        <h4 className="text-xs font-bold text-slate-800">{cpuName}</h4>
                                                    </div>
                                                </div>

                                                {/* RAM Card */}
                                                <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                                    <div className="p-2.5 rounded-xl shrink-0 bg-cyan-50 text-cyan-600 border border-cyan-100">
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between font-sans mb-1">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Memory (RAM)</span>
                                                            <span className="text-[10px] font-bold bg-cyan-50 text-cyan-700 px-2 py-0.5 rounded-md border border-cyan-200">
                                                                Count: {ramCount} Stick(s)
                                                            </span>
                                                        </div>

                                                        {ramSticksToDisplay.length > 0 ? (
                                                            <div className="mt-2 space-y-2">
                                                                {ramSticksToDisplay.map((stick, idx) => (
                                                                    <div key={idx} className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 font-mono space-y-1">
                                                                        <div className="flex items-center justify-between font-sans">
                                                                            <span className="font-bold text-slate-800 text-xs">Stick #{idx + 1}</span>
                                                                            <span className="text-[10px] text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">{stick.BankLabel || `Slot ${idx + 1}`}</span>
                                                                        </div>
                                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600">
                                                                            <div>Part #: <span className="font-bold text-slate-800">{stick.PartNumber || 'N/A'}</span></div>
                                                                            <div>Serial #: <span className="font-bold text-slate-800">{stick.SerialNumber || 'N/A'}</span></div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <p className="text-xs text-slate-500 italic mt-1">Detailed RAM stick information not available.</p>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Storage Card */}
                                                <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                                    <div className="p-2.5 rounded-xl shrink-0 bg-emerald-50 text-emerald-600 border border-emerald-100">
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s-8-1.79-8-4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between font-sans mb-1">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Storage Drives</span>
                                                            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md border border-emerald-200">
                                                                Count: {storageCount} Drive(s)
                                                            </span>
                                                        </div>

                                                        {storageDrives.length > 0 ? (
                                                            <div className="mt-3 space-y-2">
                                                                {storageDrives.map((disk, idx) => {
                                                                    const mediaType = disk.MediaType || (disk.Model && disk.Model.toLowerCase().includes('ssd') ? 'SSD' : 'HDD/Unknown');
                                                                    const isSSD = mediaType.toUpperCase().includes('SSD');
                                                                    return (
                                                                        <div key={idx} className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 space-y-1">
                                                                            <div className="flex items-center justify-between">
                                                                                <span className="font-bold text-slate-800">{disk.Model || disk.Name || `Drive #${idx + 1}`}</span>
                                                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${isSSD ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                                                                    {mediaType}
                                                                                </span>
                                                                            </div>
                                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] font-mono text-slate-600">
                                                                                <div>Size: <span className="font-bold text-slate-800">{disk.SizeGB || disk.CapacityGB || '?'} GB</span></div>
                                                                                <div>Serial #: <span className="font-bold text-slate-800">{disk.SerialNumber || 'N/A'}</span></div>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        ) : (
                                                            <p className="text-xs text-slate-500 italic mt-1">Detailed drive information not available.</p>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* GPU Card */}
                                                <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                                    <div className="p-2.5 rounded-xl shrink-0 bg-purple-50 text-purple-600 border border-purple-100">
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Graphics (GPU)</span>
                                                        <h4 className="text-xs font-bold text-slate-800">{gpuName}</h4>
                                                    </div>
                                                </div>

                                                {/* Monitor / Display Card */}
                                                <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                                    <div className="p-2.5 rounded-xl shrink-0 bg-amber-50 text-amber-600 border border-amber-100">
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                        </svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between font-sans mb-1">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Monitor / Display</span>
                                                            {monitorsList.length > 0 && (
                                                                <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-md border border-amber-200">
                                                                    Count: {monitorsList.length} Display(s)
                                                                </span>
                                                            )}
                                                        </div>

                                                        {monitorsList.length > 0 ? (
                                                            <div className="mt-2 space-y-2">
                                                                {monitorsList.map((m, idx) => (
                                                                    <div key={idx} className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 space-y-1">
                                                                        <div className="flex items-center justify-between font-sans">
                                                                            <span className="font-bold text-slate-800 text-xs">{m.Name || m.Manufacturer || `Monitor #${idx + 1}`}</span>
                                                                        </div>
                                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] font-mono text-slate-600">
                                                                            <div>Manufacturer / Model: <span className="font-bold text-slate-800">{m.Name || m.Manufacturer || 'N/A'}</span></div>
                                                                            <div>Serial #: <span className="font-bold text-slate-800">{m.SerialNumber || m.Serial || 'N/A'}</span></div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <h4 className="text-sm font-extrabold text-slate-800 mt-0.5">{selectedSpec.monitor_name || 'N/A'}</h4>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div >

                                        {/* Component Cards for All Additional JSON Record Data */}
                                        {
                                            (() => {
                                                const handledKeys = [
                                                    'computer', 'system', 'bios', 'motherboard', 'baseboard',
                                                    'cpu', 'processor', 'ram', 'memory', 'physicalmemory',
                                                    'storage', 'disks', 'drives', 'gpu', 'videocontroller',
                                                    'network', 'netadapter', 'networkadapter', 'networkadapters', 'networkcard',
                                                    'monitor', 'monitors', 'display'
                                                ];
                                                const extraEntries = Object.entries(raw).filter(
                                                    ([key]) => !handledKeys.includes(key.toLowerCase())
                                                );

                                                if (extraEntries.length === 0) return null;

                                                const formatLabel = (str) => {
                                                    return str
                                                        .replace(/_/g, ' ')
                                                        .replace(/([a-z])([A-Z])/g, '$1 $2')
                                                        .replace(/\b\w/g, c => c.toUpperCase());
                                                };

                                                return (
                                                    <div className="space-y-4 pt-2">
                                                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                                                            <span>System Modules & Inventory Attributes</span>
                                                        </h3>

                                                        <div className="grid grid-cols-1 gap-4">
                                                            {extraEntries.map(([sectionKey, val]) => {
                                                                const title = formatLabel(sectionKey);
                                                                const isObj = typeof val === 'object' && val !== null && !Array.isArray(val);
                                                                const isArr = Array.isArray(val);

                                                                return (
                                                                    <div key={sectionKey} className="border border-slate-200/80 rounded-2xl p-4 bg-white shadow-sm transition-all">
                                                                        <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                                                                            <span className="text-xs font-extrabold text-indigo-600 uppercase tracking-wide flex items-center space-x-2">
                                                                                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                                                                                <span>{title}</span>
                                                                            </span>
                                                                            <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">
                                                                                {isArr ? `${val.length} Item(s)` : (isObj ? `${Object.keys(val).length} Properties` : 'Value')}
                                                                            </span>
                                                                        </div>

                                                                        {isObj ? (
                                                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                                                {Object.entries(val).map(([k, v]) => (
                                                                                    <div key={k} className="bg-slate-50 p-2.5 rounded-xl border border-slate-150">
                                                                                        <span className="text-[10px] font-bold text-slate-400 uppercase block">{formatLabel(k)}</span>
                                                                                        <span className="text-xs font-mono font-bold text-slate-800 mt-0.5 block truncate" title={String(v)}>
                                                                                            {v !== null && v !== undefined ? String(v) : 'N/A'}
                                                                                        </span>
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        ) : isArr ? (
                                                                            <div className="space-y-2">
                                                                                {val.map((item, idx) => (
                                                                                    <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                                                                                        {typeof item === 'object' && item !== null ? (
                                                                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                                                                                                {Object.entries(item).map(([k, v]) => (
                                                                                                    <div key={k} className="text-xs">
                                                                                                        <span className="text-[10px] font-semibold text-slate-400 uppercase block">{formatLabel(k)}</span>
                                                                                                        <span className="font-mono font-bold text-slate-800">{String(v)}</span>
                                                                                                    </div>
                                                                                                ))}
                                                                                            </div>
                                                                                        ) : (
                                                                                            <span className="text-xs font-mono font-bold text-slate-800">{String(item)}</span>
                                                                                        )}
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        ) : (
                                                                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-150 text-xs font-mono font-bold text-slate-800">
                                                                                {String(val)}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                );
                                            })()
                                        }
                                    </div >
                                ) : (
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2 block">JSON Source Payload</span>
                                        <pre className="bg-slate-900 text-cyan-400 text-xs p-4 rounded-2xl overflow-auto font-mono max-h-[500px] leading-relaxed border border-slate-950 shadow-inner">
                                            {JSON.stringify(selectedSpec.raw_json || selectedSpec, null, 2)}
                                        </pre>
                                    </div>
                                )
                                }

                                <div className="text-right text-[10px] text-slate-400 font-mono border-t border-slate-100 pt-4">
                                    Last Checkin: {selectedSpec.updated_at ? new Date(selectedSpec.updated_at).toLocaleString() : 'N/A'}
                                </div>
                            </div >
                        );
                    })()}
                </Modal >

                {/* Remote SSH credential form modal */}
                < Modal isOpen={showRemoteForm} onClose={() => { setShowRemoteForm(false); setRemoteScanError(''); }} title="Remote Computer Scan" >
                    <div className="space-y-5">
                        <p className="text-sm text-slate-600">
                            Enter the credentials to connect to a remote Windows machine via SSH and retrieve its hardware specifications.
                        </p>

                        {remoteScanError && (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">
                                {remoteScanError}
                            </div>
                        )}

                        <div className="space-y-4">
                            <div>
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                    IP Address <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={remoteForm.ip}
                                    onChange={e => setRemoteForm({ ...remoteForm, ip: e.target.value })}
                                    placeholder="e.g. 192.168.1.100"
                                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl text-sm font-mono font-bold text-slate-800 outline-none placeholder-slate-300"
                                />
                            </div>

                            <div>
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                    Username <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={remoteForm.username}
                                    onChange={e => setRemoteForm({ ...remoteForm, username: e.target.value })}
                                    placeholder="e.g. Administrator"
                                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl text-sm font-mono font-bold text-slate-800 outline-none placeholder-slate-300"
                                />
                            </div>

                            <div>
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                    Password <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    value={remoteForm.password}
                                    onChange={e => setRemoteForm({ ...remoteForm, password: e.target.value })}
                                    placeholder="Account password"
                                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl text-sm font-mono font-bold text-slate-800 outline-none placeholder-slate-300"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="outline" onClick={() => { setShowRemoteForm(false); setRemoteScanError(''); }}>
                                Cancel
                            </Button>
                            <Button onClick={handleRemoteScanSubmit} isLoading={isRemoteScanning}>
                                Scan Remote Computer
                            </Button>
                        </div>
                    </div>
                </Modal >

                <Modal isOpen={isScanModalOpen} onClose={() => setIsScanModalOpen(false)} title={scanModalTitle}>
                    <div className="space-y-4">
                        <p className="text-sm text-slate-600">
                            {scanType === 'arp'
                                ? <>Results from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">arp -a</code> scanner service.</>
                                : <>Results from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">SSH remote scan</code> for <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">{scanSource || 'target'}</code>.</>
                            }
                        </p>
                        {isScanLoading ? (
                            <div className="flex items-center justify-center gap-3 py-12 text-sm font-semibold text-slate-500">
                                <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-b-indigo-600" />
                                {scanType === 'arp' ? 'Running ARP scan...' : 'Connecting via SSH and gathering computer specifications...'}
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

                <RoutedSubnetSettingsModal
                    isOpen={isRoutedSubnetsModalOpen}
                    onClose={() => setIsRoutedSubnetsModalOpen(false)}
                    onScanStart={() => setIsScanningSubnet(true)}
                    onScanStatusChange={(status) => setSubnetScanStatus(status)}
                    onScanComplete={async () => {
                        // Immediately refresh the computer specs table, then poll
                        // while the background GetComputerSpecsJob jobs complete
                        await silentFetchSpecs();
                        prevPendingRef.current = null;
                        setIsPolling(true);
                        setIsScanningSubnet(false);
                        setSubnetScanStatus('');
                    }}
                />
            </div>
        </>
    );
}