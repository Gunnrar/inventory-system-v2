import React, { useState } from "react";
import AuthInput from "./AuthInput";

/**
 * PasswordInput
 * AuthInput preconfigured for passwords, with a built-in show/hide toggle
 * so every form doesn't need to manage that state itself.
 *
 * Props: same as AuthInput minus `type` and `endAdornment`.
 */
export default function PasswordInput({
    id,
    label = "Password",
    value,
    onChange,
    error,
    autoComplete = "current-password",
    placeholder = "••••••••",
}) {
    const [visible, setVisible] = useState(false);

    return (
        <AuthInput
            id={id}
            label={label}
            type={visible ? "text" : "password"}
            value={value}
            onChange={onChange}
            error={error}
            autoComplete={autoComplete}
            placeholder={placeholder}
            endAdornment={
                <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    className="text-xs font-medium text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                >
                    {visible ? "Hide" : "Show"}
                </button>
            }
        />
    );
}