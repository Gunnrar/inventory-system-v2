import React from 'react';
import { CursorIcon, PenIcon, TextIcon, ZoomInIcon, ZoomOutIcon, PALETTE_COLORS } from './MapIcons';

export default function MapToolbar({
    canEdit,
    mode,
    setMode,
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
    floorStats = { total: 0, occupied: 0, vacant: 0, online: 0, offline: 0 },
    liveFilter = 'all',
    setLiveFilter = () => {},
}) {
    return (
        <div className="space-y-2 shrink-0">
            {/* Room Fit, Alignment, Live Filter HUD & Magnifier Zoom Toolbar */}
            <div className="bg-[#eef2f6] p-3 sm:p-3.5 rounded-3xl shadow-[6px_6px_16px_#c8d3e2,-6px_-6px_16px_#ffffff] border border-white/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-700">
                    {/* Magnetic Alignment Snap Toggle (Only available in Edit Room Layout mode) */}
                    {canEdit && mode === 'builder' && (
                        <button
                            onClick={() => setSnapAlignment(!snapAlignment)}
                            className={`px-3.5 py-1 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                                snapAlignment
                                    ? 'bg-[#eef2f6] text-indigo-700 shadow-[inset_2px_2px_5px_#c8d3e2,inset_-2px_-2px_5px_#ffffff]'
                                    : 'bg-[#eef2f6] text-slate-600 shadow-[2px_2px_5px_#c8d3e2,-2px_-2px_5px_#ffffff]'
                            }`}
                        >
                            {snapAlignment ? 'Magnetic Auto-Align: ON' : 'Magnetic Auto-Align: OFF'}
                        </button>
                    )}

                    {/* Live Floor Occupancy & Health HUD (Feature 2) */}
                    {mode === 'live' && (
                        <div className="flex flex-wrap items-center gap-1 bg-[#eef2f6] p-1 rounded-2xl shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]">
                            <button
                                onClick={() => setLiveFilter('all')}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer transition-all ${
                                    liveFilter === 'all'
                                        ? 'bg-[#eef2f6] text-indigo-700 shadow-[2px_2px_4px_#c8d3e2,-2px_-2px_4px_#ffffff]'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Show all workstations"
                            >
                                All ({floorStats.total})
                            </button>

                            <button
                                onClick={() => setLiveFilter(liveFilter === 'occupied' ? 'all' : 'occupied')}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer transition-all flex items-center space-x-1 ${
                                    liveFilter === 'occupied'
                                        ? 'bg-[#eef2f6] text-indigo-700 shadow-[2px_2px_4px_#c8d3e2,-2px_-2px_4px_#ffffff]'
                                        : 'text-slate-600 hover:text-indigo-600'
                                }`}
                                title="Click to filter occupied desks"
                            >
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />
                                <span>{floorStats.occupied} Occupied</span>
                            </button>

                            <button
                                onClick={() => setLiveFilter(liveFilter === 'vacant' ? 'all' : 'vacant')}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer transition-all flex items-center space-x-1 ${
                                    liveFilter === 'vacant'
                                        ? 'bg-[#eef2f6] text-amber-700 shadow-[2px_2px_4px_#c8d3e2,-2px_-2px_4px_#ffffff]'
                                        : 'text-slate-600 hover:text-amber-600'
                                }`}
                                title="Click to filter vacant desks"
                            >
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                                <span>{floorStats.vacant} Vacant</span>
                            </button>

                            <button
                                onClick={() => setLiveFilter(liveFilter === 'online' ? 'all' : 'online')}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer transition-all flex items-center space-x-1 ${
                                    liveFilter === 'online'
                                        ? 'bg-[#eef2f6] text-emerald-700 shadow-[2px_2px_4px_#c8d3e2,-2px_-2px_4px_#ffffff]'
                                        : 'text-slate-600 hover:text-emerald-600'
                                }`}
                                title="Click to filter online PCs"
                            >
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                <span>{floorStats.online} Online</span>
                            </button>

                            {floorStats.offline > 0 && (
                                <button
                                    onClick={() => setLiveFilter(liveFilter === 'offline' ? 'all' : 'offline')}
                                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer transition-all flex items-center space-x-1 ${
                                        liveFilter === 'offline'
                                            ? 'bg-[#eef2f6] text-rose-700 shadow-[2px_2px_4px_#c8d3e2,-2px_-2px_4px_#ffffff]'
                                            : 'text-slate-600 hover:text-rose-600'
                                    }`}
                                    title="Click to filter offline PCs"
                                >
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 animate-pulse" />
                                    <span>{floorStats.offline} Offline</span>
                                </button>
                            )}
                        </div>
                    )}

                    {/* Magnifier / Zoom Controller Bar */}
                    <div className="flex items-center space-x-1 bg-[#eef2f6] p-1 rounded-xl shadow-[inset_2px_2px_5px_#c8d3e2,inset_-2px_-2px_5px_#ffffff]">
                        <button
                            onClick={() => setZoomScale(prev => Math.max(0.5, Number((prev - 0.1).toFixed(2))))}
                            className="p-1 rounded-lg text-slate-700 hover:text-indigo-600 transition-all cursor-pointer"
                            title="Zoom Out (-10%)"
                        >
                            <ZoomOutIcon className="w-3.5 h-3.5" />
                        </button>
                        <button
                            onClick={() => setZoomScale(1.0)}
                            className="px-2 py-0.5 rounded text-[11px] font-extrabold text-indigo-700 hover:scale-105 transition-all cursor-pointer min-w-[54px] text-center"
                            title="Click to reset zoom to 100%"
                        >
                            {Math.round(zoomScale * 100)}%
                        </button>
                        <button
                            onClick={() => setZoomScale(prev => Math.min(2.0, Number((prev + 0.1).toFixed(2))))}
                            className="p-1 rounded-lg text-slate-700 hover:text-indigo-600 transition-all cursor-pointer"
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
                            <div className="flex items-center space-x-1.5 bg-[#eef2f6] px-3 py-1.5 rounded-xl shadow-[inset_2px_2px_5px_#c8d3e2,inset_-2px_-2px_5px_#ffffff] text-xs font-bold">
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
                                    className="bg-transparent text-slate-800 focus:outline-none w-36 focus:w-48 transition-all text-xs placeholder:text-slate-400"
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
                                <div className="absolute top-full left-0 mt-2 w-72 bg-[#eef2f6] rounded-2xl shadow-[6px_6px_16px_#c8d3e2,-6px_-6px_16px_#ffffff] border border-white/60 z-50 overflow-hidden max-h-60 overflow-y-auto">
                                    <div className="p-2 bg-slate-100/70 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                        Matching Workstations ({searchResults.length})
                                    </div>
                                    {searchResults.map(elem => {
                                        const comp = elem.computer;
                                        const emp = elem.employee;
                                        return (
                                            <div
                                                key={elem.id}
                                                onClick={() => handleSelectSearchResult(elem)}
                                                className="p-2.5 hover:bg-white/70 border-b border-slate-200/50 last:border-0 cursor-pointer flex items-center justify-between text-xs transition-colors"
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
                                                <span className="text-[9px] bg-white/80 shadow-2xs text-slate-600 px-1.5 py-0.5 rounded font-mono">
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

                {/* Edit Room Layout Action Buttons (Clear & Save/Exit) */}
                {canEdit && mode === 'builder' && (
                    <div className="flex items-center space-x-2 self-end sm:self-auto">
                        <button
                            onClick={() => setShowClearConfirm(true)}
                            className="px-3.5 py-2 bg-[#eef2f6] hover:bg-rose-50 text-rose-700 shadow-[3px_3px_6px_#c8d3e2,-3px_-3px_6px_#ffffff] rounded-2xl text-xs font-black cursor-pointer flex items-center space-x-1.5 transition-all"
                        >
                            <svg className="w-4 h-4 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            <span>Clear Floor / Reset Room</span>
                        </button>

                        <button
                            onClick={() => {
                                setMode('live');
                                setBuilderTool('select');
                                setSelectedElemIds([]);
                            }}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-[3px_3px_6px_#c8d3e2,-3px_-3px_6px_#ffffff] rounded-2xl text-xs font-black cursor-pointer transition-all flex items-center space-x-1.5"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                            <span>Save & Exit Layout Editor</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
