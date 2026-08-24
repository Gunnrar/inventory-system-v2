import React from "react";

export default function AuthButton({
    children,
    loading = false,
    success = false,
    type = "submit",
    onClick,
    disabled = false,
}) {
    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled || loading || success}
            className={`inline-flex w-full items-center justify-center space-x-2 rounded-xl
                px-4 py-2.5 text-sm font-semibold text-white shadow-sm
                transition-all duration-300 cursor-pointer
                disabled:cursor-not-allowed
                focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    success
                        ? "bg-emerald-600 shadow-emerald-500/25 ring-2 ring-emerald-500/50 scale-[1.01]"
                        : "bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-500/15 active:bg-indigo-800 disabled:opacity-60 focus:ring-indigo-500/40"
                }`}
        >
            {loading && (
                <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    aria-hidden="true"
                />
            )}
            {success && (
                <svg className="w-4 h-4 text-white shrink-0 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
            )}
            <span>{success ? "Authenticated • Entering..." : loading ? "Signing in…" : children}</span>
        </button>
    );
}