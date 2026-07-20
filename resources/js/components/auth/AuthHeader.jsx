import React from "react";

/**
 * AuthHeader
 * Title + short helper line with a link, shown above every auth form
 * (e.g. "Sign in" / "Already have an account? Sign in").
 *
 * Props:
 * - title: string
 * - subtitle: string — plain helper text, used when there's no link (e.g. forgot password)
 * - promptText: string — text before the link (used instead of subtitle)
 * - linkText: string
 * - linkHref: string
 */
export default function AuthHeader({ title, subtitle, promptText, linkText, linkHref }) {
    return (
        <div className="mb-8">
            <h2 className="text-2xl font-semibold text-slate-900">{title}</h2>
            {promptText && (
                <p className="mt-1.5 text-sm text-slate-500">
                    {promptText}{" "}
                    <a href={linkHref} className="font-medium text-indigo-600 hover:text-indigo-700">
                        {linkText}
                    </a>
                </p>
            )}
            {!promptText && subtitle && (
                <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
            )}
        </div>
    );
}