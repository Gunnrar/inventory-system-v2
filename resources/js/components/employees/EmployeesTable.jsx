import React from "react";

export default function EmployeesTable({ employees, loading }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-slate-50/30 text-slate-400 text-[11px] font-bold tracking-wider uppercase border-b border-slate-200">
                        <th className="px-5 py-3">Employee</th>
                        <th className="px-5 py-3">Department</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {loading ? (
                        <tr>
                            <td colSpan={2} className="px-5 py-10 text-center text-sm text-slate-400">
                                Loading...
                            </td>
                        </tr>
                    ) : employees.length === 0 ? (
                        <tr>
                            <td colSpan={2} className="px-5 py-10 text-center text-sm text-slate-400">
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
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}