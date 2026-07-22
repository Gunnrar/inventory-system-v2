import React, { useState, useEffect } from 'react';
import gaLogo from '../images/ga-logo.jpg';
import LoginPage from '../pages/auth/LoginPage';
import { UserPlus, AlertTriangle } from 'lucide-react';
import { userService } from '../services/userService';
import UserFilters from './users/UserFilters';
import UserTable from './users/UserTable';
import UserFormModal from './users/UserFormModal';
import Button from './ui/Button';
import Modal from './ui/Modal';
import ComputerSpecsView from './specs/ComputerSpecsView';
import { login, getUser, logout } from "@/lib/auth";



// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [loginError, setLoginError] = useState('');
    const [activeView, setActiveView] = useState('specs'); // 'specs' | 'users'

    // ── Users state ──────────────────────────────────────────────────────────
    const [users, setUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [usersLoaded, setUsersLoaded] = useState(false);
    const [isUsersLoading, setIsUsersLoading] = useState(false);
    const [userFilters, setUserFilters] = useState({ search: '', role: '', status: '' });
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [userIdToDelete, setUserIdToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [toasts, setToasts] = useState([]);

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

    // ── Toast helper ─────────────────────────────────────────────────────────
    const showToast = (message, type = 'success') => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
    };

    // ── Load users when Users tab first clicked ──────────────────────────────
    const loadUsers = async () => {
        setIsUsersLoading(true);
        try {
            const data = await userService.getUsers();
            setUsers(data);
            setFilteredUsers(data);
            setUsersLoaded(true);
        } catch (e) {
            showToast('Failed to load users.', 'error');
        } finally {
            setIsUsersLoading(false);
        }
    };

    const handleSwitchView = (view) => {
        setActiveView(view);
        if (view === 'users' && !usersLoaded) loadUsers();
    };

    // ── User filter logic ────────────────────────────────────────────────────
    React.useEffect(() => {
        let results = [...users];
        if (userFilters.search.trim()) {
            const q = userFilters.search.toLowerCase();
            results = results.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
        }
        if (userFilters.role) results = results.filter(u => u.role === userFilters.role);
        if (userFilters.status) results = results.filter(u => u.status === userFilters.status);
        setFilteredUsers(results);
    }, [users, userFilters]);

    // ── User CRUD ────────────────────────────────────────────────────────────
    const handleUserFormSubmit = async (formData) => {
        if (selectedUser) {
            const updated = await userService.updateUser(selectedUser.id, formData);
            setUsers(prev => prev.map(u => u.id === selectedUser.id ? updated : u));
            showToast('User updated successfully.');
        } else {
            const created = await userService.createUser(formData);
            setUsers(prev => [...prev, created]);
            showToast('User registered successfully.');
        }
    };

    const handleDeleteConfirm = async () => {
        if (!userIdToDelete) return;
        setIsDeleting(true);
        try {
            await userService.deleteUser(userIdToDelete);
            setUsers(prev => prev.filter(u => u.id !== userIdToDelete));
            showToast('User deleted.');
        } catch (e) {
            showToast('Failed to delete user.', 'error');
        } finally {
            setIsDeleting(false);
            setIsDeleteModalOpen(false);
            setUserIdToDelete(null);
        }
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
    return (
        <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col md:flex-row font-sans relative overflow-x-hidden">
            {/* Ambient background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-5%] w-[550px] h-[550px] rounded-full bg-indigo-400/8 blur-[120px] animate-pulse" />
                <div className="absolute bottom-[5%] right-[-5%] w-[600px] h-[600px] rounded-full bg-cyan-400/8 blur-[140px] animate-pulse" />
            </div>

            {/* Toast notifications */}
            <div className="fixed top-4 right-4 z-50 space-y-2">
                {toasts.map(t => (
                    <div key={t.id} className={`flex items-center space-x-2 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold border transition-all ${t.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
                        <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            {t.type === 'error'
                                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />}
                        </svg>
                        <span>{t.message}</span>
                    </div>
                ))}
            </div>

            {/* ── Left Sidebar ─────────────────────────────────────────────── */}
            <aside className="sticky top-0 w-full md:w-64 md:h-screen bg-white border-b md:border-b-0 md:border-r border-slate-200/80 flex flex-col shrink-0 z-20">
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
                        onClick={() => handleSwitchView('specs')}
                        className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${activeView === 'specs' ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100/50' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                    >
                        <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <span>Computer Specs</span>
                    </button>

                    <button
                        onClick={() => handleSwitchView('users')}
                        className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${activeView === 'users' ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100/50' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                    >
                        <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Users</span>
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
                        onClick={handleLogout}
                        className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                    >
                        <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        <span>Sign out</span>
                    </button>
                </div>
            </aside>

            {/* ── Main content ─────────────────────────────────────────────── */}
            <main className="flex-grow p-6 md:p-8 overflow-y-auto space-y-6 z-10">

                {/* ══ SPECS VIEW ══════════════════════════════════════════════ */}
                {activeView === 'specs' && <ComputerSpecsView />}

                {/* ══ USERS VIEW ══════════════════════════════════════════════ */}
                {activeView === 'users' && (
                    <>
                        <header className="flex items-center justify-between pb-4 border-b border-slate-200/80">
                            <div>
                                <h2 className="text-2xl font-black tracking-tight text-slate-900">User Management</h2>
                                <span className="text-xs text-slate-500 font-medium">System access accounts</span>
                            </div>
                            <Button onClick={() => { setSelectedUser(null); setIsFormModalOpen(true); }}
                                className="inline-flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-all cursor-pointer">
                                <UserPlus className="w-4 h-4" />
                                <span>Add User</span>
                            </Button>
                        </header>

                        <UserFilters filters={userFilters} onChange={setUserFilters} />

                        {isUsersLoading ? (
                            <div className="flex flex-col items-center justify-center py-20 space-y-3">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
                                <span className="text-sm font-semibold text-slate-500">Loading users...</span>
                            </div>
                        ) : (
                            <UserTable
                                users={filteredUsers}
                                onEdit={user => { setSelectedUser(user); setIsFormModalOpen(true); }}
                                onDelete={id => { setUserIdToDelete(id); setIsDeleteModalOpen(true); }}
                            />
                        )}

                        {/* User form modal */}
                        <UserFormModal
                            isOpen={isFormModalOpen}
                            onClose={() => { setIsFormModalOpen(false); setSelectedUser(null); }}
                            onSubmit={handleUserFormSubmit}
                            user={selectedUser}
                            showToast={showToast}
                        />

                        {/* Delete confirm modal */}
                        <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title="Delete User">
                            <div className="flex flex-col items-center text-center space-y-4 py-2">
                                <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center">
                                    <AlertTriangle className="w-6 h-6 text-rose-500" />
                                </div>
                                <p className="text-sm text-slate-600">Are you sure you want to delete this user? This action cannot be undone.</p>
                                <div className="flex space-x-3 w-full">
                                    <Button variant="outline" className="flex-1" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
                                    <Button className="flex-1 bg-rose-600 hover:bg-rose-700 text-white" onClick={handleDeleteConfirm} disabled={isDeleting}>
                                        {isDeleting ? 'Deleting...' : 'Delete'}
                                    </Button>
                                </div>
                            </div>
                        </Modal>
                    </>
                )}
            </main>

            {/* ── Spec slide-over panel removed — now handled by ComputerSpecsView internally ── */}
        </div>
    );
}