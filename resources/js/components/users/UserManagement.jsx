import React, { useEffect, useState } from 'react';
import { AlertTriangle, UserPlus, ShieldPlus } from 'lucide-react';
import { userService } from '../../services/userService';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import UserFilters from './UserFilters';
import UserFormModal from './UserFormModal';
import UserTable from './UserTable';
import UserPermissionsModal from './UserPermissionsModal';
import RoleFormModal from './RoleFormModal';

import { hasPermission, getAllRoleTemplates } from '@/lib/permissions';

export default function UserManagement({ currentUser }) {
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filters, setFilters] = useState({ search: '', role: '' });
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [permissionsUser, setPermissionsUser] = useState(null);
    const [userIdToDelete, setUserIdToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [toasts, setToasts] = useState([]);

    // Role modal state
    const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
    const [selectedRoleData, setSelectedRoleData] = useState(null);
    const [roleTemplates, setRoleTemplates] = useState({});

    const canCreateUser = hasPermission(currentUser, 'users', 'create');

    const updateRoleTemplates = () => setRoleTemplates(getAllRoleTemplates());

    useEffect(() => {
        updateRoleTemplates();
        window.addEventListener('role_templates_updated', updateRoleTemplates);
        return () => window.removeEventListener('role_templates_updated', updateRoleTemplates);
    }, []);

    const showToast = (message, type = 'success') => {
        const id = Date.now();
        setToasts((current) => [...current, { id, message, type }]);
        setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3000);
    };

    const loadUsers = async () => {
        setIsLoading(true);
        try {
            setUsers(await userService.getUsers());
        } catch {
            showToast('Failed to load users.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { loadUsers(); }, []);

    const filteredUsers = users.filter((user) => {
        const query = filters.search.trim().toLowerCase();
        const matchesSearch = !query || [user.name, user.username]
            .some((value) => value?.toLowerCase().includes(query));

        return matchesSearch
            && (!filters.role || user.role === filters.role);
    });

    const handleSubmit = async (formData) => {
        if (selectedUser) {
            const updated = await userService.updateUser(selectedUser.id, formData);
            setUsers((current) => current.map((user) => user.id === updated.id ? updated : user));
            showToast('User updated successfully.');
        } else {
            const created = await userService.createUser(formData);
            setUsers((current) => [...current, created]);
            showToast('User registered successfully.');
        }
    };

    const handleSavePermissions = async (userId, permissions) => {
        try {
            const updated = await userService.updateUser(userId, { permissions });
            setUsers((current) => current.map((user) => user.id === updated.id ? updated : user));
            showToast('Module permissions updated successfully.');
        } catch (error) {
            showToast(error.message || 'Failed to update permissions.', 'error');
            throw error;
        }
    };

    const handleDeleteConfirm = async () => {
        if (!userIdToDelete) return;

        setIsDeleting(true);
        try {
            await userService.deleteUser(userIdToDelete);
            setUsers((current) => current.filter((user) => user.id !== userIdToDelete));
            showToast('User deleted.');
        } catch (error) {
            showToast(error.message || 'Failed to delete user.', 'error');
        } finally {
            setIsDeleting(false);
            setUserIdToDelete(null);
        }
    };

    return (
        <>
            <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full font-sans">
                <div className="fixed top-4 right-4 z-50 space-y-2">
                    {toasts.map((toast) => (
                        <div key={toast.id} className={`px-4 py-3 rounded-xl shadow-lg text-sm font-semibold border ${toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>{toast.message}</div>
                    ))}
                </div>

                <header className="sticky top-4 z-30 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl md:rounded-3xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all">
                    <div>
                        <h2 className="text-2xl font-black tracking-tight text-slate-900">User Management</h2>
                        <span className="text-xs text-slate-500 font-medium">System access accounts & role permissions</span>
                    </div>
                    {canCreateUser && (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => { setSelectedRoleData(null); setIsRoleModalOpen(true); }}
                                className="inline-flex items-center space-x-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-all cursor-pointer border border-slate-200"
                            >
                                <ShieldPlus className="w-4 h-4 text-indigo-600" />
                                <span>Create Role</span>
                            </button>
                            <Button onClick={() => { setSelectedUser(null); setIsFormModalOpen(true); }} className="inline-flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-all cursor-pointer">
                                <UserPlus className="w-4 h-4" />
                                <span>Add User</span>
                            </Button>
                        </div>
                    )}
                </header>

                {/* Custom Roles Bar */}
                <div className="bg-slate-50/70 border border-slate-200/60 rounded-2xl p-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px] mr-1">
                        System Role Templates:
                    </span>
                    {Object.keys(roleTemplates).map(roleKey => {
                        const r = roleTemplates[roleKey];
                        return (
                            <button
                                key={roleKey}
                                type="button"
                                onClick={() => { setSelectedRoleData(r); setIsRoleModalOpen(true); }}
                                className={`px-2.5 py-1 rounded-lg font-bold border transition flex items-center gap-1.5 cursor-pointer ${r.isCustom
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                            >
                                <span>{r.label || roleKey}</span>
                                {r.isCustom && <span className="text-[9px] bg-emerald-200 text-emerald-800 px-1 rounded font-extrabold">Custom</span>}
                            </button>
                        );
                    })}
                </div>

                <UserFilters filters={filters} onChange={setFilters} onClear={() => setFilters({ search: '', role: '' })} />
                <UserTable
                    users={filteredUsers}
                    isLoading={isLoading}
                    onEdit={(user) => { setSelectedUser(user); setIsFormModalOpen(true); }}
                    onDelete={setUserIdToDelete}
                    onManagePermissions={(user) => setPermissionsUser(user)}
                    currentUser={currentUser}
                />
                <UserFormModal isOpen={isFormModalOpen} onClose={() => { setIsFormModalOpen(false); setSelectedUser(null); }} onSubmit={handleSubmit} user={selectedUser} />

                {permissionsUser && (
                    <UserPermissionsModal
                        isOpen={Boolean(permissionsUser)}
                        onClose={() => setPermissionsUser(null)}
                        user={permissionsUser}
                        onSave={handleSavePermissions}
                    />
                )}

                {/* Role Creation & Editing Modal */}
                <RoleFormModal
                    isOpen={isRoleModalOpen}
                    onClose={() => { setIsRoleModalOpen(false); setSelectedRoleData(null); }}
                    roleData={selectedRoleData}
                    onSaveSuccess={(name) => {
                        updateRoleTemplates();
                        showToast(name ? `Role template "${name}" saved!` : 'Role template deleted.');
                    }}
                />

                <Modal isOpen={Boolean(userIdToDelete)} onClose={() => setUserIdToDelete(null)} title="Delete User">
                    <div className="flex flex-col items-center text-center space-y-4 py-2">
                        <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center"><AlertTriangle className="w-6 h-6 text-rose-500" /></div>
                        <p className="text-sm text-slate-600">Are you sure you want to delete this user? This action cannot be undone.</p>
                        <div className="flex space-x-3 w-full">
                            <Button variant="outline" className="flex-1" onClick={() => setUserIdToDelete(null)}>Cancel</Button>
                            <Button className="flex-1 bg-rose-600 hover:bg-rose-700 text-white" onClick={handleDeleteConfirm} disabled={isDeleting}>{isDeleting ? 'Deleting...' : 'Delete'}</Button>
                        </div>
                    </div>
                </Modal>
            </div>
        </>
    );
}