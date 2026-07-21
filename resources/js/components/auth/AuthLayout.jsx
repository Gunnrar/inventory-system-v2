import React from "react";
import gaLogo from "@/images/ga-logo.jpg";

export default function AuthLayout({
    children,
    eyebrow = "Console",
    headline = "Back to the console.",
    subtext = "Sign in to pick up right where the last deploy left o.",
}) {
    return (
        <div className="flex min-h-screen w-full bg-white text-slate-900">
            {/* Brand / context panel */}
            <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-indigo-800 p-10 lg:flex">
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.08]"
                    style={{
                        backgroundImage:
                            "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
                        backgroundSize: "36px 36px",
                    }}
                    aria-hidden="true"
                />

                <div className="relative z-10 flex items-center gap-3">
                    <img src={gaLogo} alt="Golden Arrow Digital Solutions" className="w-10 h-10 rounded-xl object-cover shadow-lg" />
                    <span className="text-sm font-semibold text-indigo-100">{eyebrow}</span>
                </div>

                <div className="relative z-10 max-w-md">
                    <h1 className="text-4xl font-semibold leading-tight tracking-tight text-white">
                        {headline}
                    </h1>
                    <p className="mt-4 text-sm leading-relaxed text-indigo-100">
                        {subtext}
                    </p>
                </div>

                <p className="relative z-10 text-xs text-indigo-200">
                    &copy; {new Date().getFullYear()} — All systems operational.
                </p>
            </div>

            {/* Form panel */}
            <div className="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
                <div className="w-full max-w-sm">{children}</div>
            </div>
        </div>
    );
}