import React, { useState, useEffect } from 'react';

export default function Dashboard({ refreshTrigger }) {
    const [products, setProducts] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [movements, setMovements] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [prodRes, empRes, moveRes] = await Promise.all([
                fetch('/api/products'),
                fetch('/api/employees'),
                fetch('/api/movements')
            ]);
            const prodData = await prodRes.json();
            const empData = await empRes.json();
            const moveData = await moveRes.json();
            
            setProducts(prodData);
            setEmployees(empData);
            setMovements(moveData);
        } catch (error) {
            console.error('Error fetching dashboard statistics:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [refreshTrigger]);

    // Statistics
    const totalParts = products.length;
    const totalStock = products.reduce((acc, p) => acc + p.quantity, 0);

    // Compute Category Data
    const categoriesData = products.reduce((acc, p) => {
        if (!acc[p.category]) {
            acc[p.category] = { count: 0 };
        }
        acc[p.category].count += p.quantity;
        return acc;
    }, {});

    const chartData = Object.entries(categoriesData).map(([name, data]) => ({
        category: name,
        ...data
    }));

    // Filter for low/out of stock products
    const lowStockProducts = products.filter(p => p.status === 'low_stock' || p.status === 'out_of_stock')
        .sort((a, b) => {
            if (a.quantity === 0 && b.quantity > 0) return -1;
            if (b.quantity === 0 && a.quantity > 0) return 1;
            const ratioA = a.quantity / (a.low_stock_threshold || 1);
            const ratioB = b.quantity / (b.low_stock_threshold || 1);
            return ratioA - ratioB;
        });

    const lowStockAlertsCount = lowStockProducts.length;

    if (isLoading && products.length === 0) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-in fade-in duration-300">
                {/* Total Hardware Parts */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex items-center space-x-4 transition-colors duration-300">
                    <div className="p-3 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-655 dark:text-indigo-400 rounded-xl border border-indigo-100 dark:border-indigo-500/20">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                        </svg>
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Catalog Components</div>
                        <div className="text-2xl font-bold text-slate-850 dark:text-slate-100 mt-0.5">{totalParts}</div>
                    </div>
                </div>

                {/* Critical Alerts Count */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex items-center space-x-4 transition-colors duration-300">
                    <div className={`p-3 rounded-xl border transition-colors ${
                        lowStockAlertsCount > 0 
                            ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-650 dark:text-rose-400 border-rose-100 dark:border-rose-500/20' 
                            : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-650 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20'
                    }`}>
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Reorder Alerts</div>
                        <div className="text-2xl font-bold text-slate-855 dark:text-slate-100 mt-0.5">{lowStockAlertsCount}</div>
                    </div>
                </div>

                {/* Total Employees */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex items-center space-x-4 transition-colors duration-300">
                    <div className="p-3 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-655 dark:text-cyan-400 rounded-xl border border-cyan-100 dark:border-cyan-500/20">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Staff Registered</div>
                        <div className="text-2xl font-bold text-slate-850 dark:text-slate-100 mt-0.5">{employees.length}</div>
                    </div>
                </div>
            </div>

            {/* Visual panels */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Inventory Status & Insights */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between transition-colors duration-300">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Inventory Status & Insights</h3>
                        <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">Real-time alerts for components running low and overall inventory distribution.</p>
                    </div>

                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 flex-grow">
                        {/* Critical Stock Alerts */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Critical Stock Alerts</h4>
                                {lowStockProducts.length > 0 && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-full border border-rose-500/20 animate-pulse">
                                        {lowStockProducts.length} Needs Restock
                                    </span>
                                )}
                            </div>

                            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                                {lowStockProducts.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-12 text-slate-450 dark:text-slate-555 border border-dashed border-slate-200 dark:border-slate-855 rounded-xl h-full">
                                        <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full mb-3 border border-emerald-100 dark:border-emerald-500/20">
                                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                            </svg>
                                        </div>
                                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">All Stock Levels Normal</p>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-450 text-center px-4 mt-1">No hardware components are currently below reorder thresholds.</p>
                                    </div>
                                ) : (
                                    lowStockProducts.slice(0, 4).map((p) => {
                                        const isOutOfStock = p.quantity === 0;
                                        const ratio = isOutOfStock ? 0 : Math.min((p.quantity / p.low_stock_threshold) * 100, 100);
                                        return (
                                            <div key={p.id} className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-150 dark:border-slate-850 rounded-xl transition-all duration-300 hover:shadow-sm">
                                                <div className="flex items-center justify-between text-xs mb-1">
                                                    <span className="font-semibold text-slate-805 dark:text-slate-200 truncate max-w-[150px]" title={p.name}>
                                                        {p.name}
                                                    </span>
                                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                                        isOutOfStock ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                    }`}>
                                                        {isOutOfStock ? 'Out of Stock' : 'Low Stock'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-mono mb-1.5">
                                                    <span>SKU: {p.sku}</span>
                                                    <span>{p.quantity} / {p.low_stock_threshold} units</span>
                                                </div>
                                                {/* Progress bar */}
                                                <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                                    <div 
                                                        className={`h-full rounded-full transition-all duration-500 ${isOutOfStock ? 'w-0' : 'bg-gradient-to-r from-amber-550 to-amber-650'}`} 
                                                        style={{ width: `${ratio}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        {/* Stock Category Breakdown */}
                        <div className="space-y-4">
                            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Stock Volume Breakdown</h4>
                            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                                {chartData.length === 0 ? (
                                    <p className="text-xs text-slate-500 py-12 text-center">No categories to display.</p>
                                ) : (
                                    chartData.map((d) => {
                                        const sumStock = totalStock || 1;
                                        const percentage = (d.count / sumStock) * 100;
                                        return (
                                            <div key={d.category} className="space-y-1">
                                                <div className="flex items-center justify-between text-xs">
                                                    <div className="flex items-center space-x-1.5">
                                                        <span className="w-2 h-2 rounded-full bg-indigo-500" />
                                                        <span className="font-semibold text-slate-700 dark:text-slate-300">{d.category}</span>
                                                    </div>
                                                    <div className="text-right font-mono">
                                                        <span className="font-bold text-slate-850 dark:text-slate-100">{d.count} units</span>
                                                        <span className="text-[9px] text-slate-550 dark:text-slate-455 ml-1.5">({Math.round(percentage)}%)</span>
                                                    </div>
                                                </div>
                                                {/* Stock volume percentage bar */}
                                                <div className="w-full bg-slate-100 dark:bg-slate-850 h-1.5 rounded-full overflow-hidden">
                                                    <div 
                                                        className="h-full bg-gradient-to-r from-indigo-550 to-cyan-550 dark:from-indigo-400 dark:to-cyan-400 rounded-full transition-all duration-500" 
                                                        style={{ width: `${percentage}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Side Activity Logs */}
                <div className="flex flex-col space-y-6">
                    {/* Recent Stock Movements Feed */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between transition-colors duration-300 h-full">
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Stock Movements</h3>
                            <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">Audit log of recent additions and reductions.</p>
                        </div>

                        <div className="mt-4 flex-grow overflow-y-auto space-y-3 max-h-96 pr-1">
                            {movements.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-16 text-slate-450 dark:text-slate-555 h-full border border-dashed border-slate-200 dark:border-slate-850 rounded-xl">
                                    <svg className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
                                    </svg>
                                    <p className="text-xs font-semibold text-slate-500">No movements recorded</p>
                                </div>
                            ) : (
                                movements.slice(0, 5).map((move) => {
                                    const isIn = move.type === 'in';
                                    return (
                                        <div key={move.id} className="p-2.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-150 dark:border-slate-850 rounded-xl transition-colors duration-300 text-xs">
                                            <div className="flex items-center justify-between">
                                                <span className="font-semibold text-slate-855 dark:text-slate-200 truncate max-w-[140px]">{move.product?.name || 'Unknown Component'}</span>
                                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center space-x-0.5 ${
                                                    isIn ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-450 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-600 dark:text-rose-455 border border-rose-500/20'
                                                }`}>
                                                    <span>{isIn ? '+' : '-'}</span>
                                                    <span>{move.quantity}</span>
                                                </span>
                                            </div>
                                            <div className="text-[10px] text-slate-650 dark:text-slate-400 mt-1 truncate">
                                                Note: {move.note || (isIn ? 'Stock addition' : 'Stock reduction')}
                                            </div>
                                            <div className="text-[9px] text-slate-450 dark:text-slate-550 mt-0.5 font-mono">
                                                {new Date(move.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(move.created_at).toLocaleDateString()}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
