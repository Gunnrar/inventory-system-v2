import React from 'react';

export default function BlueprintHeader({ viewTab, setViewTab, setSelectedBoxId, setIsDrawingNewBox }) {
    return (
        <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-3xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A2 2 0 013 15.488V5.512a2 2 0 011.553-1.96L9 2m0 18l6-3m-6 3V2m6 15l5.447 2.724A2 2 0 0021 17.764V7.788a2 2 0 00-1.553-1.96L15 4m0 13V4m0 0L9 2" />
                    </svg>
                </div>
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight">Interactive Floor Plan</h1>
                </div>
            </div>

            {/* Mode Tabs: Live Blueprint vs Edit Transparent Boxes */}
            <div className="flex items-center space-x-2">
                <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center space-x-1 border border-slate-200/80 shadow-2xs">
                    <button
                        onClick={() => {
                            setViewTab('live');
                            setSelectedBoxId(null);
                            setIsDrawingNewBox(false);
                        }}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                            viewTab === 'live'
                                ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-indigo-500/20'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        <span>Live Blueprint View</span>
                    </button>

                    <button
                        onClick={() => setViewTab('edit_boxes')}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                            viewTab === 'edit_boxes'
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        <span>Edit Blueprint Zones</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
