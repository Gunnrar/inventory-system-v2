import React, { useEffect, useRef } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { useDepartmentOptions } from "@/hooks/useDepartmentOptions";

export default function EmployeeFormModal({
    isOpen,
    onClose,
    editingEmployee,
    employees,
    form,
    onFieldChange,
    error,
    saving,
    onSave,
}) {
    const { departments, loading: loadingDepartments } = useDepartmentOptions();
    const nameInputRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    nameInputRef.current?.focus();
                });
            });
        }
    }, [isOpen]);

    function handleSubmit(e) {
        e.preventDefault();
        onSave();
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <form onSubmit={handleSubmit} className="p-6 w-full max-w-md flex flex-col gap-4">
                <h3 className="text-lg font-bold text-slate-900">
                    {editingEmployee ? "Edit Employee" : "Add Employee"}
                </h3>

                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Name
                    </label>
                    <input
                        ref={nameInputRef}
                        type="text"
                        value={form.name}
                        onChange={(e) => onFieldChange("name", e.target.value)}
                        placeholder="e.g. Juan Dela Cruz"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Department
                    </label>
                    <select
                        value={form.department_id ?? ""}
                        onChange={(e) => onFieldChange("department_id", e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    >
                        <option value="">{loadingDepartments ? "Loading..." : "Unassigned"}</option>
                        {departments.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                                {dept.name}
                            </option>
                        ))}
                    </select>
                </div>

                {error && <p className="text-xs text-rose-500">{error}</p>}

                <div className="flex justify-end gap-2 mt-2">
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button variant="primary" type="submit" disabled={saving}>
                        {saving ? "Saving..." : editingEmployee ? "Update" : "Save"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}