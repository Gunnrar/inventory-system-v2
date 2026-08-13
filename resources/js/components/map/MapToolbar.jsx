import React from 'react';
import { CursorIcon, PenIcon, TextIcon, ZoomInIcon, ZoomOutIcon, PALETTE_COLORS } from './MapIcons';

export default function MapToolbar({
    canEdit,
    mode,
    selectedElemIds,
    setSelectedElemIds,
    handleBulkDelete,
    builderTool,
    setBuilderTool,
    penColor,
    setPenColor,
    penWidth,
    setPenWidth,
    textColor,
    setTextColor,
    textFontSize,
    setTextFontSize,
    wallElements,
    handleClearAllWalls,
    snapAlignment,
    setSnapAlignment,
    zoomScale,
    setZoomScale,
    searchQuery,
    setSearchQuery,
    searchDropdownOpen,
    setSearchDropdownOpen,
    searchResults,
    handleSelectSearchResult,
    setHighlightedElemId,
    setShowClearConfirm,
}) {
    return (
        <div className="space-y-4">
            {/* Bulk Selection Floating Action Toolbar */}
            {canEdit && mode === 'builder' && selectedElemIds.length > 0 && (
                <div className="bg-indigo-900 text-white p-3 px-5 rounded-3xl shadow-xl border border-indigo-700 flex flex-wrap items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center space-x-3 text-xs font-extrabold">
                        <span className="bg-indigo-600 text-white px-2.5 py-1 rounded-full text-[11px] font-black border border-indigo-400">
                            {selectedElemIds.length} Selected
                        </span>
                        <span className="text-indigo-200">Drag any desk to move group together</span>
                    </div>

                    <div className="flex items-center space-x-2">
                        <button
                            onClick={() => setSelectedElemIds([])}
                            className="px-3 py-1 bg-indigo-800/80 hover:bg-indigo-700 text-indigo-100 rounded-xl text-xs font-bold cursor-pointer transition-all"
                        >
                            Deselect All
                        </button>

                        <button
                            onClick={handleBulkDelete}
                            className="px-3.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black cursor-pointer shadow-sm transition-all flex items-center space-x-1"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            <span>Delete Group ({selectedElemIds.length})</span>
                        </button>
                    </div>
                </div>
            )}

            {/* Room Fit, Alignment & Magnifier Zoom Toolbar */}
            <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-700">
                    {/* Magnetic Alignment Snap Toggle (Only available in Edit Room Layout mode) */}
                    {canEdit && mode === 'builder' && (
                        <button
                            onClick={() => setSnapAlignment(!snapAlignment)}
                            className={`px-3.5 py-1 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                                snapAlignment
                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                        >
                            {snapAlignment ? 'Magnetic Auto-Align: ON' : 'Magnetic Auto-Align: OFF'}
                        </button>
                    )}

                    {/* Magnifier / Zoom Controller Bar */}
                    <div className="flex items-center space-x-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200">
                        <button
                            onClick={() => setZoomScale(prev => Math.max(0.5, Number((prev - 0.1).toFixed(2))))}
                            className="p-1 rounded-lg hover:bg-white text-slate-700 transition-all cursor-pointer"
                            title="Zoom Out (-10%)"
                        >
                            <ZoomOutIcon className="w-3.5 h-3.5" />
                        </button>
                        <button
                            onClick={() => setZoomScale(1.0)}
                            className="px-2 py-0.5 rounded text-[11px] font-extrabold text-indigo-700 hover:bg-white transition-all cursor-pointer min-w-[54px] text-center"
                            title="Click to reset zoom to 100%"
                        >
                            {Math.round(zoomScale * 100)}%
                        </button>
                        <button
                            onClick={() => setZoomScale(prev => Math.min(2.0, Number((prev + 0.1).toFixed(2))))}
                            className="p-1 rounded-lg hover:bg-white text-slate-700 transition-all cursor-pointer"
                            title="Zoom In (+10%)"
                        >
                            <ZoomInIcon className="w-3.5 h-3.5" />
                        </button>
                        {zoomScale !== 1.0 && (
                            <button
                                onClick={() => setZoomScale(1.0)}
                                className="text-[10px] font-bold text-slate-500 hover:text-slate-900 px-1 py-0.5 rounded cursor-pointer"
                            >
                                Reset
                            </button>
                        )}
                    </div>

                    {/* Workstation Search Input (Only visible in Live View mode beside Zoom controls) */}
                    {mode === 'live' && (
                        <div className="relative">
                            <div className="flex items-center space-x-1.5 bg-slate-100/90 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold">
                                <svg className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setSearchDropdownOpen(true);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            if (searchResults.length > 0) {
                                                handleSelectSearchResult(searchResults[0]);
                                            }
                                        }
                                    }}
                                    onFocus={() => setSearchDropdownOpen(true)}
                                    placeholder="Search PC, IP, Employee..."
                                    className="bg-transparent text-slate-800 focus:outline-none w-36 focus:w-48 transition-all text-xs"
                                />
                                {searchQuery && (
                                    <button
                                        onClick={() => {
                                            setSearchQuery('');
                                            setHighlightedElemId(null);
                                        }}
                                        className="text-slate-400 hover:text-slate-600 font-bold"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>

                            {/* Live Autocomplete Results Dropdown */}
                            {searchDropdownOpen && searchResults.length > 0 && (
                                <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden max-h-60 overflow-y-auto">
                                    <div className="p-2 bg-slate-50 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                        Matching Workstations ({searchResults.length})
                                    </div>
                                    {searchResults.map(elem => {
                                        const comp = elem.computer;
                                        const emp = elem.employee;
                                        return (
                                            <div
                                                key={elem.id}
                                                onClick={() => handleSelectSearchResult(elem)}
                                                className="p-2.5 hover:bg-indigo-50/70 border-b border-slate-100 last:border-0 cursor-pointer flex items-center justify-between text-xs"
                                            >
                                                <div>
                                                    <div className="font-extrabold text-slate-900 flex items-center space-x-1.5">
                                                        <span>{comp ? (comp.name || comp.ip_address) : 'Unassigned Desk'}</span>
                                                        {comp?.ip_address && <span className="text-[10px] text-indigo-600 font-mono">({comp.ip_address})</span>}
                                                    </div>
                                                    <div className="text-[11px] text-slate-500 font-medium">
                                                        {emp ? `Assigned to: ${emp.name}` : 'Vacant Seat'}
                                                    </div>
                                                </div>
                                                <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                                                    ({Math.round(elem.x)}%, {Math.round(elem.y)}%)
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {canEdit && mode === 'builder' && (
                    <button
                        onClick={() => setShowClearConfirm(true)}
                        className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-2xl text-xs font-black cursor-pointer flex items-center space-x-1.5 self-end sm:self-auto"
                    >
                        <svg className="w-4 h-4 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        <span>Clear Floor / Reset Room</span>
                    </button>
                )}
            </div>
        </div>
    );
}
