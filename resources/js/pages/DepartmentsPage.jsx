import React, { useState, useMemo, useEffect } from 'react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { getDepartments, createDepartment } from '@/lib/departments';

export default function DepartmentsPage() {
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newDeptName, setNewDeptName] = useState('');
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');
    const [editingDept, setEditingDept] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        loadDepartments();
    }, []);

    function loadDepartments() {
        setLoading(true);
        getDepartments()
            .then(setDepartments)
            .finally(() => setLoading(false));
    }

    const filteredDepartments = useMemo(() => {
        if (!search.trim()) return departments;
        const q = search.toLowerCase();
        return departments.filter((d) => d.name.toLowerCase().includes(q));
    }, [departments, search]);

    async function handleSave() {
        if (!newDeptName.trim()) {
            setSaveError('Department name is required.');
            return;
        }

        setSaving(true);
        setSaveError('');
        try {
            const newDept = await createDepartment({ name: newDeptName.trim() });
            setDepartments((prev) => [...prev, newDept]);
            setIsModalOpen(false);
            setNewDeptName('');
        } catch (err) {
            setSaveError(
                err.response?.data?.message ||
                err.response?.data?.errors?.name?.[0] ||
                'Something went wrong. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    }

    function openEditModal(dept) {
        setEditingDept(dept);
        setNewDeptName(dept.name);
        setIsModalOpen(true);
    }

    function openCreateModal() {
        setEditingDept(null);
        setNewDeptName('');
        setIsModalOpen(true);
    }

    async function handleSave() {
        if (!newDeptName.trim()) {
            setSaveError('Department name is required.');
            return;
        }

        setSaving(true);
        setSaveError('');
        try {
            if (editingDept) {
                const updated = await updateDepartment(editingDept.id, { name: newDeptName.trim() });
                setDepartments((prev) =>
                    prev.map((d) => (d.id === updated.id ? updated : d))
                );
            } else {
                const newDept = await createDepartment({ name: newDeptName.trim() });
                setDepartments((prev) => [...prev, newDept]);
            }
            setIsModalOpen(false);
            setNewDeptName('');
            setEditingDept(null);
        } catch (err) {
            setSaveError(
                err.response?.data?.message ||
                err.response?.data?.errors?.name?.[0] ||
                'Something went wrong. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            await deleteDepartment(deleteTarget.id);
            setDepartments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
            setDeleteTarget(null);
        } catch (err) {
            console.error(err);
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <>
            <header className="sticky top-4 z-30 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl md:rounded-3xl p-5 shadow-sm shadow-slate-200/40 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all">
                <div>
                    <h2 className="text-2xl font-black tracking-tight text-slate-900">Departments</h2>
                    <span className="text-xs text-slate-500 font-medium">Golden Arrow Solution Inc.</span>
                </div>
                <div className="flex items-center space-x-3">
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full">
                        {departments.length} total
                    </span>
                </div>
            </header>

            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden mt-4">
                {/* Toolbar */}
                <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/50">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4 flex-grow max-w-4xl">
                        {/* Search */}
                        <div className="relative w-full max-w-xs">
                            <svg
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z"
                                />
                            </svg>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search departments..."
                                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-300 transition"
                            />
                        </div>
                    </div>
                    <Button
                        variant="primary"
                        size="md"
                        onClick={openCreateModal}
                        className="inline-flex items-center space-x-2"
                    >
                        <span>Add Department</span>
                    </Button>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/30 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-200">
                                <th className="px-5 py-3">Department</th>
                                <th className="px-5 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={2} className="px-5 py-10 text-center text-sm text-slate-400">
                                        Loading...
                                    </td>
                                </tr>
                            ) : filteredDepartments.length === 0 ? (
                                <tr>
                                    <td colSpan={2} className="px-5 py-10 text-center text-sm text-slate-400">
                                        No departments found.
                                    </td>
                                </tr>
                            ) : (
                                filteredDepartments.map((dept) => (
                                    <tr key={dept.id} className="hover:bg-slate-50/60 transition-colors">
                                        <td className="px-5 py-4 text-sm font-semibold text-slate-900">
                                            {dept.name}
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <button className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition">
                                                Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add Department Modal */}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
                <div className="p-6 w-full max-w-md">
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Add Department</h3>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Department Name
                    </label>
                    <input
                        type="text"
                        value={newDeptName}
                        onChange={(e) => setNewDeptName(e.target.value)}
                        placeholder="e.g. Operations"
                        className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                    {saveError && (
                        <p className="mt-2 text-xs text-rose-500">{saveError}</p>
                    )}
                    <div className="flex justify-end gap-2 mt-6">
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setIsModalOpen(false);
                                setNewDeptName('');
                                setSaveError('');
                            }}
                        >
                            Cancel
                        </Button>
                        <Button variant="primary" onClick={handleSave} disabled={saving}>
                            {saving ? 'Saving...' : 'Save'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
}