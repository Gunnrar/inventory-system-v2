import React, { useState, useEffect } from 'react';
import { UserPlus, AlertTriangle } from 'lucide-react';
import DashboardLayout from './DashboardLayout';
import UserFilters from './users/UserFilters';
import UserTable from './users/UserTable';
import UserFormModal from './users/UserFormModal';
import Button from './ui/Button';
import Modal from './ui/Modal';
import { userService } from '../services/userService';

export default function App() {
    const [currentTab, setCurrentTab] = useState('users');
    const [users, setUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filters, setFilters] = useState({ search: '', role: '', status: '' });
    
    // Modal states
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null); // If editing
    
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [userIdToDelete, setUserIdToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Toast Notification states
    const [toasts, setToasts] = useState([]);

    // Add toast helper
    const showToast = (message, type = 'success') => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 3000);
    };

    // Load users on mount
    const loadUsers = async () => {
        setIsLoading(true);
        try {
            const data = await userService.getUsers();
            setUsers(data);
        } catch (error) {
            console.error('Failed to load users', error);
            showToast('Failed to load user list', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    // Filter logic
    useEffect(() => {
        let results = [...users];
        
        if (filters.search.trim()) {
            const query = filters.search.toLowerCase();
            results = results.filter(
                user => 
                    user.name.toLowerCase().includes(query) || 
                    user.email.toLowerCase().includes(query)
            );
        }

        if (filters.role) {
            results = results.filter(user => user.role === filters.role);
        }

        if (filters.status) {
            results = results.filter(user => user.status === filters.status);
        }

        setFilteredUsers(results);
    }, [users, filters]);

    // Handle Form Submit (Create / Edit)
    const handleFormSubmit = async (formData) => {
        if (selectedUser) {
            // Update
            const updated = await userService.updateUser(selectedUser.id, formData);
            setUsers(prev => prev.map(u => u.id === selectedUser.id ? updated : u));
            showToast('User profile updated successfully.');
        } else {
            // Create
            const created = await userService.createUser(formData);
            setUsers(prev => [...prev, created]);
            showToast('New user registered successfully.');
        }
    };

    // Handle Delete Confirm
    const handleDeleteConfirm = async () => {
        if (!userIdToDelete) return;
        setIsDeleting(true);
        try {
            await userService.deleteUser(userIdToDelete);
            setUsers(prev => prev.filter(u => u.id !== userIdToDelete));
            showToast('User account deleted successfully.', 'success');
            setIsDeleteModalOpen(false);
        } catch (error) {
            showToast(error.message || 'Failed to delete user', 'error');
        } finally {
            setIsDeleting(false);
            setUserIdToDelete(null);
        }
    };

    // Actions
    const handleOpenCreate = () => {
        setSelectedUser(null);
        setIsFormModalOpen(true);
    };

    const handleOpenEdit = (user) => {
        setSelectedUser(user);
        setIsFormModalOpen(true);
    };

    const handleOpenDelete = (id) => {
        setUserIdToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const handleClearFilters = () => {
        setFilters({ search: '', role: '', status: '' });
    };

    return (
        <DashboardLayout currentTab={currentTab} onTabChange={setCurrentTab}>
            {/* View Render mapping (User module is active) */}
            {currentTab === 'users' && (
                <div className="flex flex-col gap-6">
                    {/* Header Controls */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-xl font-bold text-slate-800 tracking-tight">System Users</h1>
                            <p className="text-xs text-slate-500 mt-1">Manage and audit system account access controls and permissions.</p>
                        </div>
                        <Button
                            variant="primary"
                            icon={UserPlus}
                            onClick={handleOpenCreate}
                            className="w-full sm:w-auto"
                        >
                            Add New User
                        </Button>
                    </div>

                    {/* Filter Bar */}
                    <UserFilters 
                        filters={filters}
                        onChange={setFilters}
                        onClear={handleClearFilters}
                    />

                    {/* Main Users Table */}
                    <UserTable 
                        users={filteredUsers}
                        isLoading={isLoading}
                        onEdit={handleOpenEdit}
                        onDelete={handleOpenDelete}
                    />

                    {/* Form Modal (Create / Edit) */}
                    <UserFormModal 
                        isOpen={isFormModalOpen}
                        onClose={() => setIsFormModalOpen(false)}
                        onSubmit={handleFormSubmit}
                        user={selectedUser}
                    />

                    {/* Deletion Confirmation Modal */}
                    <Modal
                        isOpen={isDeleteModalOpen}
                        onClose={() => !isDeleting && setIsDeleteModalOpen(false)}
                        title="Confirm Account Deletion"
                        size="sm"
                    >
                        <div className="flex flex-col items-center text-center">
                            <div className="h-12 w-12 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 mb-4 animate-bounce">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <h4 className="text-base font-bold text-slate-800 mb-2">Delete User Account?</h4>
                            <p className="text-xs text-slate-500 leading-relaxed mb-6">
                                Are you sure you want to delete this user? This action is permanent and cannot be undone. All settings associated with this account will be wiped.
                            </p>
                            
                            <div className="flex items-center gap-3 w-full">
                                <Button
                                    variant="outline"
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    disabled={isDeleting}
                                    className="flex-1"
                                >
                                    No, Keep it
                                </Button>
                                <Button
                                    variant="danger"
                                    onClick={handleDeleteConfirm}
                                    isLoading={isDeleting}
                                    className="flex-1"
                                >
                                    Yes, Delete
                                </Button>
                            </div>
                        </div>
                    </Modal>

                    {/* Elegant Toast Notifications */}
                    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
                        {toasts.map((toast) => (
                            <div 
                                key={toast.id}
                                className={`px-4 py-3 rounded-xl border shadow-xl flex items-center gap-3 text-xs font-semibold select-none animate-slideLeft transition-all duration-300
                                    ${toast.type === 'error'
                                        ? 'bg-rose-50 border-rose-100 text-rose-700'
                                        : 'bg-emerald-50 border-emerald-105 text-emerald-800'
                                    }
                                `}
                            >
                                <div className={`h-2 w-2 rounded-full ${toast.type === 'error' ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                <span>{toast.message}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}