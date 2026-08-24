import React from 'react';

// variant: 'sidebar' | 'drawer' | 'topbar'
export default function NavList({ items, activeView, onSelect, variant = 'sidebar' }) {
    if (variant === 'topbar') {
        return (
            <nav className="px-3 pb-2.5 flex items-center space-x-1.5 overflow-x-auto no-scrollbar scroll-smooth border-t border-slate-100/80 pt-2">
                {items.map(({ key, label, icon }) => {
                    const isActive = activeView === key;
                    return (
                        <button
                            key={key}
                            onClick={() => onSelect(key)}
                            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${isActive
                                ? 'bg-indigo-600 text-white shadow-sm border border-indigo-600'
                                : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200 hover:text-slate-900 border border-slate-200/60'
                                }`}
                        >
                            <span className={isActive ? 'text-white' : 'text-slate-500'}>{icon}</span>
                            <span>{label}</span>
                        </button>
                    );
                })}
            </nav>
        );
    }

    return (
        <nav className="p-4 space-y-1.5 flex-grow overflow-y-auto">
            {items.map(({ key, label, icon }) => (
                <button
                    key={key}
                    tabIndex={variant === 'sidebar' ? -1 : undefined}
                    onClick={() => onSelect(key)}
                    className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer focus:outline-none ${activeView === key
                        ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100/50'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                >
                    {icon}
                    <span>{label}</span>
                </button>
            ))}
        </nav>
    );
}