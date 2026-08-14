import React, { useState, useMemo } from "react";
import { useEmployees } from "@/hooks/useEmployees";
import EmployeesHeader from "@/components/employees/EmployeesHeader";
import EmployeesToolbar from "@/components/employees/EmployeesToolbar";
import EmployeesTable from "@/components/employees/EmployeesTable";
import EmployeeFormModal from "@/components/employees/EmployeeFormModal";
import DeleteEmployeeModal from "@/components/employees/DeleteEmployeeModal";

const EMPTY_FORM = { name: "", department_id: "" };

export default function EmployeesPage({ currentUser }) {
    const { employees, loading, create, update, remove } = useEmployees();
    const [search, setSearch] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const filteredEmployees = useMemo(() => {
        if (!search.trim()) return employees;
        const q = search.toLowerCase();
        return employees.filter(
            (e) =>
                e.name.toLowerCase().includes(q) ||
                e.department?.name?.toLowerCase().includes(q)
        );
    }, [employees, search]);

    function openCreateModal() {
        setEditingEmployee(null);
        setForm(EMPTY_FORM);
        setSaveError("");
        setIsModalOpen(true);
    }

    function openEditModal(emp) {
        setEditingEmployee(emp);
        setForm({ name: emp.name, department_id: emp.department_id ?? "" });
        setSaveError("");
        setIsModalOpen(true);
    }

    function closeModal() {
        setIsModalOpen(false);
        setEditingEmployee(null);
        setForm(EMPTY_FORM);
        setSaveError("");
    }

    function handleFieldChange(field, val) {
        setForm((prev) => ({ ...prev, [field]: val }));
    }

    async function handleSave() {
        if (!form.name.trim()) {
            setSaveError("Employee name is required.");
            return;
        }
        setSaving(true);
        setSaveError("");
        try {
            const payload = {
                name: form.name.trim(),
                department_id: form.department_id ? Number(form.department_id) : null,
            };
            if (editingEmployee) {
                await update(editingEmployee.id, payload);
            } else {
                await create(payload);
            }
            closeModal();
        } catch (err) {
            setSaveError(
                err.response?.data?.message ??
                Object.values(err.response?.data?.errors ?? {})[0]?.[0] ??
                "Failed to save employee."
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
                <EmployeesHeader total={employees.length} />

                <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden mt-4">
                    <EmployeesToolbar
                        search={search}
                        onSearchChange={setSearch}
                        onAddClick={openCreateModal}
                        currentUser={currentUser}
                    />
                    <EmployeesTable
                        employees={filteredEmployees}
                        loading={loading}
                        onEdit={openEditModal}
                        onDeleteRequest={setDeleteTarget}
                        currentUser={currentUser}
                    />
                </div>

                <EmployeeFormModal
                    isOpen={isModalOpen}
                    onClose={closeModal}
                    editingEmployee={editingEmployee}
                    employees={employees}
                    form={form}
                    onFieldChange={handleFieldChange}
                    error={saveError}
                    saving={saving}
                    onSave={handleSave}
                />

                <DeleteEmployeeModal
                    employee={deleteTarget}
                    isDeleting={isDeleting}
                    onCancel={() => setDeleteTarget(null)}
                    onConfirm={handleDelete}
                />
            </div>

        </>
    );
}