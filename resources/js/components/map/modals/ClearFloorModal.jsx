import React from 'react';

export default function ClearFloorModal({
    showClearConfirm,
    setShowClearConfirm,
    currentZone,
    handleClearFloor,
}) {
    if (!showClearConfirm) return null;

    return (
        <div onClick={() => setShowClearConfirm(false)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div onClick={(e) => e.stopPropagation()} className="bg-white p-6 rounded-3xl shadow-xl max-w-md w-full border border-slate-200 space-y-4 text-center">
                <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 mx-auto flex items-center justify-center">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>
                <div>
                    <h3 className="text-lg font-black text-slate-900">Clear Floor Map Layout?</h3>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                        Are you sure you want to remove all placed workstations and wall lines from <strong className="text-slate-800">{currentZone}</strong>? This action cannot be undone.
                    </p>
                </div>
                <div className="flex items-center justify-center space-x-3 pt-2">
                    <button
                        onClick={() => setShowClearConfirm(false)}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-extrabold cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleClearFloor}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black cursor-pointer shadow-sm"
                    >
                        Clear Floor Map
                    </button>
                </div>
            </div>
        </div>
    );
}
