import React from 'react';
import gaLogo from '../../images/ga-logo.jpg';
import NavList from './NavList';
import UserCard from './UserCard';

export default function DesktopSidebar({ navItems, activeView, onSelect, userInitial, userName, userRole, isITAdmin, onLogout }) {
    return (
        <aside className="fixed top-4 left-4 w-64 h-[calc(100vh-2rem)] bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-3xl shadow-sm flex flex-col shrink-0 z-30">
            <div className="p-5 flex items-center space-x-3 border-b border-slate-100">
                <img src={gaLogo} alt="Golden Arrow" className="w-11 h-11 rounded-xl object-cover shadow-md shrink-0" />
                <div>
                    <h1 className="text-sm font-extrabold text-slate-900 tracking-tight leading-tight">Golden Arrow</h1>
                    <span className="text-[10px] text-cyan-600 font-mono tracking-wider uppercase font-bold">Digital Solutions</span>
                </div>
            </div>

            <NavList items={navItems} activeView={activeView} onSelect={onSelect} variant="sidebar" />

            <UserCard
                userInitial={userInitial}
                userName={userName}
                userRole={userRole}
                isITAdmin={isITAdmin}
                onLogout={onLogout}
            />
        </aside>
    );
}