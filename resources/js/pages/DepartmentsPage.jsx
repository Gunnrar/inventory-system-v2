import React, { useState, useMemo } from "react";
import { useDepartments } from "@/hooks/useDepartments";
import DepartmentsHeader from "@/components/departments/DepartmentsHeader";
import DepartmentsToolbar from "@/components/departments/DepartmentsToolbar";
import DepartmentsTable from "@/components/departments/DepartmentsTable";
import DepartmentFormModal from "@/components/departments/DepartmentFormModal";
import DeleteDepartmentModal from "@/components/departments/DeleteDepartmentModal";

export default function DepartmentsPage({ currentUser }) {

    const { departments, loading, create, update, remove } = useDepartments();

    const [search, setSearch] = useState("");

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingDept, setEditingDept] = useState(null);
    const [name, setName] = useState("");
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const filteredDepartments = useMemo(() => {
        if (!search.trim()) return departments;
        const q = search.toLowerCase();
        return departments.filter((d) => d.name.toLowerCase().includes(q));
    }, [departments, search]);


    function openCreateModal() {
        setEditingDept(null);
        setName("");
        setSaveError("");
        setIsModalOpen(true);
    }

    function openEditModal(dept) {
        setEditingDept(dept);
        setName(dept.name);
        setSaveError("");
        setIsModalOpen(true);
    }

    function closeModal() {
        setIsModalOpen(false);
        setEditingDept(null);
        setName("");
        setSaveError("");
    }

    async function handleSave() {
        if (!name.trim()) {
            setSaveError("Department name is required.");
            return;
        }

        setSaving(true);
        setSaveError("");
        try {
            if (editingDept) {
                await update(editingDept.id, { name: name.trim() });
            } else {
                await create({ name: name.trim() });
            }
            closeModal();
        } catch (err) {
            setSaveError(
                err.response?.data?.message ||
                Object.values(err.response?.data?.errors ?? {})[0]?.[0] ||
                "Something went wrong. Please try again."
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            await remove(deleteTarget.id);
            setDeleteTarget(null);
        } catch (err) {
            console.error(err);
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <>
            <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full font-sans">
                <DepartmentsHeader
                    total={departments.length}
                />

                <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden mt-4">
                    <DepartmentsToolbar
                        search={search}
                        onSearchChange={setSearch}
                        onAddClick={openCreateModal}
                        currentUser={currentUser}
                    />

                    <DepartmentsTable
                        departments={filteredDepartments}
                        loading={loading}
                        onEdit={openEditModal}
                        onDeleteRequest={setDeleteTarget}
                        currentUser={currentUser}
                    />

                </div>

                <DepartmentFormModal
                    isOpen={isModalOpen}
                    onClose={closeModal}
                    editingDept={editingDept}
                    name={name}
                    onNameChange={setName}
                    error={saveError}
                    saving={saving}
                    onSave={handleSave}
                />

                <DeleteDepartmentModal
                    department={deleteTarget}
                    isDeleting={isDeleting}
                    onCancel={() => setDeleteTarget(null)}
                    onConfirm={handleDelete}
                />

            </div>

        </>
    )
}