import React from 'react';

export default function Button({
    children,
    type = 'button',
    variant = 'primary',
    size = 'md',
    isLoading = false,
    className = '',
    disabled = false,
    icon: Icon,
    iconPosition = 'left',
    ...props
}) {
    const baseStyle = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-98 disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100';

    const variants = {
        primary: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-200 focus:ring-indigo-500',
        secondary: 'bg-slate-800 hover:bg-slate-700 text-white shadow-sm focus:ring-slate-500',
        danger: 'bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-200 focus:ring-rose-500',
        outline: 'border border-slate-200 hover:bg-slate-50 text-slate-700 focus:ring-slate-500',
        ghost: 'hover:bg-slate-50 text-slate-600 focus:ring-slate-500',
    };

    const sizes = {
        sm: 'px-3 py-1.5 text-xs',
        md: 'px-4 py-2 text-sm',
        lg: 'px-5 py-2.5 text-base',
    };

    return (
        <button
            type={type}
            disabled={disabled || isLoading}
            className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${className}`}
            {...props}
        >
            {isLoading && (
                <svg className="animate-spin -ml-1 mr-2.5 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            )}

            {!isLoading && Icon && iconPosition === 'left' && (
                <Icon className="-ml-0.5 mr-2 h-4 w-4" />
            )}

            <span>{children}</span>

            {!isLoading && Icon && iconPosition === 'right' && (
                <Icon className="ml-2 -mr-0.5 h-4 w-4" />
            )}
        </button>
    );
}

export { Button };

