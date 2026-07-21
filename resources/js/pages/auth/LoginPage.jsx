import React, { useState } from "react";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthInput from "@/components/auth/AuthInput";
import AuthButton from "@/components/auth/AuthButton";
import { login } from "@/lib/auth";

/**
 * LoginPage
 * UI-only login screen. No backend wiring yet — `onSubmit` is a prop so this
 * can later be connected to the Laravel API (e.g. POST /api/login) without
 * touching this component's markup.
 *
 * Props:
 * - onSubmit: async function({ username, password, remember }) — wire this up
 *   once the Laravel auth endpoint is ready. Defaults to a no-op console log.
 */
export default function LoginPage() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    function validate() {
        const next = {};
        if (!username.trim()) next.username = "Enter your username."
        if (!password) next.password = "Enter your password.";
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!validate()) return;

        setLoading(true);
        try {
            const user = await login({ username, password });
            console.log("Logged in as", user);
        } catch (err) {
            if (err.response?.status === 422 || err.response?.status === 401) {
                setErrors({
                    username: err.response.data.message || "Invalid username or password.",
                });
            } else {
                console.error(err);
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout
            eyebrow="Console"
            headline="IT Inventory System."
            subtext="Sign in to start."
        >
            <div className="mb-8">
                <h2 className="text-2xl font-semibold text-slate-900">Sign in</h2>
                <p className="mt-1.5 text-sm text-slate-500">
                    Don&apos;t have an account?{" "}
                    <a href="/register" className="font-medium text-indigo-600 hover:text-indigo-700">
                        Create one
                    </a>
                </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                <AuthInput
                    id="username"
                    label="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    error={errors.username}
                    autoComplete="username"
                    placeholder="you@company.com"
                />

                <AuthInput
                    id="password"
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    endAdornment={
                        <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            className="text-xs font-medium text-slate-400 hover:text-slate-600"
                            tabIndex={-1}
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>
                    }
                />

                <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2 text-slate-500">
                        <input
                            type="checkbox"
                            checked={remember}
                            onChange={(e) => setRemember(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/40"
                        />
                        Remember me
                    </label>

                    <a href="/forgotpassword" className="font-medium text-indigo-600 hover:text-indigo-700">

                        Forgot password?
                    </a>
                </div>

                <AuthButton type="submit" loading={loading}>
                    Sign in
                </AuthButton>
            </form >
        </AuthLayout >
    );
}