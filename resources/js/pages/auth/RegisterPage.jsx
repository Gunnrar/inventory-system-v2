import React, { useState } from "react";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthHeader from "@/components/auth/AuthHeader";
import AuthInput from "@/components/auth/AuthInput";
import PasswordInput from "@/components/auth/PasswordInput";
import AuthButton from "@/components/auth/AuthButton";
import {
    validateEmail,
    validateNewPassword,
    validateConfirmation,
    validateRequired,
} from "@/utils/validators";

/**
 * RegisterPage
 * UI-only registration screen, reusing the same auth components/theme as
 * LoginPage. `onSubmit` is a prop so this can be wired to the Laravel
 * register endpoint (e.g. POST /api/register) later.
 *
 * Props:
 * - onSubmit: async function({ name, email, password, passwordConfirmation })
 */
export default function RegisterPage({ onSubmit }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [passwordConfirmation, setPasswordConfirmation] = useState("");
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    function validate() {
        const next = {
            name: validateRequired(name, "Enter your full name."),
            email: validateEmail(email),
            password: validateNewPassword(password),
            passwordConfirmation: validateConfirmation(password, passwordConfirmation),
        };
        Object.keys(next).forEach((k) => next[k] === undefined && delete next[k]);
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!validate()) return;

        setLoading(true);
        try {
            if (onSubmit) {
                await onSubmit({ name, email, password, passwordConfirmation });
            } else {
                console.log("Register submitted:", { name, email, password, passwordConfirmation });
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout
            eyebrow="Console"
            headline="Set up your workspace."
            subtext="Create an account to start shipping with the team."
        >
            <AuthHeader
                title="Create an account"
                promptText="Already have an account?"
                linkText="Sign in"
                linkHref="/login"
            />

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                <AuthInput
                    id="name"
                    label="Full name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    error={errors.name}
                    autoComplete="name"
                    placeholder="Jane Cruz"
                />

                <AuthInput
                    id="email"
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={errors.email}
                    autoComplete="email"
                    placeholder="you@company.com"
                />

                <PasswordInput
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                />

                <PasswordInput
                    id="passwordConfirmation"
                    label="Confirm password"
                    value={passwordConfirmation}
                    onChange={(e) => setPasswordConfirmation(e.target.value)}
                    error={errors.passwordConfirmation}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                />

                <AuthButton type="submit" loading={loading}>
                    Create account
                </AuthButton>
            </form>
        </AuthLayout>
    );
}