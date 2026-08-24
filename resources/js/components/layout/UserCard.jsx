import React from 'react';

export default function UserCard({ userInitial, userName, userRole, isITAdmin, onLogout, variant = 'default' }) {
    const wrapperClass = variant === 'drawer'
        ? 'p-4 border-t border-slate-100 space-y-3 bg-slate-50/50'
        : 'p-4 border-t border-slate-100 space-y-3';

    return (
        <div className={wrapperClass}>
            <div className="flex items-center space-x-3 pt-1">
                <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${isITAdmin ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-sky-100 text-sky-700 border-sky-200'
                    }`}>
                    {userInitial}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-700 truncate">{userName}</div>
                    <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded border mt-0.5 ${isITAdmin ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-sky-50 text-sky-700 border-sky-200'
                        }`}>
                        {userRole}
                    </span>
                </div>
            </div>
            <button
                onClick={onLogout}
                className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer focus:outline-none"
            >
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>Sign out</span>
            </button>
        </div>
    );
}