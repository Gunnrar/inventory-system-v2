import React from "react";
import { Edit2, Trash2 } from 'lucide-react';
import Button from '../ui/Button';
import { hasPermission } from '@/lib/permissions';

export default function EmployeesTable({ employees, loading, onEdit, onDeleteRequest, currentUser }) {
    const canEdit = hasPermission(currentUser, 'employees', 'edit');
    const canDelete = hasPermission(currentUser, 'employees', 'delete');

    return (
        <div className="overflow-x-auto max-h-[60vh]">
            <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10">
                    <tr className="bg-slate-50/80 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-200">
                        <th className="px-5 py-3">Employee</th>
                        <th className="px-5 py-3">Department</th>
                        {(canEdit || canDelete) && <th className="px-10 py-3 text-right">Actions</th>}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {loading ? (
                        <tr>
                            <td colSpan={canEdit || canDelete ? 3 : 2} className="px-5 py-10 text-center text-sm text-slate-400">
                                Loading...
                            </td>
                        </tr>
                    ) : employees.length === 0 ? (
                        <tr>
                            <td colSpan={canEdit || canDelete ? 3 : 2} className="px-5 py-10 text-center text-sm text-slate-400">
                                No employees found.
                            </td>
                        </tr>
                    ) : (
                        employees.map((emp) => (
                            <tr key={emp.id} className="hover:bg-slate-50/60 transition-colors">
                                <td className="px-5 py-4 text-sm font-semibold text-slate-900">{emp.name}</td>
                                <td className="px-5 py-4 text-sm text-slate-600">
                                    {emp.department?.name ?? (
                                        <span className="text-slate-400 italic">Unassigned</span>
                                    )}
                                </td>
                                {(canEdit || canDelete) && (
                                    <td className="px-5 py-4 text-right space-x-3">
                                        {canEdit && (
                                            <Button
                                                onClick={() => onEdit(emp)}
                                                variant="ghost"
                                                size="sm"
                                                className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
                                            >
                                                <Edit2 className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                        {canDelete && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onDeleteRequest(emp)}
                                                className="text-xs font-semibold text-rose-500 hover:text-rose-700 transition"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                    </td>
                                )}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}