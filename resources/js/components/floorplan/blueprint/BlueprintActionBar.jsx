import React from 'react';

export default function BlueprintActionBar({
    viewTab,
    setViewTab,
    searchQuery,
    setSearchQuery,
    handleAddNewBox,
    snapToGrid,
    setSnapToGrid,
    saveBoxes,
    roomBoxes,
}) {
    return (
        <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            {viewTab === 'live' ? (
                <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
                    {/* Search in Live View */}
                    <div className="relative flex-1 min-w-[220px] max-w-sm">
                        <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by room, employee, computer name, or IP..."
                            className="w-full pl-9 pr-3 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 placeholder:text-slate-400"
                        />
                    </div>

                    <div className="text-xs font-bold text-slate-500 flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Click any room on the blueprint to enter its workstation sandbox</span>
                    </div>
                </div>
            ) : (
                /* Zone Editing Controls */
                <div className="flex flex-wrap items-center justify-between gap-2.5 w-full">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={handleAddNewBox}
                            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs transition-all cursor-pointer"
                        >
                            <span>+ Add Transparent Box</span>
                        </button>

                        <button
                            onClick={() => setSnapToGrid(!snapToGrid)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                                snapToGrid
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                                    : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                        >
                            Magnetic Snap: {snapToGrid ? 'ON' : 'OFF'}
                        </button>
                    </div>

                    <div className="flex items-center space-x-2">
                        <button
                            onClick={() => {
                                saveBoxes(roomBoxes);
                                setViewTab('live');
                            }}
                            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition-all cursor-pointer"
                        >
                            Save & Switch to Live
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
