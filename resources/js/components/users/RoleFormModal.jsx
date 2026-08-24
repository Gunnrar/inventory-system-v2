import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { Check, X, Shield, Trash2 } from 'lucide-react';
import { ROLE_TEMPLATES, saveRoleTemplate, deleteRoleTemplate } from '@/lib/permissions';

const MODULES = [
    { key: 'specs', label: 'Computer Specifications', description: 'View & configure computer hardware specs' },
    { key: 'floorplan', label: 'Interactive Floor Plan', description: 'Interactive CAD blueprint map and room workstation sandboxes' },
    { key: 'reports', label: 'Reports & Analytics', description: 'Access audit logs & system reports' },
    { key: 'computers', label: 'Workstations / Computers', description: 'Manage workstation inventory & employee assignments' },
    { key: 'products', label: 'Products & Peripherals', description: 'Product catalog & stock allocation' },
    { key: 'employees', label: 'Employees', description: 'Employee profiles & department assignments' },
    { key: 'departments', label: 'Departments', description: 'Department structures & hierarchy' },
    { key: 'users', label: 'User Accounts & Access', description: 'User registration & module permissions' },
    { key: 'audit', label: 'Audit', description: 'View & manage system audit logs' },
];

const DEFAULT_BLANK_PERMISSIONS = {
    specs: { view: false, create: false, edit: false, delete: false },
    floorplan: { view: false, create: false, edit: false, delete: false },
    reports: { view: false, create: false, edit: false, delete: false },
    computers: { view: false, create: false, edit: false, delete: false },
    products: { view: false, create: false, edit: false, delete: false },
    employees: { view: false, create: false, edit: false, delete: false },
    departments: { view: false, create: false, edit: false, delete: false },
    users: { view: false, create: false, edit: false, delete: false },
    audit: { view: false, create: false, edit: false, delete: false },
};

export default function RoleFormModal({
    isOpen,
    onClose,
    roleData = null,
    onSaveSuccess,
}) {
    const isEditing = Boolean(roleData);
    const [roleName, setRoleName] = useState('');
    const [description, setDescription] = useState('');
    const [permissions, setPermissions] = useState(DEFAULT_BLANK_PERMISSIONS);
    const [error, setError] = useState('');

    useEffect(() => {
        if (roleData) {
            setRoleName(roleData.label || '');
            setDescription(roleData.description || '');
            setPermissions(roleData.permissions || DEFAULT_BLANK_PERMISSIONS);
        } else {
            setRoleName('');
            setDescription('');
            setPermissions(ROLE_TEMPLATES['Support Staff'].permissions);
        }
        setError('');
    }, [roleData, isOpen]);

    const handleToggle = (moduleKey, actionKey) => {
        setPermissions(prev => {
            const currentModule = prev[moduleKey] || { view: false, create: false, edit: false, delete: false };
            const newValue = !currentModule[actionKey];

            let updatedModule = { ...currentModule, [actionKey]: newValue };
            if (actionKey === 'view' && !newValue) {
                updatedModule = { view: false, create: false, edit: false, delete: false };
            }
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

    const handleApplyPreset = (presetName) => {
        if (ROLE_TEMPLATES[presetName]) {
            setPermissions(ROLE_TEMPLATES[presetName].permissions);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!roleName.trim()) {
            setError('Role template name is required.');
            return;
        }

        saveRoleTemplate(roleName, description, permissions);
        if (onSaveSuccess) onSaveSuccess(roleName.trim());
        onClose();
    };

    const handleDelete = () => {
        if (roleData && roleData.isCustom) {
            deleteRoleTemplate(roleData.label);
            if (onSaveSuccess) onSaveSuccess(null);
            onClose();
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditing ? `Edit Role Template: ${roleData.label}` : 'Create Custom Role Template'}
            size="xl"
        >
            <form onSubmit={handleSubmit} className="space-y-6 font-sans">
                {error && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl">
                        {error}
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label="Role Template Name *"
                        placeholder="e.g. Tier 2 Support Specialist"
                        value={roleName}
                        onChange={(e) => setRoleName(e.target.value)}
                        disabled={roleData && !roleData.isCustom}
                        required
                    />
                    <Input
                        label="Description"
                        placeholder="Brief summary of permissions & responsibilities"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>

                {/* Role Template Presets */}
                <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
                        <Shield className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                        Base Preset Template:
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                        {Object.keys(ROLE_TEMPLATES).map(rName => (
                            <button
                                key={rName}
                                type="button"
                                onClick={() => handleApplyPreset(rName)}
                                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                {rName}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Module Access Matrix Table */}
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
                            {MODULES.map(({ key, label, description: modDesc }) => {
                                const modPerms = permissions[key] || { view: false, create: false, edit: false, delete: false };
                                const isAllActive = modPerms.view && modPerms.create && modPerms.edit && modPerms.delete;

                                return (
                                    <tr key={key} className="hover:bg-slate-50/60 transition-colors">
                                        <td className="py-3.5 px-5">
                                            <div className="text-xs font-bold text-slate-800">{label}</div>
                                            <div className="text-[10px] text-slate-400 font-medium">{modDesc}</div>
                                        </td>

                                        {['view', 'create', 'edit', 'delete'].map(action => (
                                            <td key={action} className="py-3.5 px-4 text-center align-middle">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggle(key, action)}
                                                    className={`w-6 h-6 rounded-lg inline-flex items-center justify-center transition-all cursor-pointer border ${modPerms[action]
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
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded border transition-colors cursor-pointer ${isAllActive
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

                <div className="flex items-center justify-between pt-2">
                    {roleData && roleData.isCustom ? (
                        <button
                            type="button"
                            onClick={handleDelete}
                            className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold border border-rose-200 flex items-center space-x-1 transition-colors cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Custom Role</span>
                        </button>
                    ) : (
                        <div />
                    )}

                    <div className="flex items-center space-x-3">
                        <Button variant="outline" size="md" onClick={onClose} type="button">
                            Cancel
                        </Button>
                        <Button variant="primary" size="md" type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                            {isEditing ? 'Update Role Template' : 'Save Role Template'}
                        </Button>
                    </div>
                </div>
            </form>
        </Modal>
    );
}
