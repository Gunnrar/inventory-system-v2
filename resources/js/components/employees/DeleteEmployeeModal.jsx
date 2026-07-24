import React from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { AlertTriangle } from 'lucide-react';

export default function DeleteEmployeeModal({ employee, isDeleting, onCancel, onConfirm }) {
    return (
        <Modal isOpen={!!employee} onClose={onCancel}>
            <div className="p-6 w-full max-w-md">
                <div className="w-12 h-12 mb-5 rounded-full bg-rose-50 flex items-center justify-center mx-auto"><AlertTriangle className="w-6 h-6 text-rose-500" /></div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Remove Employee</h3>
                <p className="text-sm text-slate-500">
                    Are you sure you want to delete employee: {" "}
                    <span className="font-semibold">{employee?.name}</span>? This can&apos;t be undone.
                </p>
                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="secondary" onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button variant="danger" onClick={onConfirm} disabled={isDeleting}>
                        {isDeleting ? "Deleting..." : "Delete"}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}