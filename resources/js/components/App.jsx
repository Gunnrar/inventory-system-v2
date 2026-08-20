import React, { useState, useEffect } from 'react';
import gaLogo from '../images/ga-logo.jpg';
import LoginPage from '../pages/auth/LoginPage';
import ComputerSpecsView from './specs/ComputerSpecsView';
import FloorPlanInteractiveView from './floorplan/FloorPlanInteractiveView';
import ComputersManagement from './computers/ComputersManagement';
import ProductManagement from './products/ProductManagement';
import { login, getUser, logout } from "@/lib/auth";
import DepartmentsPage from '../pages/DepartmentsPage';
import EmployeesPage from '../pages/EmployeesPage';
import UserManagement from './users/UserManagement';
import { hasPermission } from '@/lib/permissions';
import ReportsManagement from './reports/ReportsManagement';
import { ClipboardList } from 'lucide-react';
import AuditView from '@/components/audit/AuditView';

const NAV_ITEMS = [
    {
        key: 'specs',
        label: 'Computer Specs',
        icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
        ),
    },
    {
        key: 'floorplan',
        label: 'Floor Plan',
        icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A2 2 0 013 15.488V5.512a2 2 0 011.553-1.96L9 2m0 18l6-3m-6 3V2m6 15l5.447 2.724A2 2 0 0021 17.764V7.788a2 2 0 00-1.553-1.96L15 4m0 13V4m0 0L9 2" />
            </svg>
        ),
    },
    {
        key: 'reports',
        label: 'Reports',
        icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
        ),
    },
    {
        key: 'computers',
        label: 'Computers',
        icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
        ),
    },
    {
        key: 'products',
        label: 'Products',
        icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" />
            </svg>
        ),
    },
    {
        key: 'employees',
        label: 'Employees',
        icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
        ),
    },
    {
        key: 'departments',
        label: 'Departments',
        icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
        ),
    },
    {
        key: 'users',
        label: 'System Users',
        icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
        ),
    },

    {
        key: 'audit',
        label: 'Audit',
        icon: (
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
        )
    },
];

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [loginError, setLoginError] = useState('');
    const [activeView, setActiveView] = useState('specs');
    const [currentUser, setCurrentUser] = useState(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isPortraitOrVertical, setIsPortraitOrVertical] = useState(false);

    // Responsive Orientation & Window Resolution Detection
    useEffect(() => {
        const handleLayoutCheck = () => {
            // Check if screen is in portrait orientation OR window width is small/narrow (< 1024px)
            const isPortrait = window.innerHeight > window.innerWidth;
            const isSmallWidth = window.innerWidth < 1024;
            setIsPortraitOrVertical(isSmallWidth || isPortrait);
        };

        handleLayoutCheck();
        window.addEventListener('resize', handleLayoutCheck);
        window.addEventListener('orientationchange', handleLayoutCheck);
        return () => {
            window.removeEventListener('resize', handleLayoutCheck);
            window.removeEventListener('orientationchange', handleLayoutCheck);
        };
    }, []);

    useEffect(() => {
        getUser()
            .then((data) => {
                setIsLoggedIn(true);
                setCurrentUser(data ?? null);
            })
            .catch(() => setIsLoggedIn(false))
            .finally(() => setCheckingAuth(false));
    }, []);

    const handleLogin = async ({ username, password }) => {
        setLoginError('');
        try {
            const data = await login({ username, password });
            setIsLoggedIn(true);
            setCurrentUser(data ?? null);
        } catch (err) {
            const message =
                err.response?.data?.message ||
                (err.response?.status === 401 ? 'Invalid username or password.' : 'Something went wrong. Please try again.');
            setLoginError(message);
        }
    };

    const handleLogout = async () => {
        try {
            await logout();
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoggedIn(false);
            setCurrentUser(null);
            setActiveView('specs');
            setLoginError('');
            setIsMobileMenuOpen(false);
        }
    };

    if (checkingAuth) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!isLoggedIn) {
        return (
            <div>
                {loginError && (
                    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-5 py-3 rounded-xl shadow-lg flex items-center space-x-2">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                        </svg>
                        <span>{loginError}</span>
                    </div>
                )}
                <LoginPage onSubmit={handleLogin} />
            </div>
        );
    }

    const userInitial = currentUser?.name?.charAt(0)?.toUpperCase() ?? currentUser?.username?.charAt(0)?.toUpperCase() ?? 'U';
    const userName = currentUser?.name ?? currentUser?.username ?? 'User';
    const userEmail = currentUser?.email ?? '';
    const userRole = currentUser?.role ?? 'IT Administrator';
    const isITAdmin = userRole === 'IT Administrator';

    const canViewModule = (key) => {
        if (key === 'users') return isITAdmin;
        return hasPermission(currentUser, key, 'view');
    };

    const visibleNavItems = NAV_ITEMS.filter(item => canViewModule(item.key));
    const activeNavItem = NAV_ITEMS.find(item => item.key === activeView);

    const handleSelectView = (key) => {
        setActiveView(key);
        setIsMobileMenuOpen(false);
    };

    return (
        <div className={`min-h-screen ${activeView === 'map' ? 'bg-[#eef2f6] h-screen max-h-screen overflow-hidden' : 'bg-slate-50'} text-slate-800 flex flex-col font-sans relative`}>
            {/* Ambient background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-5%] w-[550px] h-[550px] rounded-full bg-indigo-400/8 blur-[120px] animate-pulse" />
                <div className="absolute bottom-[5%] right-[-5%] w-[600px] h-[600px] rounded-full bg-cyan-400/8 blur-[140px] animate-pulse" />
            </div>

            {/* ─── Top Navigation Header (For Vertical / Portrait / Small Screens) ─── */}
            {isPortraitOrVertical ? (
                <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs transition-all">
                    {/* Brand & User Toolbar Row */}
                    <div className="px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center space-x-3 min-w-0">
                            <img src={gaLogo} alt="Golden Arrow" className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0" />
                            <div className="min-w-0">
                                <h1 className="text-sm font-black text-slate-900 tracking-tight leading-none truncate">Golden Arrow</h1>
                                <span className="text-[10px] text-cyan-600 font-mono tracking-wider uppercase font-bold truncate block">
                                    {activeNavItem?.label || 'Dashboard'}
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
                                onClick={handleLogout}
                                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                                title="Sign out"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                            </button>
                            <button
                                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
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

                    {/* Scrollable Horizontal Top Navigation Bar */}
                    <nav className="px-3 pb-2.5 flex items-center space-x-1.5 overflow-x-auto no-scrollbar scroll-smooth border-t border-slate-100/80 pt-2">
                        {visibleNavItems.map(({ key, label, icon }) => {
                            const isActive = activeView === key;
                            return (
                                <button
                                    key={key}
                                    onClick={() => handleSelectView(key)}
                                    className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${isActive
                                        ? 'bg-indigo-600 text-white shadow-sm border border-indigo-600'
                                        : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200 hover:text-slate-900 border border-slate-200/60'
                                        }`}
                                >
                                    <span className={isActive ? 'text-white' : 'text-slate-500'}>{icon}</span>
                                    <span>{label}</span>
                                </button>
                            );
                        })}
                    </nav>
                </header>
            ) : (
                /* ─── Desktop Left Floating Sidebar (For Landscape & Wide Screens) ─── */
                <aside className="fixed top-4 left-4 w-64 h-[calc(100vh-2rem)] bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-3xl shadow-sm flex flex-col shrink-0 z-30">
                    {/* Logo */}
                    <div className="p-5 flex items-center space-x-3 border-b border-slate-100">
                        <img src={gaLogo} alt="Golden Arrow" className="w-11 h-11 rounded-xl object-cover shadow-md shrink-0" />
                        <div>
                            <h1 className="text-sm font-extrabold text-slate-900 tracking-tight leading-tight">Golden Arrow</h1>
                            <span className="text-[10px] text-cyan-600 font-mono tracking-wider uppercase font-bold">Digital Solutions</span>
                        </div>
                    </div>

                    {/* Nav */}
                    <nav className="p-4 space-y-1.5 flex-grow overflow-y-auto">
                        {visibleNavItems.map(({ key, label, icon }) => (
                            <button
                                key={key}
                                tabIndex={-1}
                                onClick={() => setActiveView(key)}
                                className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer focus:outline-none ${activeView === key
                                    ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100/50'
                                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                    }`}
                            >
                                {icon}
                                <span>{label}</span>
                            </button>
                        ))}
                    </nav>

                    {/* User + logout */}
                    <div className="p-4 border-t border-slate-100 space-y-3">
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
                            tabIndex={-1}
                            onClick={handleLogout}
                            className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer focus:outline-none"
                        >
                            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            <span>Sign out</span>
                        </button>
                    </div>
                </aside>
            )}

            {/* ─── Mobile Navigation Slide-Over Drawer ─── */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 transition-opacity"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 w-72 bg-white shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ease-in-out ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
            >
                {/* Mobile Drawer Header */}
                <div className="p-5 flex items-center justify-between border-b border-slate-100">
                    <div className="flex items-center space-x-3">
                        <img src={gaLogo} alt="Golden Arrow" className="w-10 h-10 rounded-xl object-cover shadow-sm shrink-0" />
                        <div>
                            <h1 className="text-sm font-extrabold text-slate-900 tracking-tight leading-tight">Golden Arrow</h1>
                            <span className="text-[10px] text-cyan-600 font-mono tracking-wider uppercase font-bold">Digital Solutions</span>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Mobile Drawer Nav List */}
                <nav className="p-4 space-y-1.5 flex-grow overflow-y-auto">
                    {visibleNavItems.map(({ key, label, icon }) => (
                        <button
                            key={key}
                            onClick={() => handleSelectView(key)}
                            className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer focus:outline-none ${activeView === key
                                ? 'bg-indigo-50 text-indigo-700 shadow-xs border border-indigo-100/50'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                        >
                            {icon}
                            <span>{label}</span>
                        </button>
                    ))}
                </nav>

                {/* Mobile Drawer User + Logout */}
                <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/50">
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
                        onClick={handleLogout}
                        className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer focus:outline-none"
                    >
                        <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        <span>Sign out</span>
                    </button>
                </div>
            </aside>

            {/* ─── Main Content Container ─── */}
            <main className={`flex-grow z-10 min-w-0 transition-all ${activeView === 'floorplan'
                ? 'flex-1 flex flex-col min-h-0 h-full overflow-hidden p-3 sm:p-4 md:p-5'
                : 'p-4 sm:p-6 md:p-8 space-y-6'
                } ${isPortraitOrVertical ? 'pl-3 sm:pl-4 md:pl-5' : 'pl-3 sm:pl-4 md:pl-5 lg:pl-[18.5rem]'
                }`}>
                {activeView === 'specs' && <ComputerSpecsView currentUser={currentUser} />}
                {activeView === 'floorplan' && <FloorPlanInteractiveView currentUser={currentUser} />}
                {activeView === 'reports' && <ReportsManagement currentUser={currentUser} />}
                {activeView === 'computers' && <ComputersManagement currentUser={currentUser} />}
                {activeView === 'products' && <ProductManagement currentUser={currentUser} />}
                {activeView === 'employees' && <EmployeesPage currentUser={currentUser} />}
                {activeView === 'departments' && <DepartmentsPage currentUser={currentUser} />}
                {activeView === 'users' && isITAdmin && <UserManagement currentUser={currentUser} />}
                {activeView === 'audit' && <AuditView currentUser={currentUser} />}
            </main>
        </div>
    );
}
