import React, { useState, useEffect } from 'react';
import { 
    Users, 
    LayoutDashboard, 
    Boxes, 
    Laptop, 
    Settings, 
    Moon, 
    Sun, 
    Bell, 
    ChevronDown, 
    Menu, 
    X,
    FolderKanban
} from 'lucide-react';

export default function DashboardLayout({ children, currentTab, onTabChange }) {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);

    // Apply dark class to document body
    const toggleDarkMode = () => {
        setIsDarkMode(!isDarkMode);
        if (!isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    const navigationItems = [
        { 
            id: 'users', 
            name: 'User Management', 
            icon: Users, 
            enabled: true 
        },
        { 
            id: 'dashboard', 
            name: 'Dashboard', 
            icon: LayoutDashboard, 
            enabled: false, 
            badge: 'Future' 
        },
        { 
            id: 'inventory', 
            name: 'IT Inventory', 
            icon: Boxes, 
            enabled: false, 
            badge: 'Future' 
        },
    ];

    return (
        <div className={`min-h-screen flex bg-slate-50 text-slate-800 transition-colors duration-200`}>
            {/* Sidebar Desktop */}
            <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-slate-150 shrink-0">
                {/* Brand */}
                <div className="h-16 px-6 border-b border-slate-100 flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
                        <FolderKanban className="h-5 w-5" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-800 leading-none">GA Inventory</span>
                        <span className="text-[10px] font-semibold text-slate-400 mt-0.5 tracking-wider uppercase">Management Sys</span>
                    </div>
                </div>

                {/* Nav list */}
                <nav className="flex-1 px-4 py-6 flex flex-col gap-1.5">
                    {navigationItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = currentTab === item.id;
                        
                        if (!item.enabled) {
                            return (
                                <div 
                                    key={item.id}
                                    className="flex items-center justify-between px-3 py-2.5 rounded-lg text-slate-400 cursor-not-allowed select-none group"
                                    title="This module will be developed in a future release"
                                >
                                    <div className="flex items-center gap-3">
                                        <Icon className="h-4.5 w-4.5" />
                                        <span className="text-sm font-medium">{item.name}</span>
                                    </div>
                                    <span className="text-[9px] font-bold bg-slate-100 border border-slate-200 text-slate-500 px-1.5 py-0.5 rounded uppercase tracking-wide">
                                        {item.badge}
                                    </span>
                                </div>
                            );
                        }

                        return (
                            <button
                                key={item.id}
                                onClick={() => onTabChange(item.id)}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150
                                    ${isActive 
                                        ? 'bg-indigo-50/75 text-indigo-600 shadow-sm border border-indigo-50' 
                                        : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-50/70 border border-transparent'
                                    }
                                `}
                            >
                                <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'}`} />
                                <span>{item.name}</span>
                            </button>
                        );
                    })}
                </nav>

                {/* Sidebar Footer */}
                <div className="p-4 border-t border-slate-100 bg-slate-50/50">
                    <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-700 text-sm border border-slate-300">
                            JD
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-slate-800 truncate">Jane Doe</h4>
                            <p className="text-[10px] text-slate-400 truncate">System Admin</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Mobile Sidebar Drawer */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 z-40 lg:hidden flex">
                    {/* Backdrop */}
                    <div 
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
                        onClick={() => setIsMobileMenuOpen(false)}
                    />
                    
                    <aside className="relative flex flex-col w-64 max-w-xs bg-white h-full shadow-2xl border-r border-slate-150 animate-slideRight">
                        <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                                    <FolderKanban className="h-4 w-4" />
                                </div>
                                <span className="text-sm font-bold text-slate-800">GA Inventory</span>
                            </div>
                            <button 
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="p-1 rounded-md text-slate-500 hover:bg-slate-50"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <nav className="flex-1 px-4 py-6 flex flex-col gap-1.5">
                            {navigationItems.map((item) => {
                                const Icon = item.icon;
                                const isActive = currentTab === item.id;
                                
                                if (!item.enabled) {
                                    return (
                                        <div 
                                            key={item.id}
                                            className="flex items-center justify-between px-3 py-2.5 rounded-lg text-slate-400 cursor-not-allowed select-none"
                                        >
                                            <div className="flex items-center gap-3">
                                                <Icon className="h-4.5 w-4.5" />
                                                <span className="text-sm font-medium">{item.name}</span>
                                            </div>
                                            <span className="text-[9px] font-bold bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded uppercase tracking-wide">
                                                {item.badge}
                                            </span>
                                        </div>
                                    );
                                }

                                return (
                                    <button
                                        key={item.id}
                                        onClick={() => {
                                            onTabChange(item.id);
                                            setIsMobileMenuOpen(false);
                                        }}
                                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                                            ${isActive 
                                                ? 'bg-indigo-50 text-indigo-600 shadow-sm border border-indigo-50' 
                                                : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-50 border border-transparent'
                                            }
                                        `}
                                    >
                                        <Icon className="h-4.5 w-4.5" />
                                        <span>{item.name}</span>
                                    </button>
                                );
                            })}
                        </nav>

                        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
                            <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-700 text-sm">
                                    JD
                                </div>
                                <div>
                                    <h4 className="text-xs font-bold text-slate-800">Jane Doe</h4>
                                    <p className="text-[10px] text-slate-400">System Admin</p>
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>
            )}

            {/* Main Area */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Header */}
                <header className="sticky top-4 z-30 m-4 h-16 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl md:rounded-3xl px-6 flex items-center justify-between shadow-sm shadow-slate-200/40 transition-all">
                    <div className="flex items-center gap-4">
                        {/* Hamburger for mobile */}
                        <button
                            onClick={() => setIsMobileMenuOpen(true)}
                            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-50 border border-slate-200 transition-colors"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        
                        {/* Title Breadcrumbs */}
                        <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-400">
                            <span>System</span>
                            <span>/</span>
                            <span className="text-indigo-600 font-bold">
                                {navigationItems.find(i => i.id === currentTab)?.name}
                            </span>
                        </div>
                    </div>

                    {/* Right Side Control Bar */}
                    <div className="flex items-center gap-4">
                        {/* Dark Mode Toggle */}
                        <button
                            onClick={toggleDarkMode}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-50 border border-slate-200 transition-all"
                            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                        >
                            {isDarkMode ? <Sun className="h-4.5 w-4.5 text-amber-500" /> : <Moon className="h-4.5 w-4.5" />}
                        </button>

                        {/* Notifications */}
                        <button className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-50 border border-slate-200 relative">
                            <Bell className="h-4.5 w-4.5" />
                            <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-rose-500" />
                        </button>

                        <div className="h-8 w-px bg-slate-200" />

                        {/* Profile Dropdown */}
                        <div className="relative">
                            <button 
                                onClick={() => setIsProfileOpen(!isProfileOpen)}
                                className="flex items-center gap-2 group focus:outline-none"
                            >
                                <div className="h-8 w-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm">
                                    JD
                                </div>
                                <span className="hidden md:inline text-xs font-semibold text-slate-700 group-hover:text-indigo-600 transition-colors">
                                    Jane Doe
                                </span>
                                <ChevronDown className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600 transition-colors" />
                            </button>

                            {/* Dropdown Menu */}
                            {isProfileOpen && (
                                <>
                                    <div className="fixed inset-0 z-30" onClick={() => setIsProfileOpen(false)} />
                                    <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-150 rounded-xl shadow-xl py-1.5 z-40 animate-fadeIn">
                                        <div className="px-4 py-2 border-b border-slate-100">
                                            <p className="text-xs font-bold text-slate-800">Jane Doe</p>
                                            <p className="text-[10px] text-slate-400">jane.doe@example.com</p>
                                        </div>
                                        <button 
                                            className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-indigo-600 font-medium transition-colors"
                                            onClick={() => setIsProfileOpen(false)}
                                        >
                                            My Profile
                                        </button>
                                        <button 
                                            className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-indigo-600 font-medium transition-colors"
                                            onClick={() => setIsProfileOpen(false)}
                                        >
                                            Account Settings
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* Dashboard Inner Scrollable Content */}
                <main className="flex-1 overflow-y-auto p-6">
                    <div className="max-w-7xl mx-auto animate-fadeIn">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
