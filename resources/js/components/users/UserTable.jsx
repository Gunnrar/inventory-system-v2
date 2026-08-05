import React from 'react';
import { Edit2, Trash2, Shield } from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { hasPermission } from '@/lib/permissions';

export default function UserTable({
    users,
    isLoading,
    onEdit,
    onDelete,
    onManagePermissions,
    currentUser,
}) {
    const isITAdmin = currentUser?.role === 'IT Administrator';
    const canEditUser = hasPermission(currentUser, 'users', 'edit');
    const canDeleteUser = hasPermission(currentUser, 'users', 'delete');
    // Helper to format ISO dates nicely
    const formatDate = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    // Helper to render role badge
    const renderRoleBadge = (role) => {
        switch (role) {
            case 'IT Administrator':
                return <Badge variant="indigo">{role}</Badge>;
            case 'IT Support Staff':
                return <Badge variant="sky">{role}</Badge>;
            default:
                return <Badge variant="slate">{role}</Badge>;
        }
    };

    // Helper to render status badge
    const renderStatusBadge = (status) => {
        return status === 'Active'
            ? <Badge variant="emerald">{status}</Badge>
            : <Badge variant="rose">{status}</Badge>;
    };

    if (isLoading) {
        return (
            <div className="bg-white border border-slate-100 rounded-xl shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-100">
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">User</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Role</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Joined Date</th>
                            <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {[1, 2, 3, 4].map((n) => (
                            <tr key={n} className="animate-pulse">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="h-9 w-9 rounded-full bg-slate-200" />
                                        <div className="flex flex-col gap-1.5">
                                            <div className="h-4 w-28 bg-slate-200 rounded" />
                                            <div className="h-3 w-36 bg-slate-200 rounded" />
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="h-5 w-16 bg-slate-200 rounded-full" />
                                </td>
                                <td className="px-6 py-4">
                                    <div className="h-5 w-16 bg-slate-200 rounded-full" />
                                </td>
                                <td className="px-6 py-4">
                                    <div className="h-4 w-20 bg-slate-200 rounded" />
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex justify-end gap-2">
                                        <div className="h-8 w-8 bg-slate-200 rounded-lg" />
                                        <div className="h-8 w-8 bg-slate-200 rounded-lg" />
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    if (users.length === 0) {
        return (
            <div className="bg-white border border-slate-100 rounded-xl shadow-sm p-12 flex flex-col items-center justify-center text-center">
                <div className="h-12 w-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mb-4">
                    <UserX className="h-6 w-6" />
                </div>
                <h4 className="text-base font-bold text-slate-800 mb-1">No users found</h4>
                <p className="text-sm text-slate-500 max-w-sm">
                    We couldn't find any users matching your criteria. Try adjusting your search query or filters.
                </p>
            </div>
        );
    }

    return (
        <div className="bg-white border border-slate-100 rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50/75 border-b border-slate-100">
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">User name</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Role</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Joined Date</th>
                            <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {users.map((user) => (
                            <tr
                                key={user.id}
                                className="group hover:bg-slate-50/50 transition-colors duration-150"
                            >
                                {/* User Info */}
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="h-9 w-9 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-semibold text-sm group-hover:scale-105 transition-transform duration-200">
                                            {user.username.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-sm font-semibold text-slate-800">{user.username}</span>
                                            <span className="text-xs text-slate-500">{user.email}</span>
                                        </div>
                                    </div>
                                </td>

                                {/* Role */}
                                <td className="px-6 py-4 align-middle">
                                    {renderRoleBadge(user.role)}
                                </td>

                                {/* Status */}
                                <td className="px-6 py-4 align-middle">
                                    {renderStatusBadge(user.status)}
                                </td>

                                {/* Joined Date */}
                                <td className="px-6 py-4 align-middle text-sm text-slate-500">
                                    {formatDate(user.created_at || user.createdAt)}
                                </td>

                                 {/* Action Buttons */}
                                <td className="px-6 py-4 align-middle text-right">
                                    <div className="flex justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity duration-150">
                                        {isITAdmin && user.role !== 'IT Administrator' && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onManagePermissions && onManagePermissions(user)}
                                                className="h-8 w-8 p-0 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                                                title="Manage Access & Permissions"
                                            >
                                                <Shield className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                        {canEditUser && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onEdit(user)}
                                                className="h-8 w-8 p-0 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                                                title="Edit User"
                                            >
                                                <Edit2 className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                        {canDeleteUser && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onDelete(user.id)}
                                                className="h-8 w-8 p-0 text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                                title="Delete User"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
