import React from 'react';
import gaLogo from '../../images/ga-logo.jpg';
import NavList from './NavList';

export default function PortraitHeader({ navItems, activeView, activeLabel, onSelect, isMobileMenuOpen, onToggleMenu, userInitial, userName, userRole, isITAdmin, onLogout }) {
    return (
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs transition-all">
            <div className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center space-x-3 min-w-0">
                    <img src={gaLogo} alt="Golden Arrow" className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0" />
                    <div className="min-w-0">
                        <h1 className="text-sm font-black text-slate-900 tracking-tight leading-none truncate">Golden Arrow</h1>
                        <span className="text-[10px] text-cyan-600 font-mono tracking-wider uppercase font-bold truncate block">
                            {activeLabel || 'Dashboard'}
                        </span>
                    </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                    <div
                        className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${isITAdmin ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-sky-100 text-sky-700 border-sky-200'
                            }`}
                        title={`${userName} (${userRole})`}
                    >
                        {userInitial}
                    </div>
                    <button
                        onClick={onLogout}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                        title="Sign out"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                    </button>
                    <button
                        onClick={onToggleMenu}
                        className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none cursor-pointer"
                        aria-label="Toggle Navigation Menu"
                    >
                        {isMobileMenuOpen ? (
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        ) : (
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>

            <NavList items={navItems} activeView={activeView} onSelect={onSelect} variant="topbar" />
        </header>
    );
}