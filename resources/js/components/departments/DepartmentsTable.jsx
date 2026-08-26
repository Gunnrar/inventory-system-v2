import React from "react";
import { Edit2, Trash2 } from 'lucide-react';
import Button from '../ui/Button';
import { hasPermission } from '@/lib/permissions';

export default function DepartmentsTable({ departments, loading, onEdit, onDeleteRequest, currentUser }) {
    const canEdit = hasPermission(currentUser, 'departments', 'edit');
    const canDelete = hasPermission(currentUser, 'departments', 'delete');

    return (
        <div className="overflow-x-auto max-h-[60vh]">
            <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10">
                    <tr className="bg-slate-50/80 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-200">
                        <th className="px-5 py-3">Department</th>
                        <th className="px-5 py-3">Employees</th>
                        {(canEdit || canDelete) && <th className="px-5 py-3 text-right">Actions</th>}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {loading ? (
                        <tr>
                            <td colSpan={canEdit || canDelete ? 3 : 2} className="px-5 py-10 text-center text-sm text-slate-400">
                                Loading...
                            </td>
                        </tr>
                    ) : departments.length === 0 ? (
                        <tr>
                            <td colSpan={canEdit || canDelete ? 3 : 2} className="px-5 py-10 text-center text-sm text-slate-400">
                                No departments found.
                            </td>
                        </tr>
                    ) : (
                        departments.map((dept) => (
                            <tr key={dept.id} className="hover:bg-slate-50/60 transition-colors">
                                <td className="px-5 py-4 text-sm font-semibold text-slate-900">{dept.name}</td>
                                <td className="px-5 py-4 text-sm text-slate-600">{dept.employees_count}</td>
                                {(canEdit || canDelete) && (
                                    <td className="px-5 py-4 text-right space-x-3">
                                        {canEdit && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onEdit(dept)}
                                                className="h-8 w-8 p-0 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                                            >
                                                <Edit2 className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                        {canDelete && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onDeleteRequest(dept)}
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