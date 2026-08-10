import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { Check, X, Shield, Trash2 } from 'lucide-react';
import { ROLE_TEMPLATES, saveRoleTemplate, deleteRoleTemplate } from '@/lib/permissions';

const MODULES = [
    { key: 'specs', label: 'Computer Specifications', description: 'View & configure computer hardware specs' },
    { key: 'reports', label: 'Reports & Analytics', description: 'Access audit logs & system reports' },
    { key: 'computers', label: 'Workstations / Computers', description: 'Manage workstation inventory & employee assignments' },
    { key: 'products', label: 'Products & Peripherals', description: 'Product catalog & stock allocation' },
    { key: 'employees', label: 'Employees', description: 'Employee profiles & department assignments' },
    { key: 'departments', label: 'Departments', description: 'Department structures & hierarchy' },
    { key: 'users', label: 'User Accounts & Access', description: 'User registration & module permissions' },
];

const DEFAULT_BLANK_PERMISSIONS = {
    specs: { view: false, create: false, edit: false, delete: false },
    reports: { view: false, create: false, edit: false, delete: false },
    computers: { view: false, create: false, edit: false, delete: false },
    products: { view: false, create: false, edit: false, delete: false },
    employees: { view: false, create: false, edit: false, delete: false },
    departments: { view: false, create: false, edit: false, delete: false },
    users: { view: false, create: false, edit: false, delete: false },
};

export default function RoleFormModal({
    isOpen,
    onClose,
    roleData = null, // If set, editing an existing custom role
    onSaved,
}) {
    const [roleName, setRoleName] = useState('');
    const [description, setDescription] = useState('');
    const [permissions, setPermissions] = useState(DEFAULT_BLANK_PERMISSIONS);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            if (roleData) {
                setRoleName(roleData.label || roleData.name || '');
                setDescription(roleData.description || '');
                setPermissions(roleData.permissions || DEFAULT_BLANK_PERMISSIONS);
            } else {
                setRoleName('');
                setDescription('');
                setPermissions(ROLE_TEMPLATES['Support Staff'].permissions);
            }
            setError('');
        }
    }, [isOpen, roleData]);

    const handleToggle = (moduleKey, actionKey) => {
        setPermissions(prev => ({
            ...prev,
            [moduleKey]: {
                ...prev[moduleKey],
                [actionKey]: !prev[moduleKey]?.[actionKey],
            }
        }));
    };

    const handleToggleRow = (moduleKey) => {
        setPermissions(prev => {
            const current = prev[moduleKey] || { view: false, create: false, edit: false, delete: false };
            const allOn = current.view && current.create && current.edit && current.delete;
            return {
                ...prev,
                [moduleKey]: {
                    view: !allOn,
                    create: !allOn,
                    edit: !allOn,
                    delete: !allOn,
                }
            };
        });
    };

    const handleApplyPreset = (presetName) => {
        if (ROLE_TEMPLATES[presetName]) {
            setPermissions(ROLE_TEMPLATES[presetName].permissions);
        } else if (presetName === 'blank') {
            setPermissions(DEFAULT_BLANK_PERMISSIONS);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!roleName.trim()) {
            setError('Role name is required.');
            return;
        }

        saveRoleTemplate(roleName, description, permissions);
        if (onSaved) onSaved(roleName.trim());
        onClose();
    };

    const handleDelete = () => {
        if (roleData?.label && confirm(`Are you sure you want to delete the role template "${roleData.label}"?`)) {
            deleteRoleTemplate(roleData.label);
            if (onSaved) onSaved(null);
            onClose();
        }
    };

    const isCustom = roleData?.isCustom;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={roleData ? `Edit Role Template: ${roleData.label}` : 'Create New System Role Template'}
            size="xl"
        >
            <form onSubmit={handleSubmit} className="space-y-5 font-sans">
                {error && (
                    <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold rounded-xl">
                        {error}
                    </div>
                )}

                {/* Role Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
                    <Input
                        label="Role Name"
                        value={roleName}
                        onChange={(e) => { setRoleName(e.target.value); setError(''); }}
                        placeholder="e.g. Inventory Manager, Field Technician"
                        disabled={!!(roleData && !isCustom)}
                        required
                    />
                    <Input
                        label="Role Description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Brief summary of permissions & responsibilities"
                    />
                </div>

                {/* Quick Preset Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white border border-slate-200 rounded-xl p-3 gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center">
                        <Shield className="w-3.5 h-3.5 mr-1.5 text-indigo-500" />
                        Quick Base Templates:
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => handleApplyPreset('IT Administrator')}
                            className="px-2.5 py-1 text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors"
                        >
                            IT Admin (Full)
                        </button>
                        <button
                            type="button"
                            onClick={() => handleApplyPreset('Department Manager')}
                            className="px-2.5 py-1 text-xs font-bold bg-violet-50 text-violet-700 border border-violet-200 rounded-lg hover:bg-violet-100 transition-colors"
                        >
                            Manager
                        </button>
                        <button
                            type="button"
                            onClick={() => handleApplyPreset('Support Staff')}
                            className="px-2.5 py-1 text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors"
                        >
                            Support
                        </button>
                        <button
                            type="button"
                            onClick={() => handleApplyPreset('Inventory Auditor')}
                            className="px-2.5 py-1 text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors"
                        >
                            Read-Only
                        </button>
                    </div>
                </div>

                {/* Permissions Matrix */}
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
                                                onClick={() => handleToggleRow(key)}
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

                {/* Footer Buttons */}
                <div className="flex items-center justify-between pt-2">
                    <div>
                        {isCustom && (
                            <button
                                type="button"
                                onClick={handleDelete}
                                className="px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition flex items-center gap-1.5"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete Role
                            </button>
                        )}
                    </div>
                    <div className="flex items-center space-x-3">
                        <Button variant="outline" size="md" onClick={onClose} type="button">
                            Cancel
                        </Button>
                        <Button variant="primary" size="md" type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                            Save Role Template
                        </Button>
                    </div>
                </div>
            </form>
        </Modal>
    );
}
