import React, { useState, useEffect, useRef } from "react";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthInput from "@/components/auth/AuthInput";
import AuthButton from "@/components/auth/AuthButton";

/**
 * LoginPage
 * Props:
 * - onSubmit: async function({ username, password })
 */
export default function LoginPage({ onSubmit, isDissolving = false }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [errors, setErrors] = useState({});
    const usernameInputRef = useRef(null);

    useEffect(() => {
        // Auto-focus username on mount
        const timer = setTimeout(() => {
            usernameInputRef.current?.focus();
        }, 50);
        return () => clearTimeout(timer);
    }, []);

    function validate() {
        const next = {};
        if (!username.trim()) next.username = "Enter your username.";
        if (!password) next.password = "Enter your password.";
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!validate() || loading || isSuccess || isDissolving) return;

        setLoading(true);
        try {
            await onSubmit({ username, password });
            setIsSuccess(true);
        } catch (err) {
            setIsSuccess(false);
            setLoading(false);
        }
    }

    return (
        <AuthLayout
            title="Sign in"
            subtitle="IT Inventory System Access"
            isEntering={isSuccess || isDissolving}
        >
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                <AuthInput
                    id="username"
                    label="Username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    error={errors.username}
                    autoComplete="username"
                    placeholder="Enter your username"
                    autoFocus={true}
                    inputRef={usernameInputRef}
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
                            className="text-xs font-medium text-slate-400 hover:text-slate-600 cursor-pointer"
                            tabIndex={-1}
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>
                    }
                />

                <div className="pt-1">
                    <AuthButton type="submit" loading={loading && !isSuccess && !isDissolving} success={isSuccess || isDissolving}>
                        Sign in
                    </AuthButton>
                </div>
            </form>
        </AuthLayout>
    );
}