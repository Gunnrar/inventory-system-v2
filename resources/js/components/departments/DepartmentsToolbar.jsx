import React from "react";
import Button from "@/components/ui/Button";
import { hasPermission } from "@/lib/permissions";

export default function DepartmentsToolbar({ search, onSearchChange, onAddClick, currentUser }) {
    const canCreate = hasPermission(currentUser, "departments", "create");

    return (
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex flex-col lg:flex-row lg:items-center gap-4 flex-grow max-w-4xl">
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
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search departments..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-300 transition"
                    />
                </div>
            </div>
            {canCreate && (
                <Button
                    variant="primary"
                    size="md"
                    onClick={onAddClick}
                    className="inline-flex items-center space-x-2"
                >
                    <span>Add Department</span>
                </Button>
            )}
        </div>
    );
}