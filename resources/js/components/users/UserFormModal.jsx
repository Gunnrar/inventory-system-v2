import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';

const initialFormState = {
    username: '',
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

    // Reset or load user details when modal opens/changes
    useEffect(() => {
        if (isOpen) {
            if (user) {
                setFormData({
                    username: user.username || '',
                    name: user.name || '',
                    email: user.email || '',
                    role: user.role || '',
                    status: user.status || ''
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

                {/* Email */}
                <Input
                    label="Email Address"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    error={errors.email}
                    disabled={isSubmitting}
                    required
                />
                <Input
                    label="Password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter password"
                    error={errors.username}
                    disabled={isSubmitting}
                    required
                />


                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Department — read-only, managed via Employees module */}
                    <div className="flex flex-col gap-1.5 md:col-span-2">
                        <label className="text-xs font-semibold text-slate-700 tracking-wide">
                            Department
                        </label>
                        <div className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                            <svg className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            {user?.department?.name ? (
                                <span className="text-sm font-semibold text-slate-700">{user.department.name}</span>
                            ) : (
                                <span className="text-sm text-slate-400 italic">Not assigned — set via Employees module</span>
                            )}
                        </div>
                    </div>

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
                            <option value=""></option>
                            <option value="IT Administrator">IT Administrator</option>
                            <option value="IT Support Staff">IT Support Staff</option>
                        </select>
                    </div>

                    {/* Status */}
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-700 tracking-wide">
                            Account Status
                        </label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            disabled={isSubmitting}
                            className="w-full px-3.5 py-2 text-sm text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all duration-200"
                        >
                            <option value=""></option>
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                        </select>
                    </div>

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
