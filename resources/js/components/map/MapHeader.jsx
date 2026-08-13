import React from 'react';
import { WorkstationIcon } from './MapIcons';

export default function MapHeader({
    mode,
    setMode,
    canEdit,
    setBuilderTool,
    setSelectedElemIds,
    currentZone,
    setCurrentZone,
    departments,
    handleExportPNG,
}) {
    return (
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
                <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 shrink-0">
                    <WorkstationIcon className="w-6 h-6" />
                </div>
                <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
                        <span>Office Floor Map</span>
                    </h2>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                {/* Mode Switcher */}
                <div className="flex items-center space-x-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/70">
                    <button
                        onClick={() => {
                            setMode('live');
                            setBuilderTool('select');
                            setSelectedElemIds([]);
                        }}
                        className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                            mode === 'live'
                                ? 'bg-white text-indigo-700 shadow-xs border border-slate-200'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <span>Live View</span>
                    </button>
                    {canEdit && (
                        <button
                            onClick={() => setMode('builder')}
                            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                                mode === 'builder'
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            <span>Edit Room Layout</span>
                        </button>
                    )}
                </div>

                {/* Save & Exit Builder Button */}
                {canEdit && mode === 'builder' && (
                    <button
                        onClick={() => {
                            setMode('live');
                            setBuilderTool('select');
                            setSelectedElemIds([]);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-black cursor-pointer shadow-sm transition-all flex items-center space-x-1.5"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        <span>Save & Exit Layout Editor</span>
                    </button>
                )}

                {/* Dynamic Department Floor Dropdown */}
                <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 bg-slate-50 px-3.5 py-1.5 rounded-2xl border border-slate-200/80">
                    <span className="text-slate-500 font-bold">Department Floor:</span>
                    <select
                        value={currentZone}
                        onChange={(e) => {
                            setCurrentZone(e.target.value);
                            setSelectedElemIds([]);
                        }}
                        className="bg-white text-indigo-700 text-xs font-extrabold px-2.5 py-1 rounded-xl border border-slate-200 focus:outline-none cursor-pointer"
                    >
                        {departments.map(dept => (
                            <option key={dept.id} value={dept.name}>
                                {dept.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Export Map Image Button */}
                <button
                    onClick={handleExportPNG}
                    className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-black cursor-pointer shadow-xs transition-all flex items-center space-x-1.5"
                    title="Export current floor plan layout as high-res PNG image"
                >
                    <svg className="w-3.5 h-3.5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>Export Map (PNG)</span>
                </button>
            </div>
        </div>
    );
}
