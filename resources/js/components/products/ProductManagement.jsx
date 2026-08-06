import React, { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { hasPermission } from '@/lib/permissions';

const EMPTY_FORM = { name: '', type: '' };

const PRODUCT_TYPES = ['Monitor', 'Keyboard', 'Mouse', 'Headset', 'Storage', 'RAM', 'GPU', 'CPU', 'Motherboard', 'UPS', 'Printer', 'Scanner', 'Other'];

function Modal({ isOpen, onClose, children, maxWidth = 'max-w-md' }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
            <div className={`bg-white rounded-2xl shadow-2xl w-full ${maxWidth} overflow-hidden`} onClick={(e) => e.stopPropagation()}>
                {children}
            </div>
        </div>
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

    const allTypes = Array.from(new Set(products.map(p => p.type))).sort();

    const filtered = products.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.type.toLowerCase().includes(search.toLowerCase());
        const matchesType = !filterType || p.type === filterType;
        return matchesSearch && matchesType;
    });

    const canCreate = hasPermission(currentUser, 'products', 'create');
    const canEdit = hasPermission(currentUser, 'products', 'edit');
    const canDelete = hasPermission(currentUser, 'products', 'delete');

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
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Products</h1>
                    <p className="text-sm text-slate-500 mt-0.5">Click any product to view active users and workstations assigned to it.</p>
                </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" /></svg>
                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search products…"
                        className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm font-medium text-slate-800"
                    />
                </div>

                {/* Type Filter Pills */}
                <div className="flex items-center bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/60 flex-wrap gap-1">
                    {['All', ...allTypes].map(t => {
                        const isSelected = (!filterType && t === 'All') || filterType === t;
                        return (
                            <button
                                key={t}
                                onClick={() => setFilterType(t === 'All' ? '' : t)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${isSelected ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                                    }`}
                            >
                                {t === 'All' ? 'All Types' : t}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Table */}
            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50/30 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-200">
                                <th className="px-5 py-3">Product Name</th>
                                <th className="px-5 py-3">Type</th>
                                <th className="px-5 py-3 text-center">In Use</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={3} className="px-5 py-10 text-center text-sm text-slate-400">Loading…</td></tr>
                            ) : filtered.length === 0 ? (
                                <tr><td colSpan={3} className="px-5 py-10 text-center text-sm text-slate-400">No products found.</td></tr>
                            ) : filtered.map(product => (
                                <tr
                                    key={product.id}
                                    onClick={() => openUsageModal(product)}
                                    className="hover:bg-indigo-50/40 transition-colors cursor-pointer group"
                                >
                                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                                        <div className="flex items-center gap-2">
                                            <span className="group-hover:text-indigo-600 group-hover:underline transition-colors">
                                                {product.name}
                                            </span>
                                            <span className="opacity-0 group-hover:opacity-100 text-indigo-500 text-xs font-normal transition-opacity">
                                                (Click to view users)
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-5 py-4">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                                            {product.type}
                                        </span>
                                    </td>
                                    <td className="px-5 py-4 text-center">
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 group-hover:bg-indigo-100 group-hover:text-indigo-800 transition-colors">
                                            {product.product_assignments_count ?? 0} assigned
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* People / Usage Modal */}
            <Modal isOpen={usageModalOpen} onClose={closeUsageModal} maxWidth="max-w-3xl">
                <div className="p-6 flex flex-col gap-5">
                    {/* Header */}
                    <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-lg border border-indigo-100">
                                {selectedProduct?.name?.charAt(0)?.toUpperCase() ?? 'P'}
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

                    {/* Search inside modal */}
                    <div className="relative">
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

                    {/* Usage Content */}
                    <div className="max-h-96 overflow-y-auto pr-1">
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
                                        <div key={assignment.id} className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 px-2 rounded-xl transition">
                                            {/* Person & Department */}
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 border border-slate-200/60">
                                                    {employee?.name ? employee.name.charAt(0).toUpperCase() : '?'}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-bold text-slate-900 truncate">
                                                        {employee?.name ?? 'Unassigned Employee'}
                                                    </p>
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

                    {/* Footer */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <span>Showing {filteredAssignments.length} assigned unit(s)</span>
                        <button
                            onClick={closeUsageModal}
                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
                        >
                            Close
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
