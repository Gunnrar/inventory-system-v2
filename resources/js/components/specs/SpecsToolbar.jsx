import React from 'react';

// Table toolbar: search box, department filter pills and result count.
export default function SpecsToolbar({
    search,
    onSearchChange,
    deptFilter,
    onDeptFilterChange,
    departmentsList,
    shownCount,
    totalCount,
}) {
    return (
        <div className="p-6 sm:p-7 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
            <div className="flex flex-col lg:flex-row lg:items-center gap-4 flex-grow max-w-4xl">
                {/* Search */}
                <div className="relative flex-grow">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </span>
                    <input type="text" value={search} onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search by IP, MAC, name, user, CPU, GPU..."
                        className="block w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl text-sm placeholder-slate-400 font-medium transition-all outline-none text-slate-800" />
                </div>
                {/* Dept filter pills */}
                <div className="relative">
                    <select
                        value={deptFilter}
                        onChange={(e) => onDeptFilterChange(e.target.value)}
                        className="appearance-none bg-slate-100/80 border border-slate-200/60 rounded-xl pl-4 pr-9 py-2.5 text-xs font-bold text-slate-700 cursor-pointer outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20"
                    >
                        <option value="All">All Departments</option>
                        {departmentsList.map((d) => (
                            <option key={d.name} value={d.name}>{d.name}</option>
                        ))}
                    </select>
                    <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </div>
            <div className="text-right text-xs font-bold text-slate-400 tracking-wide font-mono uppercase">
                Showing {shownCount} of {totalCount} IPs
            </div>
        </div>
    );
}