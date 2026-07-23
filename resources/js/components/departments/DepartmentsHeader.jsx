import React from "react";

export default function DepartmentsHeader({ total }) {
    return (
        <header className="sticky top-4 z-30 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl md:rounded-3xl p-5 shadow-sm shadow-slate-200/40 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all">
            <div>
                <h2 className="text-2xl font-black tracking-tight text-slate-900">Departments</h2>
                <span className="text-xs text-slate-500 font-medium">Golden Arrow Solution Inc.</span>
            </div>
            <div className="flex items-center space-x-3">
                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full">
                    {total} total
                </span>
            </div>
        </header>
    );
}