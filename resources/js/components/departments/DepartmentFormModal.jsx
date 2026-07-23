import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";

/**
 * DepartmentFormModal
 * Handles both create and edit — pass `editingDept` to switch into edit mode
 * (prefilled name, "Update" button label).
 *
 * Props:
 * - isOpen, onClose
 * - editingDept: object | null
 * - name, onNameChange
 * - error, saving
 * - onSave
 */
export default function DepartmentFormModal({
    isOpen,
    onClose,
    editingDept,
    name,
    onNameChange,
    error,
    saving,
    onSave,
}) {
    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <div className="p-6 w-full max-w-md">
                <h3 className="text-lg font-bold text-slate-900 mb-4">
                    {editingDept ? "Edit Department" : "Add Department"}
                </h3>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Department Name
                </label>
                <input
                    type="text"
                    value={name}
                    onChange={(e) => onNameChange(e.target.value)}
                    placeholder="e.g. Operations"
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
                {error && <p className="mt-2 text-xs text-rose-500">{error}</p>}
                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button variant="primary" onClick={onSave} disabled={saving}>
                        {saving ? "Saving..." : editingDept ? "Update" : "Save"}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}