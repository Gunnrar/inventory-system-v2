import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import { buildSpecDetailViewModel, formatLabel } from './computerSpecsUtils';

// Full hardware spec detail modal. Pure display — all raw_json/product-assignment
// parsing lives in buildSpecDetailViewModel (computerSpecsUtils.js).
export default function SpecDetailsModal({ spec, isOpen, onClose }) {
    const [showRawJson, setShowRawJson] = useState(false);

    // Reset the tab whenever a different spec is opened (mirrors the previous
    // handleViewSpec/handleCloseSpec reset behaviour).
    useEffect(() => {
        setShowRawJson(false);
    }, [spec?.id]);

    const view = spec ? buildSpecDetailViewModel(spec) : null;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={spec ? spec.computer_name : 'Spec Details'}
            size="xl"
        >
            {view && (
                <div className="space-y-6">
                    {/* Tabs */}
                    <div className="flex space-x-4 border-b border-slate-100 pb-2">
                        {[['Specifications', false], ['Raw JSON', true]].map(([label, isRaw]) => (
                            <button type="button" key={label} onClick={() => setShowRawJson(isRaw)}
                                className={`py-2 text-sm font-semibold border-b-2 transition-all cursor-pointer ${showRawJson === isRaw ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                                {label}
                            </button>
                        ))}
                    </div>


                    {!showRawJson ? (
                        <div className="space-y-6">
                            {/* Workstation Ownership & Identifiers (Static Synced Info) */}
                            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Workstation Ownership & Identifiers</h3>
                                    <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-lg">
                                        Synced with Computers & Employees
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                    <div>
                                        <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Computer Name</span>
                                        <div className="text-sm font-bold text-slate-800 bg-white p-2.5 rounded-xl border border-slate-200/80">
                                            {spec.computer_name || spec.name || <span className="text-slate-300 italic">—</span>}
                                        </div>
                                    </div>

                                    <div>
                                        <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Assigned Person / User</span>
                                        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center gap-2">
                                            <div className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] font-bold uppercase border border-indigo-100 shrink-0">
                                                {(spec.employee_name || spec.username || 'U').substring(0, 1)}
                                            </div>
                                            <span className="text-sm font-bold text-slate-800 truncate">
                                                {spec.employee_name || spec.username || <span className="text-slate-400 italic font-medium">Unassigned</span>}
                                            </span>
                                        </div>
                                    </div>

                                    <div>
                                        <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Department</span>
                                        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                                            {spec.employee_department || spec.department ? (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                                                    {spec.employee_department || spec.department}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-400 italic font-medium">Unassigned</span>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">IP Address</span>
                                        <div className="text-xs font-mono font-bold text-indigo-600 bg-white p-2.5 rounded-xl border border-slate-200/80">
                                            {spec.ip_address || 'N/A'}
                                        </div>
                                    </div>

                                    <div>
                                        <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">MAC Address</span>
                                        <div className="text-xs font-mono font-semibold text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200/80">
                                            {spec.mac_address || 'N/A'}
                                        </div>
                                    </div>

                                    <div>
                                        <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Scan Status</span>
                                        <div className="text-xs font-semibold text-emerald-600 bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center gap-1.5">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-xs shadow-emerald-500/50" />
                                            {spec.scan_status || 'Online / Synced'}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Full Hardware Specifications List */}
                            <div className="space-y-4">
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                                    <span>Hardware Specifications & Core Features</span>
                                </h3>

                                <div className="grid grid-cols-1 gap-4">
                                    {/* BIOS Card */}
                                    <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                        <div className="p-2.5 rounded-xl shrink-0 bg-blue-50 text-blue-600 border border-blue-100">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                                        </div>
                                        <div className="flex-1">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">BIOS Details</span>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-1">
                                                <div className="text-xs">
                                                    <span className="text-slate-400 font-semibold block text-[10px] uppercase">Manufacturer</span>
                                                    <span className="font-bold text-slate-800">{view.biosManufacturer}</span>
                                                </div>
                                                <div className="text-xs">
                                                    <span className="text-slate-400 font-semibold block text-[10px] uppercase">Serial Number</span>
                                                    <span className="font-mono font-bold text-slate-700">{view.biosSerial}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    {/* Motherboard Card */}
                                    <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                        <div className="p-2.5 rounded-xl shrink-0 bg-slate-100 text-slate-700 border border-slate-200">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                                        </div>
                                        <div className="flex-1">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Motherboard (BaseBoard)</span>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-1">
                                                <div className="text-xs">
                                                    <span className="text-slate-400 font-semibold block text-[10px] uppercase">Manufacturer</span>
                                                    <span className="font-bold text-slate-800">{view.mbManufacturer}</span>
                                                </div>
                                                <div className="text-xs">
                                                    <span className="text-slate-400 font-semibold block text-[10px] uppercase">Product / Model</span>
                                                    <span className="font-bold text-slate-800">{view.mbProduct}</span>
                                                </div>
                                                <div className="text-xs">
                                                    <span className="text-slate-400 font-semibold block text-[10px] uppercase">Serial Number</span>
                                                    <span className="font-mono font-bold text-slate-700">{view.mbSerial}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* CPU Card */}
                                    <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                        <div className="p-2.5 rounded-xl shrink-0 bg-indigo-50 text-indigo-600 border border-indigo-100">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>
                                        </div>
                                        <div className="flex-1">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Processor (CPU)</span>
                                            <h4 className="text-xs font-bold text-slate-800">{view.cpuName}</h4>
                                        </div>
                                    </div>


                                    {/* RAM Card */}
                                    <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                        <div className="p-2.5 rounded-xl shrink-0 bg-cyan-50 text-cyan-600 border border-cyan-100">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center justify-between font-sans mb-1">
                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Memory (RAM)</span>
                                                <span className="text-[10px] font-bold bg-cyan-50 text-cyan-700 px-2 py-0.5 rounded-md border border-cyan-200">
                                                    Count: {view.ramCount} Stick(s)
                                                </span>
                                            </div>

                                            {view.ramSticksToDisplay.length > 0 ? (
                                                <div className="mt-2 space-y-2">
                                                    {view.ramSticksToDisplay.map((stick, idx) => (
                                                        <div key={idx} className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 font-mono space-y-1">
                                                            <div className="flex items-center justify-between font-sans">
                                                                <span className="font-bold text-slate-800 text-xs">Stick #{idx + 1}</span>
                                                                <span className="text-[10px] text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">{stick.BankLabel || `Slot ${idx + 1}`}</span>
                                                            </div>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600">
                                                                <div>Part #: <span className="font-bold text-slate-800">{stick.PartNumber || 'N/A'}</span></div>
                                                                <div>Serial #: <span className="font-bold text-slate-800">{stick.SerialNumber || 'N/A'}</span></div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-xs text-slate-500 italic mt-1">Detailed RAM stick information not available.</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Storage Card */}
                                    <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                        <div className="p-2.5 rounded-xl shrink-0 bg-emerald-50 text-emerald-600 border border-emerald-100">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s-8-1.79-8-4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg>
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center justify-between font-sans mb-1">
                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Storage Drives</span>
                                                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md border border-emerald-200">
                                                    Count: {view.storageCount} Drive(s)
                                                </span>
                                            </div>

                                            {view.storageDrives.length > 0 ? (
                                                <div className="mt-3 space-y-2">
                                                    {view.storageDrives.map((disk, idx) => {
                                                        const mediaType = disk.MediaType || (disk.Model && disk.Model.toLowerCase().includes('ssd') ? 'SSD' : 'HDD/Unknown');
                                                        const isSSD = mediaType.toUpperCase().includes('SSD');
                                                        return (
                                                            <div key={idx} className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 space-y-1">
                                                                <div className="flex items-center justify-between">
                                                                    <span className="font-bold text-slate-800">{disk.Model || disk.Name || `Drive #${idx + 1}`}</span>
                                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${isSSD ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                                                        {mediaType}
                                                                    </span>
                                                                </div>
                                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] font-mono text-slate-600">
                                                                    <div>Size: <span className="font-bold text-slate-800">{disk.SizeGB || disk.CapacityGB || '?'} GB</span></div>
                                                                    <div>Serial #: <span className="font-bold text-slate-800">{disk.SerialNumber || 'N/A'}</span></div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <p className="text-xs text-slate-500 italic mt-1">Detailed drive information not available.</p>
                                            )}
                                        </div>
                                    </div>


                                    {/* GPU Card */}
                                    <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                        <div className="p-2.5 rounded-xl shrink-0 bg-purple-50 text-purple-600 border border-purple-100">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg>
                                        </div>
                                        <div className="flex-1">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Graphics (GPU)</span>
                                            <h4 className="text-xs font-bold text-slate-800">{view.gpuName}</h4>
                                        </div>
                                    </div>

                                    {/* Monitor / Display Card */}
                                    <div className="border border-slate-150 hover:border-indigo-200 rounded-2xl p-4 flex items-start space-x-3.5 bg-white shadow-sm transition-all">
                                        <div className="p-2.5 rounded-xl shrink-0 bg-amber-50 text-amber-600 border border-amber-100">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center justify-between font-sans mb-1">
                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Monitor / Display</span>
                                                {view.monitorsList.length > 0 && (
                                                    <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-md border border-amber-200">
                                                        Count: {view.monitorsList.length} Display(s)
                                                    </span>
                                                )}
                                            </div>

                                            {view.monitorsList.length > 0 ? (
                                                <div className="mt-2 space-y-2">
                                                    {view.monitorsList.map((m, idx) => (
                                                        <div key={idx} className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 space-y-1">
                                                            <div className="flex items-center justify-between font-sans">
                                                                <span className="font-bold text-slate-800 text-xs">{m.Name || m.Manufacturer || `Monitor #${idx + 1}`}</span>
                                                            </div>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] font-mono text-slate-600">
                                                                <div>Manufacturer / Model: <span className="font-bold text-slate-800">{m.Name || m.Manufacturer || 'N/A'}</span></div>
                                                                <div>Serial #: <span className="font-bold text-slate-800">{m.SerialNumber || m.Serial || 'N/A'}</span></div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <h4 className="text-sm font-extrabold text-slate-800 mt-0.5">{spec.monitor_name || 'N/A'}</h4>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>


                            {/* Component Cards for All Additional JSON Record Data */}
                            {view.extraEntries.length > 0 && (
                                <div className="space-y-4 pt-2">
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                                        <span>System Modules & Inventory Attributes</span>
                                    </h3>

                                    <div className="grid grid-cols-1 gap-4">
                                        {view.extraEntries.map(([sectionKey, val]) => {
                                            const title = formatLabel(sectionKey);
                                            const isObj = typeof val === 'object' && val !== null && !Array.isArray(val);
                                            const isArr = Array.isArray(val);

                                            return (
                                                <div key={sectionKey} className="border border-slate-200/80 rounded-2xl p-4 bg-white shadow-sm transition-all">
                                                    <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                                                        <span className="text-xs font-extrabold text-indigo-600 uppercase tracking-wide flex items-center space-x-2">
                                                            <span className="w-2 h-2 rounded-full bg-indigo-500" />
                                                            <span>{title}</span>
                                                        </span>
                                                        <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">
                                                            {isArr ? `${val.length} Item(s)` : (isObj ? `${Object.keys(val).length} Properties` : 'Value')}
                                                        </span>
                                                    </div>

                                                    {isObj ? (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                            {Object.entries(val).map(([k, v]) => (
                                                                <div key={k} className="bg-slate-50 p-2.5 rounded-xl border border-slate-150">
                                                                    <span className="text-[10px] font-bold text-slate-400 uppercase block">{formatLabel(k)}</span>
                                                                    <span className="text-xs font-mono font-bold text-slate-800 mt-0.5 block truncate" title={String(v)}>
                                                                        {v !== null && v !== undefined ? String(v) : 'N/A'}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : isArr ? (
                                                        <div className="space-y-2">
                                                            {val.map((item, idx) => (
                                                                <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                                                                    {typeof item === 'object' && item !== null ? (
                                                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                                                                            {Object.entries(item).map(([k, v]) => (
                                                                                <div key={k} className="text-xs">
                                                                                    <span className="text-[10px] font-semibold text-slate-400 uppercase block">{formatLabel(k)}</span>
                                                                                    <span className="font-mono font-bold text-slate-800">{String(v)}</span>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    ) : (
                                                                        <span className="text-xs font-mono font-bold text-slate-800">{String(item)}</span>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-150 text-xs font-mono font-bold text-slate-800">
                                                            {String(val)}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                        </div>
                    ) : (
                        <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2 block">JSON Source Payload</span>
                            <pre className="bg-slate-900 text-cyan-400 text-xs p-4 rounded-2xl overflow-auto font-mono max-h-[500px] leading-relaxed border border-slate-950 shadow-inner">
                                {JSON.stringify(spec.raw_json || spec, null, 2)}
                            </pre>
                        </div>
                    )}

                    <div className="text-right text-[10px] text-slate-400 font-mono border-t border-slate-100 pt-4">
                        Last Checkin: {spec.updated_at ? new Date(spec.updated_at).toLocaleString() : 'N/A'}
                    </div>
                </div>
            )}
        </Modal>
    );
}
