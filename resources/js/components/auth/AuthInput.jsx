import React from "react";

export default function AuthInput({
    id,
    label,
    type = "text",
    value,
    onChange,
    error,
    autoComplete,
    placeholder,
    endAdornment,
    autoFocus = false,
    inputRef,
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <label
                htmlFor={id}
                className="text-xs font-medium tracking-wide text-slate-500 uppercase"
            >
                {label}
            </label>
            <div className="relative">
                <input
                    ref={inputRef}
                    id={id}
                    name={id}
                    type={type}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    autoFocus={autoFocus}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={`w-full rounded-xl border bg-white ${endAdornment ? "pl-3.5 pr-14" : "px-3.5"} py-2.5 text-sm text-slate-900
            placeholder:text-slate-400 outline-none transition-colors shadow-sm
            focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/40
            ${error ? "border-rose-400" : "border-slate-200"}`}
                />
                {endAdornment && (
                    <div className="absolute inset-y-0 right-2 flex items-center">
                        {endAdornment}
                    </div>
                )}
            </div>
            {error && (
                <p id={`${id}-error`} className="text-xs text-rose-500">
                    {error}
                </p>
            )}
        </div>
    );
}