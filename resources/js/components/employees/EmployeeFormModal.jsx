import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import MacAddressField from "@/components/employees/MacAddressField";
import { useDepartmentOptions } from "@/hooks/useDepartmentOptions";

/**
 * EmployeeFormModal
 * Handles both create and edit. Pass `editingEmployee` to switch into edit
 * mode (prefilled values, "Update" button label).
 *
 * Props:
 * - isOpen, onClose
 * - editingEmployee: object | null
 * - form: { name, department_id, mac_address }
 * - onFieldChange: (field: string, value: string) => void
 * - error, saving
 * - onSave
 */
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

    const takenMacAddresses = employees
        .filter((e) => e.id !== editingEmployee?.id)
        .map((e) => e.mac_address)
        .filter(Boolean);

    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <div className="p-6 w-full max-w-md flex flex-col gap-4">
                <h3 className="text-lg font-bold text-slate-900">
                    {editingEmployee ? "Edit Employee" : "Add Employee"}
                </h3>

                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Name
                    </label>
                    <input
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

                <MacAddressField
                    value={form.mac_address}
                    onChange={(value) => onFieldChange("mac_address", value)}
                    takenMacAddresses={takenMacAddresses}
                />

                {error && <p className="text-xs text-rose-500">{error}</p>}

                <div className="flex justify-end gap-2 mt-2">
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button variant="primary" onClick={onSave} disabled={saving}>
                        {saving ? "Saving..." : editingEmployee ? "Update" : "Save"}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}