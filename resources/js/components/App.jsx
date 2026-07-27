import React, { useState, useEffect } from 'react';
import gaLogo from '../images/ga-logo.jpg';
import LoginPage from '../pages/auth/LoginPage';
import ComputerSpecsView from './specs/ComputerSpecsView';
import { login, getUser, logout } from "@/lib/auth";
import DepartmentsPage from '../pages/DepartmentsPage';
import EmployeesPage from '../pages/EmployeesPage';
import UserManagement from './users/UserManagement';


// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [loginError, setLoginError] = useState('');
    const [activeView, setActiveView] = useState('specs'); // 'specs' | 'users'

    useEffect(() => {
        getUser()
            .then(() => setIsLoggedIn(true))
            .catch(() => setIsLoggedIn(false))
            .finally(() => setCheckingAuth(false));
    }, []);

    // ── Login handler ─────────────────────────────────────────────────────────
    const handleLogin = async ({ username, password }) => {
        setLoginError('');
        try {
            const user = await login({ username, password });
            setIsLoggedIn(true);
        } catch (err) {
            const message =
                err.response?.data?.message ||
                (err.response?.status === 401 ? 'Invalid username or password.' : 'Something went wrong. Please try again.');
            setLoginError(message);
        };

    };

    const handleLogout = async () => {
        try {
            await logout();
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoggedIn(false);
            setActiveView('specs');
            setLoginError('');
        }
    };

    const handleSwitchView = (view) => {
        setActiveView(view);
    };

    // ── Login gate ────────────────────────────────────────────────────────────
    if (checkingAuth) {
        return <div>Loading...</div>;
    }

    if (!isLoggedIn) {
        return (
            <div>
                {loginError && (
                    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-5 py-3 rounded-xl shadow-lg flex items-center space-x-2">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /></svg>
                        <span>{loginError}</span>
                    </div>
                )}
                <LoginPage onSubmit={handleLogin} />
            </div>
        );
    }

    // ── Dashboard ─────────────────────────────────────────────────────────────
    // ── Dashboard ─────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col md:flex-row font-sans relative">
            {/* Ambient background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-5%] w-[550px] h-[550px] rounded-full bg-indigo-400/8 blur-[120px] animate-pulse" />
                <div className="absolute bottom-[5%] right-[-5%] w-[600px] h-[600px] rounded-full bg-cyan-400/8 blur-[140px] animate-pulse" />
            </div>

            {/* ── Left Sidebar Navigation (Fixed Floating Container) ───────────────── */}
            <aside className="hidden md:flex fixed top-4 left-4 w-64 h-[calc(100vh-2rem)] bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-3xl shadow-sm shadow-slate-200/50 flex-col shrink-0 z-30 transition-all">
                {/* Logo */}
                <div className="p-5 flex items-center space-x-3 border-b border-slate-100">
                    <img
                        src={gaLogo}
                        alt="Golden Arrow Digital Solutions"
                        className="w-11 h-11 rounded-xl object-cover shadow-md shrink-0"
                    />
                    <div>
                        <h1 className="text-sm font-extrabold text-slate-900 tracking-tight leading-tight">Golden Arrow</h1>
                        <span className="text-[10px] text-cyan-600 font-mono tracking-wider uppercase font-bold">Digital Solutions</span>
                    </div>
                </div>

                {/* Nav */}
                <nav className="p-4 space-y-1.5 flex-grow">
                    <button
                        tabIndex={-1}
                        onClick={() => handleSwitchView('specs')}
                        className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer focus:outline-none ${activeView === 'specs' ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100/50' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                    >
                        <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <span>Computer Specs</span>
                    </button>

                    <button
                        tabIndex={-1}
                        onClick={() => handleSwitchView('users')}
                        className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer focus:outline-none ${activeView === 'users' ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100/50' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                    >
                        <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Users</span>
                    </button>

                    <button
                        tabIndex={-1}
                        onClick={() => handleSwitchView('employees')}
                        className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer focus:outline-none ${activeView === 'employees' ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100/50' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                    >
                        <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Employees</span>
                    </button>

                    <button
                        tabIndex={-1}
                        onClick={() => handleSwitchView('departments')}
                        className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer focus:outline-none ${activeView === 'departments' ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100/50' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                    >
                        <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Departments</span>
                    </button>

                </nav>

                {/* Logged-in user + logout */}
                <div className="p-4 border-t border-slate-100">
                    <div className="flex items-center space-x-3 mb-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center text-xs font-bold text-indigo-600">A</div>
                        <div>
                            <div className="text-xs font-bold text-slate-700">Administrator</div>
                            <div className="text-[10px] text-slate-400 font-mono">admin@ga.com</div>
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

            {/* ── Main content ─────────────────────────────────────────────── */}
            <main className="flex-grow p-4 md:p-6 md:pl-[17rem] space-y-6 z-10 min-w-0">

                {/* ══ SPECS VIEW ══════════════════════════════════════════════ */}
                {activeView === 'specs' && <ComputerSpecsView />}

                {activeView === 'users' && <UserManagement />}

                {activeView === 'employees' && <EmployeesPage />}

                {activeView === 'departments' && <DepartmentsPage />}
            </main>

            {/* ── Spec slide-over panel removed — now handled by ComputerSpecsView internally ── */}
        </div>
    );
}
