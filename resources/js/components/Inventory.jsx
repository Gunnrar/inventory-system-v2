import React, { useState, useEffect } from 'react';
import ProductModal from './ProductModal';

export default function Inventory({ refreshTrigger, onUpdate }) {
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');
    const [isAddEditOpen, setIsAddEditOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);



    const fetchProducts = async () => {
        setIsLoading(true);
        try {
            const response = await fetch('/api/products');
            const data = await response.json();
            setProducts(data);
        } catch (error) {
            console.error('Error fetching products:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, [refreshTrigger]);

    const handleDelete = async (id, name) => {
        if (!confirm(`Are you sure you want to delete ${name}? This will permanently remove it from the catalog.`)) {
            return;
        }

        try {
            const response = await fetch(`/api/products/${id}`, {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
                }
            });
            if (response.ok) {
                fetchProducts();
                onUpdate();
            } else {
                alert('Failed to delete product.');
            }
        } catch (error) {
            console.error('Error deleting product:', error);
        }
    };



    // Calculate unique categories dynamically
    const categories = ['All', ...new Set(products.map(p => p.category))];

    // Filter products
    const filteredProducts = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase()) || 
                              product.sku.toLowerCase().includes(search.toLowerCase()) ||
                              (product.specs && product.specs.toLowerCase().includes(search.toLowerCase()));
        const matchesCategory = categoryFilter === 'All' || product.category === categoryFilter;
        
        let matchesStatus = true;
        if (statusFilter === 'in_stock') matchesStatus = product.status === 'in_stock';
        else if (statusFilter === 'low_stock') matchesStatus = product.status === 'low_stock';
        else if (statusFilter === 'out_of_stock') matchesStatus = product.status === 'out_of_stock';

        return matchesSearch && matchesCategory && matchesStatus;
    });

    if (isLoading && products.length === 0) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm text-slate-800 dark:text-slate-100 transition-colors duration-300">
            {/* Header section */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-slate-200 dark:border-slate-800 gap-4 mb-6">
                <div>
                    <h2 className="text-xl font-bold bg-gradient-to-r from-indigo-550 to-cyan-550 dark:from-indigo-400 dark:to-cyan-400 bg-clip-text text-transparent">
                        Computer Parts Catalog
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Manage hardware components, update stock and details, or delete items.</p>
                </div>
                <button
                    onClick={() => { setSelectedProduct(null); setIsAddEditOpen(true); }}
                    className="flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-medium rounded-lg text-sm shadow-sm transition-all self-start md:self-auto"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                    <span>New Component</span>
                </button>
            </div>

            {/* Filter bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                {/* Search */}
                <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Search Hardware</label>
                    <div className="relative">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-sm transition-colors"
                            placeholder="Search Name, SKU, Specs..."
                        />
                        <svg className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </div>
                </div>

                {/* Category Filter */}
                <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Filter Category</label>
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-sm transition-colors"
                    >
                        {categories.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                </div>

                {/* Status Filter */}
                <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Filter Stock Status</label>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-sm transition-colors"
                    >
                        <option value="All">All Statuses</option>
                        <option value="in_stock">In Stock (Normal)</option>
                        <option value="low_stock">Low Stock Warnings</option>
                        <option value="out_of_stock">Out of Stock</option>
                    </select>
                </div>
            </div>

            {/* Product Table */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-850 rounded-xl">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200 dark:border-slate-800">
                            <th className="py-3 px-4">Component Details</th>
                            <th className="py-3 px-4">Category</th>
                            <th className="py-3 px-4">Specifications</th>
                            <th className="py-3 px-4">Assigned Users</th>
                            <th className="py-3 px-4">Quantity</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150 dark:divide-slate-850">
                        {filteredProducts.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="py-12 text-center text-slate-500">
                                    <p className="text-base font-semibold">No hardware found</p>
                                    <p className="text-xs mt-1">Try adjusting your filters or create a new component.</p>
                                </td>
                            </tr>
                        ) : (
                            filteredProducts.map((product) => {
                                let statusBg = 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
                                let statusLabel = 'In Stock';
                                if (product.status === 'low_stock') {
                                    statusBg = 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
                                    statusLabel = 'Low Stock';
                                } else if (product.status === 'out_of_stock') {
                                    statusBg = 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20';
                                    statusLabel = 'Out of Stock';
                                }

                                return (
                                    <tr key={product.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                                        {/* Product Details */}
                                        <td className="py-4 px-4">
                                            <div className="font-semibold text-slate-800 dark:text-slate-200">{product.name}</div>
                                            <div className="text-[11px] font-mono text-slate-450 dark:text-slate-500 mt-0.5">{product.sku}</div>
                                        </td>
                                        
                                        {/* Category */}
                                        <td className="py-4 px-4 text-sm text-slate-600 dark:text-slate-350">
                                            {product.category}
                                        </td>

                                        {/* Specifications */}
                                        <td className="py-4 px-4 text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate" title={product.specs}>
                                            {product.specs || 'N/A'}
                                        </td>

                                        {/* Assigned Users */}
                                        <td className="py-4 px-4">
                                            {product.assigned_employees && product.assigned_employees.length > 0 ? (
                                                <div className="flex flex-wrap gap-1">
                                                    {product.assigned_employees.map(emp => (
                                                        <span 
                                                            key={emp.id} 
                                                            title={`${emp.name} (${emp.department})`}
                                                            className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 bg-indigo-500/10 text-indigo-650 dark:text-indigo-400 border border-indigo-500/20 rounded-md"
                                                        >
                                                            {emp.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                                            )}
                                        </td>

                                        {/* Quantity */}
                                        <td className="py-4 px-4">
                                            <div className="flex items-center space-x-2">
                                                <span className={`text-sm font-semibold ${product.quantity === 0 ? 'text-rose-550' : 'text-slate-800 dark:text-slate-200'}`}>
                                                    {product.quantity}
                                                </span>
                                                <span className="text-slate-450 dark:text-slate-500 text-xs">/ threshold: {product.low_stock_threshold}</span>
                                            </div>
                                        </td>

                                        {/* Status */}
                                        <td className="py-4 px-4">
                                            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border rounded-full ${statusBg}`}>
                                                {statusLabel}
                                            </span>
                                        </td>

                                        {/* Actions */}
                                        <td className="py-4 px-4 text-center">
                                            <div className="flex items-center justify-center space-x-1">


                                                {/* Edit Button */}
                                                <button
                                                    onClick={() => { setSelectedProduct(product); setIsAddEditOpen(true); }}
                                                    title="Edit Component Details"
                                                    className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-750 dark:hover:text-indigo-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
                                                >
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                    </svg>
                                                </button>

                                                {/* Delete Button */}
                                                <button
                                                    onClick={() => handleDelete(product.id, product.name)}
                                                    title="Delete Component"
                                                    className="p-1.5 text-rose-600 dark:text-rose-500 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
                                                >
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Add / Edit Modal */}
            <ProductModal
                isOpen={isAddEditOpen}
                onClose={() => { setIsAddEditOpen(false); setSelectedProduct(null); }}
                onSave={() => { fetchProducts(); onUpdate(); }}
                product={selectedProduct}
            />


        </div>
    );
}
