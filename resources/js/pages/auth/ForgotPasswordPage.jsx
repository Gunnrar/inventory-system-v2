import React, { useState } from "react";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthHeader from "@/components/auth/AuthHeader";
import AuthInput from "@/components/auth/AuthInput";
import AuthButton from "@/components/auth/AuthButton";
import ForgotPasswordSuccess from "@/pages/ForgotPasswordSuccessPage";
import { validateEmail } from "@/utils/validators";

/**
 * ForgotPasswordPage
 * UI-only "reset password" request screen, reusing the same auth
 * components/theme as LoginPage and RegisterPage. `onSubmit` is a prop so
 * this can be wired to the Laravel endpoint (e.g. POST /api/forgot-password)
 * later. Shows a lightweight "check your email" confirmation state after
 * submit — purely local UI state, no email is actually sent yet.
 *
 * Props:
 * - onSubmit: async function({ email })
 */
export default function ForgotPasswordPage({ onSubmit }) {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [sent, setSent] = useState(false);

    function validate() {
        const emailError = validateEmail(email);
        setErrors(emailError ? { email: emailError } : {});
        return !emailError;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!validate()) return;

        setLoading(true);
        try {
            if (onSubmit) {
                await onSubmit({ email });
            } else {
                console.log("Forgot password submitted:", { email });
            }
            setSent(true);
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout
            eyebrow="Console"
            headline="Locked out happens."
            subtext="We'll send a reset link to get you back into your account."
        >
            {sent ? (
                <ForgotPasswordSuccess email={email} onUseDifferentEmail={() => setSent(false)} />
            ) : (
                <>
                    <AuthHeader
                        title="Reset your password"
                        subtitle="Enter the email associated with your account and we'll send a link to reset your password."
                    />

                    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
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

                        <AuthButton type="submit" loading={loading}>
                            Send reset link
                        </AuthButton>

                        <a
                            href="/login"
                            className="text-center text-sm font-medium text-slate-500 hover:text-slate-700"
                        >
                            &larr; Back to sign in
                        </a>
                    </form>
                </>
            )}
        </AuthLayout>
    );
}