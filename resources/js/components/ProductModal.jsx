import React, { useState, useEffect } from 'react';

export default function ProductModal({ isOpen, onClose, onSave, product }) {
    const [name, setName] = useState('');
    const [sku, setSku] = useState('');
    const [specs, setSpecs] = useState('');
    const [description, setDescription] = useState('');
    const [quantity, setQuantity] = useState('');
    const [lowStockThreshold, setLowStockThreshold] = useState('5');
    const [category, setCategory] = useState('CPU');
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (product) {
            setName(product.name || '');
            setSku(product.sku || '');
            setSpecs(product.specs || '');
            setDescription(product.description || '');
            setQuantity(product.quantity || '');
            setLowStockThreshold(product.low_stock_threshold || '5');
            setCategory(product.category || 'CPU');
        } else {
            setName('');
            setSku('');
            setSpecs('');
            setDescription('');
            setQuantity('');
            setLowStockThreshold('5');
            setCategory('CPU');
        }
        setErrors({});
    }, [product, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrors({});
        setIsSubmitting(true);

        const payload = {
            name,
            sku,
            specs,
            description,
            price: 0,
            quantity: parseInt(quantity) || 0,
            low_stock_threshold: parseInt(lowStockThreshold),
            category,
        };

        try {
            const url = product ? `/api/products/${product.id}` : '/api/products';
            const method = product ? 'PUT' : 'POST';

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
                    alert(data.message || 'An error occurred while saving.');
                }
            } else {
                onSave();
                onClose();
            }
        } catch (error) {
            console.error('Error saving part:', error);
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
                        {product ? 'Edit Computer Part' : 'Add Computer Part'}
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
                        <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Component Name</label>
                            <input 
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className={`w-full bg-slate-50 dark:bg-slate-950 border ${errors.name ? 'border-red-500' : 'border-slate-200 dark:border-slate-850'} rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm`}
                                placeholder="e.g. AMD Ryzen 7 7800X3D"
                                required
                            />
                            {errors.name && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{errors.name[0]}</p>}
                        </div>

                        {/* SKU */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">SKU / Serial No.</label>
                            <input 
                                type="text"
                                value={sku}
                                onChange={(e) => setSku(e.target.value)}
                                className={`w-full bg-slate-50 dark:bg-slate-950 border ${errors.sku ? 'border-red-500' : 'border-slate-200 dark:border-slate-850'} rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm`}
                                placeholder="e.g. CPU-AMD-7800X3D"
                                required
                            />
                            {errors.sku && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{errors.sku[0]}</p>}
                        </div>

                        {/* Category */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Category</label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                            >
                                <option value="CPU">CPU (Processor)</option>
                                <option value="GPU">GPU (Graphics Card)</option>
                                <option value="RAM">RAM (Memory)</option>
                                <option value="Storage">Storage (SSD/HDD)</option>
                                <option value="Motherboard">Motherboard</option>
                                <option value="PSU">Power Supply</option>
                                <option value="Case">Chassis / Case</option>
                                <option value="Peripherals">Peripherals / Accessories</option>
                            </select>
                        </div>

                        {/* Specs */}
                        <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Hardware Specifications</label>
                            <input 
                                type="text"
                                value={specs}
                                onChange={(e) => setSpecs(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                                placeholder="e.g. 8 Cores, 16 Threads, 4.2 GHz Base, 3D V-Cache"
                                required
                            />
                            {errors.specs && <p className="text-red-550 dark:text-red-400 text-xs mt-1">{errors.specs[0]}</p>}
                        </div>



                        {/* Low Stock Threshold */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Reorder Threshold</label>
                            <input 
                                type="number"
                                min="0"
                                value={lowStockThreshold}
                                onChange={(e) => setLowStockThreshold(e.target.value)}
                                className={`w-full bg-slate-50 dark:bg-slate-950 border ${errors.low_stock_threshold ? 'border-red-500' : 'border-slate-200 dark:border-slate-850'} rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm`}
                                required
                            />
                            {errors.low_stock_threshold && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{errors.low_stock_threshold[0]}</p>}
                        </div>

                        {/* Quantity */}
                        <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                {product ? 'Current Stock Quantity' : 'Initial Stock Quantity'}
                            </label>
                            <input 
                                type="number"
                                min="0"
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                className={`w-full bg-slate-50 dark:bg-slate-950 border ${errors.quantity ? 'border-red-500' : 'border-slate-200 dark:border-slate-850'} rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors text-sm`}
                                placeholder="0"
                                required
                            />
                            {errors.quantity && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{errors.quantity[0]}</p>}
                        </div>

                        {/* Description */}
                        <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Internal Description (Optional)</label>
                            <textarea 
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors h-16 resize-none text-sm"
                                placeholder="Enter component details..."
                            />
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
                            {isSubmitting ? 'Saving...' : 'Save Component'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
