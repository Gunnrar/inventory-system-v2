import React, { useState, useEffect } from 'react';

export default function EmployeeModal({ isOpen, onClose, onSave, employee }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [department, setDepartment] = useState('Engineering');
    const [assignedCpu, setAssignedCpu] = useState('');
    const [assignedRam, setAssignedRam] = useState('');
    const [assignedGpu, setAssignedGpu] = useState('');
    const [assignedStorage, setAssignedStorage] = useState('');
    
    // Inventory options for dropdown selects
    const [cpus, setCpus] = useState([]);
    const [gpus, setGpus] = useState([]);
    const [rams, setRams] = useState([]);
    const [storages, setStorages] = useState([]);
    
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const fetchSpecsOptions = async () => {
            try {
                const response = await fetch('/api/products');
                const products = await response.json();
                
                setCpus(products.filter(p => p.category === 'CPU'));
                setGpus(products.filter(p => p.category === 'GPU'));
                setRams(products.filter(p => p.category === 'RAM'));
                setStorages(products.filter(p => p.category === 'Storage'));
            } catch (error) {
                console.error('Error loading specs options:', error);
            }
        };

        if (isOpen) {
            fetchSpecsOptions();
        }
    }, [isOpen]);

    useEffect(() => {
        if (employee) {
            setName(employee.name || '');
            setEmail(employee.email || '');
            setDepartment(employee.department || 'Engineering');
            setAssignedCpu(employee.assigned_cpu || '');
            setAssignedRam(employee.assigned_ram || '');
            setAssignedGpu(employee.assigned_gpu || '');
            setAssignedStorage(employee.assigned_storage || '');
        } else {
            setName('');
            setEmail('');
            setDepartment('Engineering');
            setAssignedCpu('');
            setAssignedRam('');
            setAssignedGpu('');
            setAssignedStorage('');
        }
        setErrors({});
    }, [employee, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrors({});
        setIsSubmitting(true);

        const payload = {
            name,
            email,
            department,
            assigned_cpu: assignedCpu,
            assigned_ram: assignedRam,
            assigned_gpu: assignedGpu,
            assigned_storage: assignedStorage,
        };

        try {
            const url = employee ? `/api/employees/${employee.id}` : '/api/employees';
            const method = employee ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 422) {
                    setErrors(data.errors || {});
                } else {
                    alert(data.message || 'An error occurred.');
                }
            } else {
                onSave();
                onClose();
            }
        } catch (error) {
            console.error('Error saving employee:', error);
            alert('Failed to connect to the server.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 text-slate-800 dark:text-slate-100 transform transition-all animate-in fade-in zoom-in duration-200">
                
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-850">
                    <h3 className="text-xl font-semibold bg-gradient-to-r from-indigo-550 to-cyan-550 dark:from-indigo-400 dark:to-cyan-400 bg-clip-text text-transparent">
                        {employee ? 'Edit Employee Specs' : 'Register Employee'}
                    </h3>
                    <button 
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-650 dark:hover:text-slate-200 transition-colors p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Name */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Employee Name</label>
                            <input 
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className={`w-full bg-slate-50 dark:bg-slate-950 border ${errors.name ? 'border-red-500' : 'border-slate-200 dark:border-slate-850'} rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm`}
                                placeholder="e.g. John Doe"
                                required
                            />
                            {errors.name && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{errors.name[0]}</p>}
                        </div>

                        {/* Email */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Email Address</label>
                            <input 
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className={`w-full bg-slate-50 dark:bg-slate-950 border ${errors.email ? 'border-red-500' : 'border-slate-200 dark:border-slate-850'} rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm`}
                                placeholder="e.g. john.doe@company.com"
                                required
                            />
                            {errors.email && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{errors.email[0]}</p>}
                        </div>

                        {/* Department */}
                        <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Department</label>
                            <select
                                value={department}
                                onChange={(e) => setDepartment(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                            >
                                <option value="Engineering">Engineering / Development</option>
                                <option value="Research">Research & Development</option>
                                <option value="Security">Security / IT Admin</option>
                                <option value="Operations">Operations & Logistics</option>
                                <option value="Finance">Finance & Accounting</option>
                                <option value="HR">Human Resources</option>
                            </select>
                        </div>

                        {/* Assigned CPU */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Assigned CPU</label>
                            <input 
                                type="text"
                                list="cpu-options"
                                value={assignedCpu}
                                onChange={(e) => setAssignedCpu(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                                placeholder="Select or type CPU spec..."
                            />
                            <datalist id="cpu-options">
                                {cpus.map(p => <option key={p.id} value={p.name} />)}
                            </datalist>
                        </div>

                        {/* Assigned GPU */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Assigned GPU</label>
                            <input 
                                type="text"
                                list="gpu-options"
                                value={assignedGpu}
                                onChange={(e) => setAssignedGpu(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                                placeholder="Select or type GPU spec..."
                            />
                            <datalist id="gpu-options">
                                {gpus.map(p => <option key={p.id} value={p.name} />)}
                            </datalist>
                        </div>

                        {/* Assigned RAM */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-505 dark:text-slate-400 uppercase tracking-wider mb-1">Assigned RAM Memory</label>
                            <input 
                                type="text"
                                list="ram-options"
                                value={assignedRam}
                                onChange={(e) => setAssignedRam(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                                placeholder="Select or type RAM spec..."
                            />
                            <datalist id="ram-options">
                                {rams.map(p => <option key={p.id} value={p.name} />)}
                            </datalist>
                        </div>

                        {/* Assigned Storage */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Assigned SSD/HDD Storage</label>
                            <input 
                                type="text"
                                list="storage-options"
                                value={assignedStorage}
                                onChange={(e) => setAssignedStorage(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                                placeholder="Select or type Storage spec..."
                            />
                            <datalist id="storage-options">
                                {storages.map(p => <option key={p.id} value={p.name} />)}
                            </datalist>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200 dark:border-slate-850 mt-6">
                        <button 
                            type="button"
                            onClick={onClose}
                            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-250 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium px-4 py-2 rounded-lg transition-colors text-sm"
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit"
                            className="bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-medium px-5 py-2 rounded-lg shadow-sm transition-all text-sm"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Saving...' : 'Save Employee'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
