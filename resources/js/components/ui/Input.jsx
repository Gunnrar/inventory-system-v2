import React from 'react';

export default function Input({
    label,
    error,
    helperText,
    type = 'text',
    className = '',
    id,
    ...props
}) {
    const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;

    return (
        <div className={`flex flex-col gap-1.5 w-full ${className}`}>
            {label && (
                <label
                    htmlFor={inputId}
                    className="text-xs font-semibold text-slate-700 tracking-wide"
                >
                    {label}
                </label>
            )}
            
            <div className="relative">
                <input
                    id={inputId}
                    type={type}
                    className={`w-full px-3.5 py-2 text-sm text-slate-800 bg-white border rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:bg-slate-50 disabled:text-slate-500
                        ${error
                            ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200'
                            : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100 hover:border-slate-300'
                        }
                    `}
                    {...props}
                />
            </div>

            {error && (
                <p className="text-xs text-rose-600 font-medium animate-fadeIn">
                    {error}
                </p>
            )}

            {!error && helperText && (
                <p className="text-xs text-slate-400">
                    {helperText}
                </p>
            )}
        </div>
    );
}
