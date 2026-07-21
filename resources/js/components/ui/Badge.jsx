import React from 'react';

export default function Badge({
    children,
    variant = 'slate',
    className = '',
    ...props
}) {
    const variants = {
        slate: 'bg-slate-100 text-slate-700 border-slate-200',
        indigo: 'bg-indigo-50 text-indigo-700 border-indigo-150',
        emerald: 'bg-emerald-50 text-emerald-700 border-emerald-150',
        rose: 'bg-rose-50 text-rose-700 border-rose-150',
        amber: 'bg-amber-50 text-amber-700 border-amber-150',
        sky: 'bg-sky-50 text-sky-700 border-sky-150',
    };

    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${variants[variant]} ${className}`}
            {...props}
        >
            {children}
        </span>
    );
}
