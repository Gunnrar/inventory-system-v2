import React, { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';

function AssignmentModal({ computer, onClose, onSaved }) {
    const [products, setProducts] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [form, setForm] = useState({ product_id: '', serial_number: '' });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get('/api/products').then(r => setProducts(r.data)).catch(() => { });
        setAssignments(computer?.product_assignments ?? []);
    }, [computer]);

    async function handleAdd() {
        if (!form.product_id) { setError('Select a product.'); return; }
        setSaving(true); setError('');
        try {
            const r = await api.post('/api/product-assignments', {
                product_id: Number(form.product_id),
                computer_id: computer.id,
                serial_number: form.serial_number || null,
            });
            setAssignments(prev => [...prev, r.data]);
            setForm({ product_id: '', serial_number: '' });
            onSaved();
        } catch (e) {
            setError(e.response?.data?.message ?? 'Failed to assign product.');
        } finally { setSaving(false); }
    }

    async function handleRemove(id) {
        try {
            await api.delete(`/api/product-assignments/${id}`);
            setAssignments(prev => prev.filter(a => a.id !== id));
            onSaved();
        } catch (e) {
            setError('Failed to remove assignment.');
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">Manage Products</h3>
                    <span className="text-xs font-mono text-slate-400">{computer?.mac_address}</span>
                </div>

                {/* Existing assignments */}
                <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
                    {assignments.length === 0
                        ? <p className="text-sm text-slate-400 italic">No products assigned yet.</p>
                        : assignments.map(a => (
                            <div key={a.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm">
                                <div>
                                    <span className="font-semibold text-slate-800">{a.product?.name}</span>
                                    {a.serial_number && <span className="ml-2 text-xs text-slate-400 font-mono">{a.serial_number}</span>}
                                </div>
                                <button onClick={() => handleRemove(a.id)} className="text-rose-400 hover:text-rose-600 transition text-xs font-bold ml-4">Remove</button>
                            </div>
                        ))
                    }
                </div>

                {/* Add new */}
                <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Assign a product</p>
                    <select
                        value={form.product_id}
                        onChange={e => setForm(f => ({ ...f, product_id: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                        <option value="">— Select product —</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.type})</option>)}
                    </select>
                    <input
                        type="text"
                        placeholder="Serial number (optional)"
                        value={form.serial_number}
                        onChange={e => setForm(f => ({ ...f, serial_number: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-mono"
                    />
                    {error && <p className="text-xs text-rose-500">{error}</p>}
                    <div className="flex justify-end gap-2">
                        <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition">Close</button>
                        <button onClick={handleAdd} disabled={saving} className="px-4 py-2 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition disabled:opacity-50">
                            {saving ? 'Saving…' : 'Assign'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function ComputersManagement() {
    const [computers, setComputers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [assignTarget, setAssignTarget] = useState(null);

    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const r = await api.get('/api/computers');
            setComputers(r.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    const filtered = computers.filter(c => {
        const q = search.toLowerCase();
        return (
            c.name?.toLowerCase().includes(q) ||
            c.mac_address?.toLowerCase().includes(q) ||
            c.ip_address?.toLowerCase().includes(q) ||
            c.employee?.name?.toLowerCase().includes(q) ||
            c.employee?.department?.name?.toLowerCase().includes(q)
        );
    });

    return (
        <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Computers</h1>
                <p className="text-sm text-slate-500 mt-0.5">Registered computers and their assigned hardware products.</p>
            </div>

            {/* Search */}
            <div className="relative max-w-sm">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" /></svg>
                <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search by name, MAC, IP, employee…"
                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white"
                />
            </div>

            {/* Table (Read-only list, no edit/delete buttons) */}
            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50/30 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-200">
                                <th className="px-5 py-3">Name</th>
                                <th className="px-5 py-3">MAC Address</th>
                                <th className="px-5 py-3">IP Address</th>
                                <th className="px-5 py-3">Employee</th>
                                <th className="px-5 py-3">Department</th>
                                <th className="px-5 py-3">Products</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-400">Loading…</td></tr>
                            ) : filtered.length === 0 ? (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-400">No computers found.</td></tr>
                            ) : filtered.map(comp => (
                                <tr key={comp.id} className="hover:bg-slate-50/60 transition-colors">
                                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">{comp.name || <span className="text-slate-300 italic">—</span>}</td>
                                    <td className="px-5 py-4 text-sm font-mono font-semibold text-slate-800">{comp.mac_address}</td>
                                    <td className="px-5 py-4 text-sm text-slate-600 font-mono">{comp.ip_address || <span className="text-slate-300 italic">—</span>}</td>
                                    <td className="px-5 py-4 text-sm text-slate-700">{comp.employee?.name ?? <span className="text-slate-300 italic">Unassigned</span>}</td>
                                    <td className="px-5 py-4 text-sm text-slate-600">{comp.employee?.department?.name ?? <span className="text-slate-300 italic">—</span>}</td>
                                    <td className="px-5 py-4">
                                        <button onClick={() => setAssignTarget(comp)} className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition">
                                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" /></svg>
                                            {comp.product_assignments?.length ?? 0} assigned
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {assignTarget && (
                <AssignmentModal
                    computer={assignTarget}
                    onClose={() => setAssignTarget(null)}
                    onSaved={fetchAll}
                />
            )}
        </div>
    );
}
