import React, { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { hasPermission } from '@/lib/permissions';
import { createPortal } from 'react-dom';
const EMPTY_FORM = { name: '', type: '' };

const PRODUCT_TYPES = ['Monitor', 'Storage', 'RAM', 'GPU', 'CPU', 'Motherboard'];

const COMPONENT_THEMES = {
    Monitor: { bg: 'bg-sky-50', text: 'text-sky-600', border: 'border-sky-100/80', ring: 'ring-sky-500/30' },
    Storage: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-100/80', ring: 'ring-amber-500/30' },
    RAM: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-100/80', ring: 'ring-emerald-500/30' },
    GPU: { bg: 'bg-violet-50', text: 'text-violet-600', border: 'border-violet-100/80', ring: 'ring-violet-500/30' },
    CPU: { bg: 'bg-cyan-50', text: 'text-cyan-600', border: 'border-cyan-100/80', ring: 'ring-cyan-500/30' },
    Motherboard: { bg: 'bg-teal-50', text: 'text-teal-600', border: 'border-teal-100/80', ring: 'ring-teal-500/30' },
    Other: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200/80', ring: 'ring-slate-400/30' },
};

function getComponentTheme(type) {
    return COMPONENT_THEMES[type] || COMPONENT_THEMES.Other;
}

function ComponentIcon({ type, className = "w-5 h-5" }) {
    switch (type) {
        case 'Monitor':
            return (
                <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
            );
        case 'Storage':
            return (
                <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                </svg>
            );
        case 'RAM':
            return (
                <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                </svg>
            );
        case 'GPU':
            return (
                <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
                </svg>
            );
        case 'CPU':
            return (
                <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 6V3m0 18v-3M6 12H3m18 0h-3m-2-6l-2-2M8 18l-2 2m10 0l2 2M8 6L6 4m4 4h4v4h-4V8z" />
                </svg>
            );
        case 'Motherboard':
            return (
                <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
            );
        default:
            return (
                <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" />
                </svg>
            );
    }
}

function Modal({ isOpen, onClose, children, maxWidth = 'max-w-md' }) {
    useEffect(() => {
        if (isOpen) {
            const originalOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            return () => {
                document.body.style.overflow = originalOverflow;
            };
        }
    }, [isOpen]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen && onClose) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150" onClick={onClose}>
            <div className={`bg-white rounded-3xl shadow-2xl w-full ${maxWidth} max-h-[88vh] flex flex-col overflow-hidden border border-slate-200/80 animate-in zoom-in-95 duration-150`} onClick={(e) => e.stopPropagation()}>
                {children}
            </div>
        </div>,
        document.body
    );
}

export default function ProductManagement({ currentUser }) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState('');

    // State for Component Usage / People Modal
    const [usageModalOpen, setUsageModalOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [usageData, setUsageData] = useState(null);
    const [loadingUsage, setLoadingUsage] = useState(false);
    const [usageSearch, setUsageSearch] = useState('');

    // State for Employee Computer Specs Modal
    const [specModalOpen, setSpecModalOpen] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [employeeSpecs, setEmployeeSpecs] = useState([]);
    const [loadingEmployeeSpecs, setLoadingEmployeeSpecs] = useState(false);
    const [activeSpecIndex, setActiveSpecIndex] = useState(0);

    const openEmployeeSpecs = async (employee, fallbackComputer = null) => {
        setSelectedEmployee(employee || (fallbackComputer?.employee ? fallbackComputer.employee : { name: 'Assigned User' }));
        setEmployeeSpecs([]);
        setActiveSpecIndex(0);
        setSpecModalOpen(true);
        setLoadingEmployeeSpecs(true);

        try {
            const res = await api.get('/api/computer-specs');
            const allSpecs = res.data || [];

            let matches = allSpecs.filter(s => {
                if (employee?.id && s.employee_id) {
                    return Number(s.employee_id) === Number(employee.id);
                }
                const targetName = (employee?.name || fallbackComputer?.employee?.name || '').trim().toLowerCase();
                if (!targetName) return false;
                const sEmp = (s.employee_name || s.username || '').trim().toLowerCase();
                return sEmp === targetName;
            });

            if (matches.length === 0 && fallbackComputer) {
                const compMatch = allSpecs.find(s => s.id === fallbackComputer.id || s.mac_address === fallbackComputer.mac_address);
                if (compMatch) matches = [compMatch];
            }

            setEmployeeSpecs(matches);
        } catch (err) {
            console.error('Failed to load employee computer specs:', err);
        } finally {
            setLoadingEmployeeSpecs(false);
        }
    };

    const fetchProducts = useCallback(async () => {
        setLoading(true);
        try {
            const r = await api.get('/api/products');
            setProducts(r.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchProducts(); }, [fetchProducts]);

    function openCreate() {
        setEditing(null); setForm(EMPTY_FORM); setFormError(''); setModalOpen(true);
    }
    function openEdit(product, e) {
        if (e) e.stopPropagation();
        setEditing(product);
        setForm({ name: product.name, type: product.type });
        setFormError('');
        setModalOpen(true);
    }
    function closeModal() { setModalOpen(false); setEditing(null); setForm(EMPTY_FORM); }

    async function openUsageModal(product) {
        setSelectedProduct(product);
        setUsageData(null);
        setUsageSearch('');
        setUsageModalOpen(true);
        setLoadingUsage(true);
        try {
            const res = await api.get(`/api/products/${product.id}`);
            setUsageData(res.data);
        } catch (err) {
            console.error('Failed to load usage details:', err);
        } finally {
            setLoadingUsage(false);
        }
    }

    function closeUsageModal() {
        setUsageModalOpen(false);
        setSelectedProduct(null);
        setUsageData(null);
        setUsageSearch('');
    }

    async function handleSave() {
        if (!form.name.trim() || !form.type) {
            setFormError('Please fill in all required fields.');
            return;
        }
        setSaving(true);
        setFormError('');
        try {
            if (editing) {
                await api.put(`/api/products/${editing.id}`, form);
            } else {
                await api.post('/api/products', form);
            }
            closeModal();
            fetchProducts();
        } catch (e) {
            setFormError(e.response?.data?.message ?? 'Failed to save product.');
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(id, e) {
        if (e) e.stopPropagation();
        if (!confirm('Are you sure you want to delete this product?')) return;
        try {
            await api.delete(`/api/products/${id}`);
            fetchProducts();
        } catch (e) {
            alert(e.response?.data?.message ?? 'Failed to delete product.');
        }
    }

    const allTypes = PRODUCT_TYPES;

    const filtered = products.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.type.toLowerCase().includes(search.toLowerCase());
        const matchesType = !filterType || p.type === filterType;
        return matchesSearch && matchesType;
    });

    const canCreate = hasPermission(currentUser, 'products', 'create');
    const canEdit = hasPermission(currentUser, 'products', 'edit');
    const canDelete = hasPermission(currentUser, 'products', 'delete');

    // Metrics & Overview Calculations
    const totalProductsCount = filtered.length;
    const overallTotalUnits = products.reduce((acc, p) => acc + (p.product_assignments_count || 0), 0);

    // Component overview statistics per type
    const componentOverview = allTypes.map(type => {
        const typeProducts = products.filter(p => p.type === type);
        const modelsCount = typeProducts.length;
        const assignedUnits = typeProducts.reduce((acc, p) => acc + (p.product_assignments_count || 0), 0);
        return {
            type,
            modelsCount,
            assignedUnits,
        };
    }).filter(item => PRODUCT_TYPES.includes(item.type));

    // Filter assignments inside Usage Modal
    const assignments = usageData?.product_assignments ?? [];
    const filteredAssignments = assignments.filter(assignment => {
        const q = usageSearch.toLowerCase();
        const empName = assignment.computer?.employee?.name ?? '';
        const deptName = assignment.computer?.employee?.department?.name ?? '';
        const compName = assignment.computer?.name ?? '';
        const ip = assignment.computer?.ip_address ?? '';
        const mac = assignment.computer?.mac_address ?? '';
        const serial = assignment.serial_number ?? '';

        return empName.toLowerCase().includes(q) ||
            deptName.toLowerCase().includes(q) ||
            compName.toLowerCase().includes(q) ||
            ip.toLowerCase().includes(q) ||
            mac.toLowerCase().includes(q) ||
            serial.toLowerCase().includes(q);
    });

    return (
        <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">
            {/* Header */}
            <header className="bg-white border border-slate-200/80 rounded-2xl md:rounded-3xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Products & Components</h1>
                        <p className="text-sm text-slate-500 mt-0.5">Overview of component inventory, total numbers, and active workstation deployment.</p>
                    </div>
                </div>
            </header>

            {/* Overview Dynamic Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex items-center justify-between">
                    <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Models</span>
                        <div className="flex items-baseline gap-2 mt-1">
                            <span className="text-2xl font-black text-slate-900">{totalProductsCount}</span>
                            <span className="text-xs text-slate-500 font-medium">
                                {filterType ? `in ${filterType}` : `across ${products.length} products`}
                            </span>
                        </div>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" />
                        </svg>
                    </div>
                </div>
            </div>

            {/* Component Deployment Distribution Bar Chart */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col gap-5">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                            <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                            Component Deployment Breakdown
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">Click any component bar below to filter the inventory view.</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {filterType && (
                            <button
                                onClick={() => setFilterType('')}
                                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full transition cursor-pointer"
                            >
                                Clear Filter ({filterType})
                            </button>
                        )}
                    </div>
                </div>

                {/* Overall Segmented Stacked Bar */}
                {overallTotalUnits > 0 ? (
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex shadow-inner p-0.5 gap-0.5">
                        {componentOverview.map(item => {
                            if (item.assignedUnits <= 0) return null;
                            const pct = Math.max(1, Math.round((item.assignedUnits / overallTotalUnits) * 100));
                            const barColorMap = {
                                Monitor: 'bg-sky-500',
                                Storage: 'bg-amber-500',
                                RAM: 'bg-emerald-500',
                                GPU: 'bg-violet-500',
                                CPU: 'bg-cyan-500',
                                Motherboard: 'bg-teal-500',
                            };
                            return (
                                <div
                                    key={item.type}
                                    style={{ width: `${pct}%` }}
                                    title={`${item.type}: ${item.assignedUnits} units (${pct}%)`}
                                    onClick={() => setFilterType(filterType === item.type ? '' : item.type)}
                                    className={`${barColorMap[item.type] || 'bg-slate-400'} h-full rounded-full transition-all duration-300 hover:opacity-80 cursor-pointer`}
                                />
                            );
                        })}
                    </div>
                ) : (
                    <div className="w-full h-2 bg-slate-100 rounded-full" />
                )}

                {/* Individual Category Distribution Bars */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                    {componentOverview.map(item => {
                        const theme = getComponentTheme(item.type);
                        const isSelected = filterType === item.type;
                        const pct = overallTotalUnits > 0 ? Math.round((item.assignedUnits / overallTotalUnits) * 100) : 0;

                        const progressFillMap = {
                            Monitor: 'bg-sky-500',
                            Storage: 'bg-amber-500',
                            RAM: 'bg-emerald-500',
                            GPU: 'bg-violet-500',
                            CPU: 'bg-cyan-500',
                            Motherboard: 'bg-teal-500',
                        };

                        return (
                            <div
                                key={item.type}
                                onClick={() => setFilterType(isSelected ? '' : item.type)}
                                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2.5 ${isSelected
                                    ? 'bg-indigo-50/60 border-indigo-300 ring-2 ring-indigo-500/30 shadow-xs'
                                    : 'bg-slate-50/40 hover:bg-slate-50 border-slate-200/80 hover:border-slate-300'
                                    }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-7 h-7 rounded-lg ${theme.bg} ${theme.text} flex items-center justify-center border ${theme.border}`}>
                                            <ComponentIcon type={item.type} className="w-3.5 h-3.5" />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-xs font-bold text-slate-800">{item.type}</span>
                                            <span className="text-[10px] text-slate-400 font-medium">{item.modelsCount} {item.modelsCount === 1 ? 'model' : 'models'}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs">
                                        <span className="font-extrabold text-slate-900">{item.assignedUnits} in use</span>
                                        <span className="text-[10px] text-slate-400 font-bold">({pct}%)</span>
                                    </div>
                                </div>

                                <div className="w-full bg-slate-200/70 h-2 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full ${progressFillMap[item.type] || 'bg-indigo-500'} rounded-full transition-all duration-500`}
                                        style={{ width: `${Math.max(pct, item.assignedUnits > 0 ? 4 : 0)}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
                    </svg>
                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search products by name or type…"
                        className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm font-medium text-slate-800"
                    />
                </div>
            </div>

            {/* Products Table */}
            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto max-h-[60vh]">
                    <table className="w-full text-left">
                        <thead className="sticky top-0 z-10">
                            <tr className="bg-slate-50/30 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-200">
                                <th className="px-5 py-3.5">Product Name</th>
                                <th className="px-5 py-3.5">Component Type</th>
                                <th className="px-5 py-3.5 text-center">In-Use Assigned Units</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={3} className="px-5 py-10 text-center text-sm text-slate-400">Loading components…</td></tr>
                            ) : filtered.length === 0 ? (
                                <tr><td colSpan={3} className="px-5 py-10 text-center text-sm text-slate-400">No products found.</td></tr>
                            ) : filtered.map(product => {
                                const theme = getComponentTheme(product.type);
                                return (
                                    <tr
                                        key={product.id}
                                        onClick={() => openUsageModal(product)}
                                        className="hover:bg-indigo-50/40 transition-colors cursor-pointer group"
                                    >
                                        <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                                            <div className="flex items-center gap-2.5">
                                                <div className={`w-8 h-8 rounded-xl ${theme.bg} ${theme.text} flex items-center justify-center border ${theme.border} shrink-0`}>
                                                    <ComponentIcon type={product.type} className="w-4 h-4" />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="group-hover:text-indigo-600 font-bold transition-colors">
                                                        {product.name}
                                                    </span>
                                                    <span className="text-[11px] text-slate-400 font-normal">
                                                        Click to view assigned users & workstations
                                                    </span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${theme.bg} ${theme.text} border ${theme.border}`}>
                                                <ComponentIcon type={product.type} className="w-3.5 h-3.5" />
                                                {product.type}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-center">
                                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 group-hover:bg-indigo-100 group-hover:text-indigo-800 transition-colors border border-slate-200/60">
                                                {product.product_assignments_count ?? 0} assigned
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* People / Usage Modal */}
            <Modal isOpen={usageModalOpen} onClose={closeUsageModal} maxWidth="max-w-3xl">
                <div className="flex flex-col h-full max-h-[88vh]">
                    {/* Sticky Header & Search Bar */}
                    <div className="p-6 pb-4 border-b border-slate-100 bg-white sticky top-0 z-20 shrink-0">
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-lg border border-indigo-100 shrink-0">
                                    <ComponentIcon type={selectedProduct?.type || 'Other'} className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-lg font-bold text-slate-900">{selectedProduct?.name}</h3>
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                                            {selectedProduct?.type}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        People & Workstations using this component
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={closeUsageModal}
                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Search inside modal (Sticky below title) */}
                        <div className="relative mt-4">
                            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
                            </svg>
                            <input
                                type="text"
                                value={usageSearch}
                                onChange={e => setUsageSearch(e.target.value)}
                                placeholder="Filter by person, department, workstation, or serial…"
                                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white"
                            />
                        </div>
                    </div>

                    {/* Scrollable Usage Content */}
                    <div className="flex-1 overflow-y-auto p-6 py-3 min-h-0">
                        {loadingUsage ? (
                            <div className="py-12 text-center flex flex-col items-center justify-center gap-2 text-slate-400">
                                <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                                <span className="text-xs font-semibold">Loading component usage details…</span>
                            </div>
                        ) : filteredAssignments.length === 0 ? (
                            <div className="py-12 text-center flex flex-col items-center justify-center gap-2 text-slate-400">
                                <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                                </svg>
                                <p className="text-sm font-semibold text-slate-600">No active usage found</p>
                                <p className="text-xs text-slate-400">
                                    {usageSearch ? 'No assignments match your search filter.' : 'This product is currently not assigned to any workstation or employee.'}
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {filteredAssignments.map((assignment) => {
                                    const employee = assignment.computer?.employee;
                                    const computer = assignment.computer;
                                    const dept = employee?.department;

                                    return (
                                        <div
                                            key={assignment.id}
                                            onClick={() => openEmployeeSpecs(employee, computer)}
                                            className="py-3.5 flex items-center justify-between gap-4 hover:bg-indigo-50/70 px-3 rounded-2xl transition cursor-pointer group border border-transparent hover:border-indigo-100/80"
                                        >
                                            {/* Person & Department */}
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9.5 h-9.5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 border border-slate-200/60 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                                    {employee?.name ? employee.name.charAt(0).toUpperCase() : '?'}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-1.5">
                                                        <p className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 truncate transition-colors">
                                                            {employee?.name ?? 'Unassigned Employee'}
                                                        </p>
                                                        <svg className="w-4 h-4 text-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                        </svg>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                                                        {dept?.name ? (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                                                {dept.name}
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] text-slate-400">No Dept</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Workstation & IP */}
                                            <div className="text-right shrink-0">
                                                <p className="text-xs font-bold text-indigo-600 font-mono">
                                                    {computer?.name ?? 'Unknown Workstation'}
                                                </p>
                                                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                                                    {computer?.ip_address ?? computer?.mac_address ?? 'No Network IP'}
                                                </p>
                                                {assignment.serial_number && (
                                                    <span className="inline-block text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded mt-1">
                                                        S/N: {assignment.serial_number}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Sticky Footer */}
                    <div className="p-4 px-6 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between text-xs text-slate-500 sticky bottom-0 z-20 shrink-0">
                        <span>Showing {filteredAssignments.length} assigned unit(s) • Click any employee to view full computer specs</span>
                        <button
                            onClick={closeUsageModal}
                            className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl border border-slate-200 transition cursor-pointer shadow-2xs"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Employee Computer Specifications Modal */}
            <Modal isOpen={specModalOpen} onClose={() => setSpecModalOpen(false)} maxWidth="max-w-3xl">
                <div className="flex flex-col h-full max-h-[88vh]">
                    {/* Sticky Header & Workstation Tabs */}
                    <div className="p-6 pb-4 border-b border-slate-100 bg-white sticky top-0 z-20 shrink-0">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-base border border-indigo-200 shrink-0">
                                    {selectedEmployee?.name ? selectedEmployee.name.charAt(0).toUpperCase() : 'U'}
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-900 tracking-tight">
                                        {selectedEmployee?.name || 'Employee Computer Specifications'}
                                    </h3>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        {selectedEmployee?.department?.name && (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                {selectedEmployee.department.name}
                                            </span>
                                        )}
                                        <span className="text-xs text-slate-500 font-medium">Workstation Hardware Profile</span>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setSpecModalOpen(false)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Multiple Workstations Tab Selector */}
                        {employeeSpecs.length > 1 && (
                            <div className="flex items-center gap-2 overflow-x-auto pt-3 pb-1 border-t border-slate-100 mt-3">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">Workstations:</span>
                                {employeeSpecs.map((spec, idx) => (
                                    <button
                                        key={spec.id || idx}
                                        onClick={() => setActiveSpecIndex(idx)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer ${activeSpecIndex === idx
                                            ? 'bg-indigo-600 text-white shadow-xs'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                            }`}
                                    >
                                        {spec.computer_name || `PC-${spec.id}`} ({spec.ip_address || 'No IP'})
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Scrollable Content */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0">
                        {loadingEmployeeSpecs ? (
                            <div className="py-12 text-center flex flex-col items-center justify-center gap-2 text-slate-400">
                                <div className="w-7 h-7 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                                <span className="text-xs font-bold text-slate-600">Retrieving employee workstation specifications…</span>
                            </div>
                        ) : employeeSpecs.length === 0 ? (
                            <div className="py-12 text-center flex flex-col items-center justify-center gap-3 bg-slate-50/50 rounded-2xl border border-slate-200/60 p-6">
                                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
                                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-slate-800">No computer inventory record found for this employee.</p>
                                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                                        This employee currently does not have an assigned workstation or specs registered in the inventory database.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {/* Active Workstation Specs Card */}
                                {(() => {
                                    const currentSpec = employeeSpecs[activeSpecIndex] || employeeSpecs[0];
                                    const assignments = currentSpec.product_assignments || [];
                                    const findComp = (type) => assignments.find(a => a.product?.type?.toLowerCase() === type.toLowerCase());

                                    const cpu = currentSpec.cpu_name || findComp('cpu')?.product?.name || 'N/A';
                                    const motherboard = currentSpec.motherboard_name || findComp('motherboard')?.product?.name || 'N/A';
                                    const gpu = currentSpec.gpu_name || findComp('gpu')?.product?.name || 'N/A';
                                    const monitor = currentSpec.monitor_name || findComp('monitor')?.product?.name || 'N/A';
                                    const ramText = currentSpec.ram_name || 'N/A';
                                    const storageText = currentSpec.storage_name || 'N/A';

                                    return (
                                        <div className="space-y-4">
                                            {/* System Overview Banner */}
                                            <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                                                <div>
                                                    <div className="text-xs text-cyan-400 font-mono font-bold uppercase tracking-wider">Workstation Identifier</div>
                                                    <h4 className="text-base font-black tracking-tight text-white mt-0.5">
                                                        {currentSpec.computer_name || 'PC-WORKSTATION'}
                                                    </h4>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                                                    <span className="bg-slate-800 text-indigo-300 px-2.5 py-1 rounded-lg border border-slate-700 font-bold">
                                                        IP: {currentSpec.ip_address || 'Unassigned'}
                                                    </span>
                                                    <span className="bg-slate-800 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-700">
                                                        MAC: {currentSpec.mac_address || 'N/A'}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Core Specs Grid with Serial Numbers beside Titles */}
                                            {(() => {
                                                const cpuAss = findComp('cpu');
                                                const mbAss = findComp('motherboard');
                                                const gpuAss = findComp('gpu');
                                                const monAss = findComp('monitor');
                                                const ramAssList = assignments.filter(a => a.product?.type?.toLowerCase() === 'ram');
                                                const storageAssList = assignments.filter(a => a.product?.type?.toLowerCase() === 'storage');

                                                const ramSerials = ramAssList.map(a => a.serial_number).filter(Boolean).join(', ');
                                                const storageSerials = storageAssList.map(a => a.serial_number).filter(Boolean).join(', ');

                                                return (
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                        {/* CPU */}
                                                        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col justify-between gap-1">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">CPU Processor</span>
                                                                {cpuAss?.serial_number && (
                                                                    <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                                                                        S/N: {cpuAss.serial_number}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs font-extrabold text-slate-800 mt-0.5">{cpu}</p>
                                                        </div>

                                                        {/* Motherboard */}
                                                        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col justify-between gap-1">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Motherboard</span>
                                                                {mbAss?.serial_number && (
                                                                    <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                                                                        S/N: {mbAss.serial_number}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs font-extrabold text-slate-800 mt-0.5">{motherboard}</p>
                                                        </div>

                                                        {/* GPU */}
                                                        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col justify-between gap-1">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">GPU Graphics</span>
                                                                {gpuAss?.serial_number && (
                                                                    <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                                                                        S/N: {gpuAss.serial_number}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs font-extrabold text-slate-800 mt-0.5">{gpu}</p>
                                                        </div>

                                                        {/* Monitor */}
                                                        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col justify-between gap-1">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Monitor / Display</span>
                                                                {monAss?.serial_number && (
                                                                    <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                                                                        S/N: {monAss.serial_number}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs font-extrabold text-slate-800 mt-0.5">{monitor}</p>
                                                        </div>

                                                        {/* RAM */}
                                                        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col justify-between gap-1">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">RAM Memory</span>
                                                                {ramSerials && (
                                                                    <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded truncate max-w-[150px]" title={`S/N: ${ramSerials}`}>
                                                                        S/N: {ramSerials}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs font-extrabold text-slate-800 mt-0.5">{ramText}</p>
                                                        </div>

                                                        {/* Storage */}
                                                        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col justify-between gap-1">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Storage Drives</span>
                                                                {storageSerials && (
                                                                    <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded truncate max-w-[150px]" title={`S/N: ${storageSerials}`}>
                                                                        S/N: {storageSerials}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs font-extrabold text-slate-800 mt-0.5">{storageText}</p>
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    );
                                })()}
                            </div>
                        )}
                    </div>

                    {/* Sticky Footer */}
                    <div className="p-4 px-6 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between text-xs text-slate-500 sticky bottom-0 z-20 shrink-0">
                        <span>Employee Hardware Profile Audit</span>
                        <button
                            onClick={() => setSpecModalOpen(false)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition cursor-pointer shadow-xs"
                        >
                            Done
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Create / Edit Modal */}
            <Modal isOpen={modalOpen} onClose={closeModal}>
                <div className="p-6 flex flex-col gap-4">
                    <h3 className="text-lg font-bold text-slate-900">{editing ? 'Edit Product' : 'Add Product'}</h3>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Name *</label>
                        <input
                            type="text"
                            value={form.name}
                            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                            placeholder="e.g. Dell UltraSharp 27&quot;"
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Type *</label>
                        <select
                            value={form.type}
                            onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        >
                            <option value="">— Select type —</option>
                            {PRODUCT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                    {formError && <p className="text-xs text-rose-500">{formError}</p>}
                    <div className="flex justify-end gap-2 mt-2">
                        <button onClick={closeModal} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition">Cancel</button>
                        <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition disabled:opacity-50">
                            {saving ? 'Saving…' : editing ? 'Update' : 'Save'}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

