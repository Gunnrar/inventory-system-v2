import React from 'react';
import Button from '../../ui/Button';

export default function BlueprintSidebar({
    viewTab,
    selectedBox,
    setSelectedBoxId,
    handleOpenEditBoxModal,
    setActiveSandboxZone,
    handleDeleteBox,
    filteredBoxes = [],
    getRoomComputerCount,
    getRoomMatchedItemInfo,
    checkRoomMatchesQuery,
    searchQuery,
    selectedBoxId,
    setHoveredBoxId,
    hoveredBoxId,
}) {
    return (
        <div className="space-y-4">
            {/* Selected Box Info / Edit Controls in Edit Mode */}
            {selectedBox && viewTab === 'edit_boxes' ? (
                <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-3xl p-5 shadow-xs space-y-4 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 block">
                                Selected Room Box
                            </span>
                            <h3 className="text-base font-black text-slate-900">{selectedBox.name}</h3>
                        </div>
                        <button
                            onClick={() => setSelectedBoxId(null)}
                            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    <div className="space-y-2 text-xs text-slate-600">
                        <div className="flex justify-between">
                            <span className="font-bold">Department:</span>
                            <span className="font-bold text-indigo-600">{selectedBox.category || 'IT'}</span>
                        </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                        <Button
                            variant="primary"
                            onClick={() => handleOpenEditBoxModal(selectedBox)}
                            className="w-full text-xs font-black"
                        >
                            Edit Name & Department
                        </Button>

                        <button
                            onClick={() => setActiveSandboxZone(selectedBox.zoneId || selectedBox.name)}
                            className="w-full py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-black transition-all cursor-pointer"
                        >
                            Open Workstation Sandbox
                        </button>

                        <button
                            onClick={() => handleDeleteBox(selectedBox.id)}
                            className="w-full py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-black transition-all cursor-pointer"
                        >
                            Delete Transparent Box
                        </button>
                    </div>
                </div>
            ) : (
                /* Default Room Directory Sidebar */
                <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-3xl p-5 shadow-xs space-y-3 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h3 className="text-sm font-black text-slate-900">Room Directory</h3>
                            <p className="text-[11px] text-slate-500 font-semibold">{filteredBoxes.length} Defined Rooms</p>
                        </div>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs animate-pulse" />
                    </div>

                    <div className="max-h-[460px] overflow-y-auto space-y-2 pr-1">
                        {filteredBoxes.length === 0 ? (
                            <div className="p-4 text-center text-xs text-slate-400 font-bold">
                                No matching rooms found
                            </div>
                        ) : (
                            filteredBoxes.map((b) => {
                                const count = getRoomComputerCount(b);
                                const matchedInfo = getRoomMatchedItemInfo(b, searchQuery);
                                const isItemSearched = checkRoomMatchesQuery(b, searchQuery);

                                return (
                                    <div
                                        key={b.id}
                                        onClick={() => {
                                            if (viewTab === 'live') {
                                                setActiveSandboxZone(b.zoneId || b.name);
                                            } else {
                                                setSelectedBoxId(b.id);
                                            }
                                        }}
                                        onMouseEnter={() => setHoveredBoxId(b.id)}
                                        onMouseLeave={() => setHoveredBoxId(null)}
                                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                                            isItemSearched && searchQuery.trim()
                                                ? 'bg-indigo-50/90 border-indigo-400 ring-2 ring-indigo-500/40 shadow-[0_0_16px_rgba(99,102,241,0.25)]'
                                                : selectedBoxId === b.id
                                                    ? 'bg-indigo-50 border-indigo-300 shadow-xs'
                                                    : hoveredBoxId === b.id
                                                        ? 'bg-slate-50 border-slate-300'
                                                        : 'bg-white/80 border-slate-200/80 hover:border-slate-300'
                                        }`}
                                    >
                                        <div className="space-y-0.5 min-w-0 pr-2">
                                            <div className="text-xs font-black text-slate-900 truncate">
                                                {b.name}
                                            </div>
                                            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                                {b.category || 'IT'}
                                            </div>
                                            {matchedInfo && (
                                                <div className="text-[10px] text-indigo-600 font-black flex items-center space-x-1 mt-1">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-ping inline-block shrink-0" />
                                                    <span className="truncate">{matchedInfo.label}</span>
                                                </div>
                                            )}
                                        </div>

                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-800 border border-indigo-200 shrink-0">
                                            {count} {count === 1 ? 'PC' : 'PCs'}
                                        </span>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
