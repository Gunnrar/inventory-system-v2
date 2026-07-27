import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
// popup dialog logic stuff
export default function Modal({
    isOpen,
    onClose,
    title,
    children,
    size = 'md',
}) {
    const modalRef = useRef(null);
    // Remember what was focused before modal opened so we can restore it on close
    const previousFocusRef = useRef(null);

    // Disable body scroll when modal is open + trap/restore focus
    useEffect(() => {
        if (isOpen) {
            // Save currently focused element so we can return to it later
            previousFocusRef.current = document.activeElement;
            document.body.style.overflow = 'hidden';
            // Shift focus into the modal so the browser never lands on sidebar buttons
            requestAnimationFrame(() => {
                modalRef.current?.focus();
            });
        } else {
            document.body.style.overflow = 'unset';
            // Return focus to wherever it was before the modal opened
            requestAnimationFrame(() => {
                previousFocusRef.current?.focus();
            });
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    // Handle Escape key close
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    if (!isOpen) return null;

    const sizes = {
        sm: 'max-w-md',
        md: 'max-w-lg',
        lg: 'max-w-2xl',
        xl: 'max-w-4xl',
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop with Blur */}
            <div 
                className="absolute inset-0 bg-slate-900/60 transition-opacity duration-300 animate-fadeIn"
                onClick={onClose}
            />

            {/* Modal Box — tabIndex={-1} lets it receive programmatic focus without a visible ring */}
            <div 
                ref={modalRef}
                tabIndex={-1}
                className={`relative w-full ${sizes[size]} bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] z-10 scale-100 transition-all duration-300 animate-slideUp outline-none`}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 tracking-wide">
                        {title}
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-150"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto flex-1">
                    {children}
                </div>
            </div>
        </div>
    );
}
