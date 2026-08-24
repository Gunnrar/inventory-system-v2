import React from 'react';
import { Clock } from 'lucide-react';
import {
    formatDate,
    formatLastScanTime,
    hasActiveScanEntries,
    isDiscoveredInScan,
    isIpInScanScope,
    resolveComputerStatus,
} from './computerSpecsUtils';

// Single computer/spec row in the specs table, including the online + scan
// status dots and the stale (not-in-current-scan) indicator.
export default function ComputerSpecRow({ spec, arpEntries, scanScope, onViewSpec }) {
    const dept = spec.employee_department || spec.department || 'Unassigned';
    let deptColor = 'bg-teal-50 text-teal-700 border-teal-200';
    if (['HR', 'HUMAN RESOURCES'].includes(dept.toUpperCase())) deptColor = 'bg-purple-50 text-purple-700 border-purple-200';
    else if (dept.toLowerCase() === 'marketing') deptColor = 'bg-pink-50 text-pink-700 border-pink-200';

    const resolved = resolveComputerStatus(spec, arpEntries, scanScope);
    // A device is "stale" (not included in the latest scan) when a scan session
    // exists but its IP/MAC was not found among the discovered hosts. Devices whose
    // IP falls within the latest scan range are NOT flagged stale (they are simply
    // offline), so freshness is only shown for out-of-scope devices.
    const inScope = isIpInScanScope(spec.ip_address, scanScope);
    const stale = hasActiveScanEntries(arpEntries, scanScope) && !inScope && !isDiscoveredInScan(spec, arpEntries);

    return (
        <tr key={spec.id} onClick={() => onViewSpec(spec)}
            className="group hover:bg-slate-50/80 cursor-pointer transition-colors">
            <td className="py-4 px-6">
                <div className="flex items-center space-x-2.5">
                    {(() => {
                        if (resolved.online === 'pending') {
                            return (
                                <span title="Scanning / Spec Pending..." className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-100 shadow-sm shadow-amber-200 group-hover:scale-125 transition-transform">
                                    <svg className="w-3 h-3 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </span>
                            );
                        }

                        if (resolved.online === 'online') {
                            return (
                                <span title="Online" className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 shadow-sm shadow-emerald-200 group-hover:scale-125 transition-transform">
                                    <svg className="w-3 h-3 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </span>
                            );
                        }

                        if (resolved.online === 'offline') {
                            return (
                                <span title="Not detected by scan (Offline)" className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-200 shadow-sm shadow-slate-300 group-hover:scale-125 transition-transform">
                                    <svg className="w-3 h-3 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </span>
                            );
                        }

                        return (
                            <span title="Unknown / Preserved State" className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 shadow-sm shadow-slate-200 group-hover:scale-125 transition-transform">
                                <svg className="w-3 h-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </span>
                        );
                    })()}
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onViewSpec(spec); }}
                        className="font-mono text-sm font-bold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors text-left focus:outline-none cursor-pointer"
                        title="Click to view computer specifications"
                    >
                        {spec.ip_address || 'N/A'}
                    </button>
                    {stale && (
                        <span
                            title={`Not scanned in latest scan\nLast scanned: ${formatLastScanTime(spec.updated_at)}`}
                            aria-label="Not scanned in latest scan"
                            className="inline-flex items-center justify-center p-1 -m-1 text-slate-400 group-hover:text-slate-500 transition-colors flex-shrink-0"
                        >
                            <Clock className="w-3.5 h-3.5" />
                        </span>
                    )}
                </div>
            </td>
            <td className="py-4 px-6">
                <span className="font-mono text-xs font-semibold text-slate-600">{spec.mac_address || 'N/A'}</span>
            </td>
            <td className="py-4 px-6">
                <div className="text-sm font-bold text-slate-700 group-hover:text-slate-900">{spec.computer_name}</div>
            </td>
            <td className="py-4 px-6">
                <div className="flex items-center space-x-2.5">
                    <div className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[10px] font-bold text-indigo-600 uppercase">
                        {(spec.employee_name || spec.username || 'U').substring(0, 2)}
                    </div>
                    <div>
                        <div className="text-sm font-semibold text-slate-700">{spec.employee_name || spec.username || 'Unknown'}</div>
                        <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded border mt-0.5 ${deptColor}`}>{dept}</span>
                    </div>
                </div>
            </td>
            <td className="py-4 px-6 text-center">
                {resolved.spec === 'pending' ? (
                    <span title="Pending scan..." className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 shadow-sm shadow-slate-200">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shadow-sm shadow-slate-400/60 animate-pulse" />
                    </span>
                ) : resolved.spec === 'scanned' ? (
                    <span title="Scanned" className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 shadow-sm shadow-emerald-200">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/60" />
                    </span>
                ) : resolved.spec === 'failed' ? (
                    <span title="Scan failed" className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-50 shadow-sm shadow-red-100">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-400 shadow-sm shadow-red-400/60" />
                    </span>
                ) : (
                    <span title="Not scanned" className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 shadow-sm shadow-slate-200">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300 shadow-sm shadow-slate-300/60" />
                    </span>
                )}
            </td>
            <td className="py-4 px-6 text-right">
                <div className="text-xs font-semibold text-slate-600 font-mono">
                    {formatDate(spec.updated_at)}
                </div>
            </td>
        </tr>
    );
}
