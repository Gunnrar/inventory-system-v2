import React from 'react';
import { Search, RotateCcw } from 'lucide-react';
import Input from '../ui/Input';
import Button from '../ui/Button';

export default function UserFilters({
    filters,
    onChange,
    onClear,
}) {
    const handleSearchChange = (e) => {
        onChange({ ...filters, search: e.target.value });
    };

    const handleRoleChange = (e) => {
        onChange({ ...filters, role: e.target.value });
    };

    const handleStatusChange = (e) => {
        onChange({ ...filters, status: e.target.value });
    };

    const hasActiveFilters = filters.search || filters.role || filters.status;

    return (
        <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm flex flex-col md:flex-row md:items-end gap-4 transition-all duration-200">
            {/* Search Input */}
            <div className="flex-1 relative">
                <label className="text-xs font-semibold text-slate-700 tracking-wide block mb-1.5">
                    Search User
                </label>
                <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Search className="h-4 w-4" />
                    </span>
                    <input
                        type="text"
                        placeholder="Search by name, username, or email..."
                        value={filters.search}
                        onChange={handleSearchChange}
                        className="w-full pl-9 pr-4 py-2 text-sm text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all duration-200"
                    />
                </div>
            </div>

            {/* Role Filter */}
            <div className="w-full md:w-48">
                <label className="text-xs font-semibold text-slate-700 tracking-wide block mb-1.5">
                    Filter by Role
                </label>
                <select
                    value={filters.role}
                    onChange={handleRoleChange}
                    className="w-full px-3 py-2 text-sm text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all duration-200"
                >
                    <option value="">All Roles</option>
                    <option value="IT Administrator">IT Administrator</option>
                    <option value="IT Support Staff">IT Support Staff</option>
                </select>
            </div>

            {/* Status Filter */}
            <div className="w-full md:w-48">
                <label className="text-xs font-semibold text-slate-700 tracking-wide block mb-1.5">
                    Filter by Status
                </label>
                <select
                    value={filters.status}
                    onChange={handleStatusChange}
                    className="w-full px-3 py-2 text-sm text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all duration-200"
                >
                    <option value="">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                </select>
            </div>

            {/* Reset Button */}
            {hasActiveFilters && (
                <div className="flex justify-end">
                    <Button
                        variant="outline"
                        onClick={onClear}
                        icon={RotateCcw}
                        className="w-full md:w-auto h-[38px] border-dashed text-slate-500 border-slate-300 hover:text-indigo-600 hover:border-indigo-300"
                    >
                        Reset
                    </Button>
                </div>
            )}
        </div>
    );
}
