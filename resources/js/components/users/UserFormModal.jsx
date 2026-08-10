import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { getAllRoleTemplates } from '@/lib/permissions';

const initialFormState = {
    username: '',
    name: '',
    role: '',
    password: '',
};

export default function UserFormModal({
    isOpen,
    onClose,
    onSubmit,
    user = null, // If set, we are in Edit mode
}) {
    const [formData, setFormData] = useState(initialFormState);
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [apiError, setApiError] = useState('');
    const [roleTemplates, setRoleTemplates] = useState({});

    // Load available role templates
    useEffect(() => {
        const updateRoles = () => setRoleTemplates(getAllRoleTemplates());
        updateRoles();
        window.addEventListener('role_templates_updated', updateRoles);
        return () => window.removeEventListener('role_templates_updated', updateRoles);
    }, []);

    // Reset or load user details when modal opens/changes
    useEffect(() => {
        if (isOpen) {
            if (user) {
                setFormData({
                    username: user.username || '',
                    name: user.name || '',
                    role: user.role || '',
                    password: '',
                });
            } else {
                setFormData(initialFormState);
            }
            setErrors({});
            setApiError('');
            setIsSubmitting(false);
        }
    }, [isOpen, user]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        // Clear field validation error when user types
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
        setApiError('');
    };

    const validate = () => {
        const newErrors = {};
        if (!formData.username.trim()) {
            newErrors.username = 'Username is required.';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setIsSubmitting(true);
        setApiError('');

        try {
            await onSubmit(formData);
            onClose();
        } catch (error) {
            setApiError(error.message || 'An error occurred. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const isEdit = !!user;
    const roleOptions = Object.keys(roleTemplates);

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEdit ? 'Edit User Profile' : 'Register New User'}
            size="md"
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                {apiError && (
                    <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold rounded-lg animate-fadeIn">
                        {apiError}
                    </div>
                )}

                <Input
                    label="Username"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Enter username"
                    error={errors.username}
                    disabled={isSubmitting}
                    required
                />

                {/* Name */}
                <Input
                    label="Name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter name"
                    error={errors.name}
                    disabled={isSubmitting}
                    required
                />

                <Input
                    label="Password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder={isEdit ? "Leave blank to keep unchanged" : "Enter password"}
                    error={errors.password}
                    disabled={isSubmitting}
                    required={!isEdit}
                />

                {/* Role */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-700 tracking-wide">
                        System Role
                    </label>
                    <select
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                        disabled={isSubmitting}
                        className="w-full px-3.5 py-2 text-sm text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all duration-200"
                    >
                        <option value="">Select Role</option>
                        {roleOptions.map(r => (
                            <option key={r} value={r}>
                                {r} {roleTemplates[r]?.isCustom ? '(Custom Role)' : ''}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Footer Buttons */}
                <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-slate-100">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        isLoading={isSubmitting}
                    >
                        {isEdit ? 'Save Changes' : 'Create User'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
