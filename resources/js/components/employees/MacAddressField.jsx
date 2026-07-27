import React, { useState } from "react";
import { useMacAddressOptions } from "@/hooks/useMacAddressOptions";

/**
 * MacAddressField
 * Lets the user either pick a MAC address from existing computer_specs
 * records, or type one in manually. Toggling modes doesn't lose the value
 * already entered/selected.
 *
 * Props:
 * - value: string
 * - onChange: (value: string) => void
 */
export default function MacAddressField({ value, onChange, takenMacAddresses = [] }) {
    const { specs, loading } = useMacAddressOptions();
    const [mode, setMode] = useState("select"); // 'select' | 'manual'
    const availableSpecs = specs.filter(
        (spec) => !takenMacAddresses.includes(spec.mac_address)
    );

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    MAC Address
                </label>
                <div className="flex gap-1 text-[11px] font-medium">
                    <button
                        type="button"
                        onClick={() => setMode("select")}
                        className={`px-2 py-0.5 rounded-full transition ${mode === "select" ? "bg-indigo-100 text-indigo-700" : "text-slate-400 hover:text-slate-600"
                            }`}
                    >
                        Select
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode("manual")}
                        className={`px-2 py-0.5 rounded-full transition ${mode === "manual" ? "bg-indigo-100 text-indigo-700" : "text-slate-400 hover:text-slate-600"
                            }`}
                    >
                        Manual
                    </button>
                </div>
            </div>

            {mode === "select" ? (
                <select
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                    <option value="">{loading ? "Loading..." : "Select a MAC address"}</option>
                    {availableSpecs.map((spec) => (
                        <option key={spec.id} value={spec.mac_address}>
                            {spec.mac_address}
                            {spec.hostname ? ` — ${spec.hostname}` : ""}
                        </option>
                    ))}
                </select>
            ) : (
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="00:1A:2B:3C:4D:5E"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 font-mono"
                />
            )}
        </div>
    );
}