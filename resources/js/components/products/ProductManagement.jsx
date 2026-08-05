import React, { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { hasPermission } from '@/lib/permissions';

const EMPTY_FORM = { name: '', type: '' };

const PRODUCT_TYPES = ['Monitor', 'Keyboard', 'Mouse', 'Headset', 'Storage', 'RAM', 'GPU', 'CPU', 'Motherboard', 'UPS', 'Printer', 'Scanner', 'Other'];

function Modal({ isOpen, onClose, children }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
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
    function openEdit(product) {
        setEditing(product);
        setForm({ name: product.name, type: product.type });
        setFormError('');
        setModalOpen(true);
    }
    function closeModal() { setModalOpen(false); setEditing(null); setForm(EMPTY_FORM); }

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

    async function handleDelete(id) {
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

    return (
        <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Products</h1>
                    <p className="text-sm text-slate-500 mt-0.5">Manage hardware and peripherals in the inventory.</p>
                </div>
                {canCreate && (
                    <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-md shadow-indigo-200/50 transition cursor-pointer">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                        Add Product
                    </button>
                )}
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

                {/* Type Filter Pills (matching dashboard filter design) */}
                <div className="flex items-center bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/60 flex-wrap gap-1">
                    {['All', ...allTypes].map(t => {
                        const isSelected = (!filterType && t === 'All') || filterType === t;
                        return (
                            <button
                                key={t}
                                onClick={() => setFilterType(t === 'All' ? '' : t)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    isSelected ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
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
                                <th className="px-5 py-3 text-right">Count</th>
                                {(canEdit || canDelete) && <th className="px-5 py-3 text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={canEdit || canDelete ? 3 : 2} className="px-5 py-10 text-center text-sm text-slate-400">Loading…</td></tr>
                            ) : filtered.length === 0 ? (
                                <tr><td colSpan={canEdit || canDelete ? 3 : 2} className="px-5 py-10 text-center text-sm text-slate-400">No products found.</td></tr>
                            ) : filtered.map(product => (
                                <tr key={product.id} className="hover:bg-slate-50/60 transition-colors">
                                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">{product.name}</td>
                                    <td className="px-5 py-4">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                                            {product.type}
                                        </span>
                                    </td>
                                    <td className="px-5 py-4 text-right">
                                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                            {product.product_assignments_count ?? product.count ?? 1}
                                        </span>
                                    </td>
                                    {(canEdit || canDelete) && (
                                        <td className="px-5 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                {canEdit && <button onClick={() => openEdit(product)} className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer">Edit</button>}
                                                {canDelete && <button onClick={() => handleDelete(product.id)} className="px-3 py-1.5 text-xs font-semibold text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer">Delete</button>}
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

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
