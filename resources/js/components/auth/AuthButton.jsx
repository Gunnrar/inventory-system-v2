import React from "react";

export default function AuthButton({
    children,
    loading = false,
    type = "submit",
    onClick,
    disabled = false,
}) {
    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled || loading}
            className="inline-flex w-full items-center justify-center space-x-2 rounded-xl
                bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm
                transition-all duration-200 hover:bg-indigo-700 hover:shadow-indigo-500/15
                active:bg-indigo-800 cursor-pointer
                disabled:cursor-not-allowed disabled:opacity-60
                focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:ring-offset-2"
        >
            {loading && (
                <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    aria-hidden="true"
                />
            )}
            <span>{loading ? "Signing in…" : children}</span>
        </button>
    );
}