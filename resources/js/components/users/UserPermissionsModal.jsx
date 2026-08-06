import React, { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { ShieldCheck, Check, X, Sliders } from 'lucide-react';

const MODULES = [
    { key: 'specs', label: 'Computer Specs', description: 'Access and scan workstation hardware specifications' },
    { key: 'reports', label: 'Reports & Analytics', description: 'View system analytics, inventory distribution, and exports' },
    { key: 'computers', label: 'Computers Management', description: 'Manage computer records and IP/MAC assignments' },
    { key: 'products', label: 'Products Catalog', description: 'Manage hardware components (CPU, RAM, GPU, Monitors)' },
    { key: 'employees', label: 'Employees Directory', description: 'Manage employee personnel records and assignments' },
    { key: 'departments', label: 'Departments', description: 'Manage company organizational departments' },
];

const DEFAULT_FULL_PERMISSIONS = {
    specs: { view: true, create: true, edit: true, delete: true },
    reports: { view: true, create: true, edit: true, delete: true },
    computers: { view: true, create: true, edit: true, delete: true },
    products: { view: true, create: true, edit: true, delete: true },
    employees: { view: true, create: true, edit: true, delete: true },
    departments: { view: true, create: true, edit: true, delete: true },
};

const DEFAULT_SUPPORT_PERMISSIONS = {
    specs: { view: true, create: true, edit: true, delete: false },
    reports: { view: true, create: true, edit: true, delete: false },
    computers: { view: true, create: true, edit: true, delete: false },
    products: { view: true, create: true, edit: true, delete: false },
    employees: { view: true, create: true, edit: true, delete: false },
    departments: { view: true, create: false, edit: false, delete: false },
};

const DEFAULT_READONLY_PERMISSIONS = {
    specs: { view: true, create: false, edit: false, delete: false },
    reports: { view: true, create: false, edit: false, delete: false },
    computers: { view: true, create: false, edit: false, delete: false },
    products: { view: true, create: false, edit: false, delete: false },
    employees: { view: true, create: false, edit: false, delete: false },
    departments: { view: true, create: false, edit: false, delete: false },
};

export default function UserPermissionsModal({ isOpen, onClose, user, onSave }) {
    if (!user) return null;

    const initialPermissions = user.permissions || (user.role === 'IT Administrator' ? DEFAULT_FULL_PERMISSIONS : DEFAULT_SUPPORT_PERMISSIONS);
    const [permissions, setPermissions] = useState(initialPermissions);
    const [isSaving, setIsSaving] = useState(false);

    const handleToggle = (moduleKey, actionKey) => {
        setPermissions(prev => {
            const currentModule = prev[moduleKey] || { view: false, create: false, edit: false, delete: false };
            const newValue = !currentModule[actionKey];
            
            // If turning off view, turn off all actions for that module
            let updatedModule = { ...currentModule, [actionKey]: newValue };
            if (actionKey === 'view' && !newValue) {
                updatedModule = { view: false, create: false, edit: false, delete: false };
            }
            // If turning on create/edit/delete, automatically turn on view
            if (actionKey !== 'view' && newValue) {
                updatedModule.view = true;
            }

            return {
                ...prev,
                [moduleKey]: updatedModule
            };
        });
    };

    const handleToggleAllRow = (moduleKey) => {
        setPermissions(prev => {
            const currentModule = prev[moduleKey] || { view: false, create: false, edit: false, delete: false };
            const allActive = currentModule.view && currentModule.create && currentModule.edit && currentModule.delete;
            const targetState = !allActive;
            return {
                ...prev,
                [moduleKey]: { view: targetState, create: targetState, edit: targetState, delete: targetState }
            };
        });
    };

    const handleApplyPreset = (preset) => {
        if (preset === 'full') setPermissions(DEFAULT_FULL_PERMISSIONS);
        if (preset === 'support') setPermissions(DEFAULT_SUPPORT_PERMISSIONS);
        if (preset === 'readonly') setPermissions(DEFAULT_READONLY_PERMISSIONS);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            await onSave(user.id, permissions);
            onClose();
        } catch (err) {
            console.error('Failed to save user permissions:', err);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Module Access Control & Permissions"
            size="xl"
        >
            <form onSubmit={handleSubmit} className="space-y-6 font-sans">
                {/* User Profile Header */}
                <div className="bg-slate-50 border border-slate-200/70 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center justify-center font-bold text-sm">
                            {user.username.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <div className="text-sm font-bold text-slate-800">{user.username}</div>
                            <div className="text-xs text-slate-500">{user.email}</div>
                        </div>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Badge variant={user.role === 'IT Administrator' ? 'indigo' : 'amber'}>
                            {user.role}
                        </Badge>
                    </div>
                </div>

                {/* Presets Toolbar */}
                <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-3">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
                        <Sliders className="w-3.5 h-3.5 mr-1 text-slate-400" />
                        Quick Presets:
                    </span>
                    <div className="flex items-center space-x-2">
                        <button
                            type="button"
                            onClick={() => handleApplyPreset('full')}
                            className="px-2.5 py-1 text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors"
                        >
                            Full Access (Admin)
                        </button>
                        <button
                            type="button"
                            onClick={() => handleApplyPreset('support')}
                            className="px-2.5 py-1 text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors"
                        >
                            Standard Support
                        </button>
                        <button
                            type="button"
                            onClick={() => handleApplyPreset('readonly')}
                            className="px-2.5 py-1 text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors"
                        >
                            Read Only
                        </button>
                    </div>
                </div>

                {/* Module Permissions Table */}
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                <th className="py-3 px-5">System Module</th>
                                <th className="py-3 px-4 text-center">View / Access</th>
                                <th className="py-3 px-4 text-center">Create</th>
                                <th className="py-3 px-4 text-center">Edit</th>
                                <th className="py-3 px-4 text-center">Delete</th>
                                <th className="py-3 px-4 text-center">Toggle All</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {MODULES.map(({ key, label, description }) => {
                                const modPerms = permissions[key] || { view: false, create: false, edit: false, delete: false };
                                const isAllActive = modPerms.view && modPerms.create && modPerms.edit && modPerms.delete;

                                return (
                                    <tr key={key} className="hover:bg-slate-50/60 transition-colors">
                                        <td className="py-3.5 px-5">
                                            <div className="text-xs font-bold text-slate-800">{label}</div>
                                            <div className="text-[10px] text-slate-400 font-medium">{description}</div>
                                        </td>

                                        {['view', 'create', 'edit', 'delete'].map(action => (
                                            <td key={action} className="py-3.5 px-4 text-center align-middle">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggle(key, action)}
                                                    className={`w-6 h-6 rounded-lg inline-flex items-center justify-center transition-all cursor-pointer border ${
                                                        modPerms[action]
                                                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                                            : 'bg-slate-50 text-slate-300 border-slate-200 hover:border-slate-300'
                                                    }`}
                                                >
                                                    {modPerms[action] ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <X className="w-3 h-3 stroke-[2]" />}
                                                </button>
                                            </td>
                                        ))}

                                        <td className="py-3.5 px-4 text-center align-middle">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleAllRow(key)}
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded border transition-colors ${
                                                    isAllActive
                                                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                                }`}
                                            >
                                                {isAllActive ? 'All On' : 'Toggle'}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end space-x-3 pt-2">
                    <Button variant="outline" size="md" onClick={onClose} type="button">
                        Cancel
                    </Button>
                    <Button variant="primary" size="md" isLoading={isSaving} type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                        Save Access Permissions
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
