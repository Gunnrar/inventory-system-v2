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
    onBack = null,
}) {
    return (
        <div className="bg-[#eef2f6] p-3 sm:p-4 rounded-3xl shadow-[6px_6px_16px_#c8d3e2,-6px_-6px_16px_#ffffff] border border-white/50 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
            <div className="flex items-center space-x-3">
                {onBack ? (
                    <button
                        onClick={onBack}
                        className="flex items-center space-x-1.5 px-3 py-2 rounded-2xl bg-[#eef2f6] shadow-[3px_3px_8px_#c8d3e2,-3px_-3px_8px_#ffffff] hover:text-indigo-600 text-slate-700 text-xs font-black transition-all cursor-pointer"
                        title="Back to Floor Plan"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        <span>Back</span>
                    </button>
                ) : (
                    <div className="p-2.5 rounded-2xl bg-[#eef2f6] shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff] text-indigo-600 shrink-0">
                        <WorkstationIcon className="w-5 h-5" />
                    </div>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
                {/* Mode Switcher */}
                <div className="flex items-center space-x-1 bg-[#eef2f6] p-1 rounded-2xl shadow-[inset_2px_2px_5px_#c8d3e2,inset_-2px_-2px_5px_#ffffff]">
                    <button
                        onClick={() => {
                            setMode('live');
                            setBuilderTool('select');
                            setSelectedElemIds([]);
                        }}
                        className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                            mode === 'live'
                                ? 'bg-[#eef2f6] text-indigo-700 shadow-[2px_2px_5px_#c8d3e2,-2px_-2px_5px_#ffffff]'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <span>Live View</span>
                    </button>
                    {canEdit && (
                        <button
                            onClick={() => setMode('builder')}
                            className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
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

                {/* Dynamic Department Floor Dropdown (Hidden when inside Floor Plan room sandbox) */}
                {!onBack && (
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 bg-[#eef2f6] px-3.5 py-1.5 rounded-2xl shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]">
                        <span className="text-slate-500 font-bold">Department Floor:</span>
                        <select
                            value={currentZone}
                            onChange={(e) => {
                                setCurrentZone(e.target.value);
                                setSelectedElemIds([]);
                            }}
                            className="bg-[#eef2f6] text-indigo-700 text-xs font-extrabold px-2.5 py-1 rounded-xl shadow-[2px_2px_4px_#c8d3e2,-2px_-2px_4px_#ffffff] focus:outline-none cursor-pointer"
                        >
                            {departments.map(dept => (
                                <option key={dept.id} value={dept.name}>
                                    {dept.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {/* Export Map Image Button */}
                <button
                    onClick={handleExportPNG}
                    className="px-3.5 py-1.5 bg-[#eef2f6] hover:bg-slate-100 text-slate-800 shadow-[3px_3px_6px_#c8d3e2,-3px_-3px_6px_#ffffff] rounded-2xl text-xs font-black cursor-pointer transition-all flex items-center space-x-1.5"
                    title="Export current floor plan layout as high-res PNG image"
                >
                    <svg className="w-3.5 h-3.5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>Export Map (PNG)</span>
                </button>
            </div>
        </div>
    );
}
