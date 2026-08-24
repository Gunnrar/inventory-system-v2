import React from 'react';
import gaLogo from '../../images/ga-logo.jpg';
import NavList from './NavList';
import UserCard from './UserCard';

export default function MobileDrawer({ isOpen, onClose, navItems, activeView, onSelect, userInitial, userName, userRole, isITAdmin, onLogout }) {
    return (
        <>
            {isOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 transition-opacity"
                    onClick={onClose}
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 w-72 bg-white shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
            >
                <div className="p-5 flex items-center justify-between border-b border-slate-100">
                    <div className="flex items-center space-x-3">
                        <img src={gaLogo} alt="Golden Arrow" className="w-10 h-10 rounded-xl object-cover shadow-sm shrink-0" />
                        <div>
                            <h1 className="text-sm font-extrabold text-slate-900 tracking-tight leading-tight">Golden Arrow</h1>
                            <span className="text-[10px] text-cyan-600 font-mono tracking-wider uppercase font-bold">Digital Solutions</span>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <NavList items={navItems} activeView={activeView} onSelect={onSelect} variant="drawer" />

                <UserCard
                    userInitial={userInitial}
                    userName={userName}
                    userRole={userRole}
                    isITAdmin={isITAdmin}
                    onLogout={onLogout}
                    variant="drawer"
                />
            </aside>
        </>
    );
}