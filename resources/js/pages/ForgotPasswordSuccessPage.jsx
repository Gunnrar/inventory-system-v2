import React from "react";

/**
 * ForgotPasswordSuccess
 * Confirmation panel shown after the reset-link request is submitted.
 * Centered so it matches the rest of the auth forms regardless of where
 * it's rendered.
 *
 * Props:
 * - email: string — the address the (mock) reset link was sent to
 * - onUseDifferentEmail: function — go back to the form
 */
export default function ForgotPasswordSuccess({ email }) {
    return (
        <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50">
                <svg
                    className="h-5 w-5 text-indigo-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.2"
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                </svg>
            </div>
            <div>
                <h2 className="text-2xl font-semibold text-slate-900">Check your email</h2>
                <p className="mt-1.5 text-sm text-slate-500">
                    If an account exists for <span className="font-medium text-slate-700">{email}</span>,
                    a password reset link is on its way.
                </p>
            </div>
            <a href="/login" className="text-sm font-medium text-slate-500 hover:text-slate-700">
                &larr; Back to sign in
            </a>
        </div>
    );
}