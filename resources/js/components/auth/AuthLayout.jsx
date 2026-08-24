import React from "react";

export default function AuthLayout({
    children,
    title = "Sign in",
    subtitle = "Enter your credentials to access the inventory system",
    isEntering = false,
}) {
    return (
        <div className={`relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 md:p-8 bg-white overflow-hidden text-slate-900 select-none ${isEntering ? 'pointer-events-none' : ''}`}>
            {/* ─── Animated Beating Radial Gradient Background ─── */}
            <div className={`absolute inset-0 pointer-events-none overflow-hidden ${isEntering ? 'animate-dissolve-backdrop' : ''}`} aria-hidden="true">
                {/* Concentric Expanding Radial Wave 1 */}
                <div
                    className="absolute top-1/2 left-1/2 w-[600px] h-[600px] rounded-full blur-[60px] animate-radial-wave-1"
                    style={{
                        background: "radial-gradient(circle, rgba(99, 102, 241, 0.45) 0%, rgba(168, 85, 247, 0.35) 45%, rgba(6, 182, 212, 0.2) 70%, transparent 90%)",
                    }}
                />

                {/* Concentric Expanding Radial Wave 2 (Phase shifted) */}
                <div
                    className="absolute top-1/2 left-1/2 w-[750px] h-[750px] rounded-full blur-[70px] animate-radial-wave-2"
                    style={{
                        background: "radial-gradient(circle, rgba(236, 72, 153, 0.4) 0%, rgba(99, 102, 241, 0.3) 45%, rgba(14, 165, 233, 0.15) 70%, transparent 90%)",
                    }}
                />

                {/* Center Core Heartbeat Radial Gradient (Beats continuously behind card) */}
                <div
                    className="absolute top-1/2 left-1/2 w-[680px] h-[680px] rounded-full blur-[75px] animate-radial-heartbeat"
                    style={{
                        background: "radial-gradient(circle, rgba(99, 102, 241, 0.5) 0%, rgba(168, 85, 247, 0.38) 35%, rgba(6, 182, 212, 0.28) 60%, rgba(244, 114, 182, 0.15) 75%, transparent 95%)",
                    }}
                />

                {/* Top-Left Floating Beating Radial Disc (Indigo / Violet) */}
                <div
                    className="absolute -top-16 -left-16 w-[520px] h-[520px] rounded-full blur-[80px] animate-float-beat-1"
                    style={{
                        background: "radial-gradient(circle, rgba(79, 70, 229, 0.45) 0%, rgba(147, 51, 234, 0.3) 45%, rgba(59, 130, 246, 0.15) 70%, transparent 90%)",
                    }}
                />

                {/* Bottom-Right Floating Beating Radial Disc (Cyan / Sky Blue) */}
                <div
                    className="absolute -bottom-20 -right-20 w-[560px] h-[560px] rounded-full blur-[85px] animate-float-beat-2"
                    style={{
                        background: "radial-gradient(circle, rgba(6, 182, 212, 0.45) 0%, rgba(59, 130, 246, 0.3) 45%, rgba(99, 102, 241, 0.15) 70%, transparent 90%)",
                    }}
                />

                {/* Top-Right Floating Beating Radial Disc (Rose / Fuchsia / Amber) */}
                <div
                    className="absolute top-6 right-6 w-[440px] h-[440px] rounded-full blur-[70px] animate-float-beat-3"
                    style={{
                        background: "radial-gradient(circle, rgba(244, 114, 182, 0.4) 0%, rgba(236, 72, 153, 0.25) 45%, rgba(168, 85, 247, 0.15) 70%, transparent 90%)",
                    }}
                />

                {/* Subtle Dot Grid for crisp depth */}
                <div
                    className="absolute inset-0 opacity-[0.04]"
                    style={{
                        backgroundImage:
                            "radial-gradient(rgba(15, 23, 42, 0.9) 1.2px, transparent 1.2px)",
                        backgroundSize: "24px 24px",
                    }}
                />
            </div>

            {/* ─── Centered Login Card ─── */}
            <div className={`relative z-10 w-full max-w-md ${isEntering ? 'animate-dissolve-card' : ''}`}>
                <div className="bg-white/80 backdrop-blur-2xl rounded-3xl p-7 sm:p-9 shadow-[0_25px_70px_-15px_rgba(79,70,229,0.2),0_4px_20px_rgba(0,0,0,0.04)] border border-white/80 ring-1 ring-slate-900/5">
                    <div className="mb-7 text-center">
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                            {title}
                        </h1>
                        {subtitle && (
                            <p className="mt-2 text-xs sm:text-sm text-slate-500 font-medium">
                                {subtitle}
                            </p>
                        )}
                    </div>

                    {children}
                </div>

                {/* System Subtext */}
                <p className="mt-6 text-center text-xs font-semibold text-slate-400">
                    IT Inventory System &bull; Secure Access
                </p>
            </div>
        </div>
    );
}