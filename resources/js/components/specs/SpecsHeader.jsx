import React from 'react';
import Button from '../ui/Button';

// Sticky dashboard header with the page title and scan/action controls.
export default function SpecsHeader({
    canEdit,
    isITAdmin,
    specsCount,
    onOpenSubnetsModal,
    onScanIndividualIp,
    onClearAll,
}) {
    return (
        <header className="sticky top-4 z-30 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl md:rounded-3xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all">
            <div>
                <h2 className="text-2xl font-black tracking-tight text-slate-900">Computer Specifications</h2>
                <span className="text-xs text-slate-500 font-medium">Golden Arrow Solution Inc. (Inventory Dashboard)</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
                {canEdit && (
                    <Button variant="outline" size="md" onClick={onOpenSubnetsModal} className="inline-flex items-center space-x-2">
                        <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
                        </svg>
                        <span>Scan</span>
                    </Button>
                )}
                <Button variant="outline" size="md" onClick={onScanIndividualIp} className="inline-flex items-center space-x-2">
                    <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                    </svg>
                    <span>Scan Individual IP</span>
                </Button>
                {isITAdmin && (
                    <button
                        type="button"
                        onClick={onClearAll}
                        disabled={specsCount === 0}
                        className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Clear all computer specifications"
                    >
                        <svg className="w-4 h-4 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        <span>Clear List</span>
                    </button>
                )}
            </div>
        </header>
    );
}