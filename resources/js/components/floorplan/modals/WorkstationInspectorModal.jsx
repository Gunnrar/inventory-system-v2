import React from 'react';
import { WorkstationIcon, ComputerIcon, UserIcon } from '../MapIcons';

export default function WorkstationInspectorModal({
    selectedBlock,
    setSelectedBlock,
    currentZone,
    handleUpdateBlock,
    handleDeleteBlock,
    canEdit,
    mode,
    setMountingTable,
    setAssigningWorkstation,
    onViewSpec,
}) {
    if (!selectedBlock) return null;

    const computer = selectedBlock.computer;
    const employee = selectedBlock.employee;

    const deskTitle = employee?.name
        ? `${employee.name}'s Workstation`
        : computer?.name
        ? computer.name
        : 'Workstation Desk';

    return (
        <div onClick={() => setSelectedBlock(null)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div onClick={(e) => e.stopPropagation()} className="bg-white p-6 rounded-3xl shadow-xl max-w-lg w-full border border-slate-200 space-y-5">
                {/* Header: Clean title with zone, without "Workstation Inspector" or "Floor Position" */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center space-x-2.5">
                        <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                            <WorkstationIcon className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-black text-slate-900 leading-tight">
                                {deskTitle}
                            </h3>
                            <div className="flex items-center space-x-2 mt-0.5">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                                    Zone: {selectedBlock.zone || currentZone}
                                </span>
                                {computer && (
                                    <span className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold ${computer.scan_status === 'scanned' || computer.scan_status === 'online' || computer.status === 'Online' ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'}`}>
                                        ● {computer.scan_status === 'scanned' || computer.scan_status === 'online' || computer.status === 'Online' ? 'Online' : 'Offline'}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {(computer || employee) && canEdit && (
                            <button
                                type="button"
                                onClick={() => handleUpdateBlock(selectedBlock.id, { computer_id: null, employee_id: null })}
                                className="px-3 py-1 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition cursor-pointer"
                                title="Unmount the computer and employee from this workstation (Removes both)"
                            >
                                Unmount All
                            </button>
                        )}
                        <button
                            onClick={() => setSelectedBlock(null)}
                            className="text-slate-400 hover:text-slate-600 font-bold p-1 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Mounted Computer Section */}
                <div className="space-y-2">
                    <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                        Assigned PC Unit:
                    </h4>
                    {computer ? (
                        <div
                            onClick={() => onViewSpec && onViewSpec(computer, employee)}
                            className="p-3 bg-slate-50 hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-300 rounded-2xl flex items-center justify-between cursor-pointer transition-all group/pc shadow-2xs"
                            title="Click to view computer hardware specifications"
                        >
                            <div className="flex items-center space-x-3 min-w-0">
                                <div className="p-2 bg-indigo-600 group-hover/pc:bg-indigo-700 text-white rounded-xl transition-colors shrink-0">
                                    <ComputerIcon className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-xs font-extrabold text-slate-900 group-hover/pc:text-indigo-900 truncate flex items-center gap-1.5">
                                        <span>{computer.name || computer.ip_address}</span>
                                        <span className="text-[10px] text-indigo-600 font-bold opacity-0 group-hover/pc:opacity-100 transition-opacity">
                                            View Specs →
                                        </span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-mono truncate">
                                        IP: {computer.ip_address || 'N/A'} &bull; MAC: {computer.mac_address || 'N/A'}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 ml-2">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${computer.scan_status === 'scanned' || computer.scan_status === 'online' || computer.status === 'Online' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-rose-100 text-rose-800 border border-rose-200'}`}>
                                    {computer.scan_status === 'scanned' || computer.scan_status === 'online' || computer.status === 'Online' ? 'Scanned Online' : 'Offline'}
                                </span>
                                {canEdit && (
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleUpdateBlock(selectedBlock.id, { computer_id: null }); }}
                                        className="inline-flex items-center px-2.5 py-1 text-[10px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition cursor-pointer"
                                        title="Unmount this PC from the workstation (keep the assigned employee)"
                                    >
                                        Unmount PC
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="p-4 border-2 border-dashed border-slate-200 rounded-2xl text-center space-y-2">
                            <p className="text-xs text-slate-400 font-bold">No computer mounted to this workstation</p>
                            {canEdit && (
                                <button
                                    onClick={() => {
                                        setMountingTable(selectedBlock);
                                        setSelectedBlock(null);
                                    }}
                                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold rounded-xl shadow-xs cursor-pointer"
                                >
                                    Mount Computer
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Assigned Employee Section */}
                <div className="space-y-2">
                    <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                        Assigned Employee:
                    </h4>
                    {employee ? (
                        <div
                            onClick={() => {
                                if (onViewSpec) {
                                    if (computer) {
                                        onViewSpec(computer, employee);
                                    } else if (employee.computers && employee.computers.length > 0) {
                                        onViewSpec(employee.computers[0], employee);
                                    } else {
                                        onViewSpec(null, employee);
                                    }
                                }
                            }}
                            className="p-3 bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 rounded-2xl flex items-center justify-between cursor-pointer transition-all group/emp shadow-2xs"
                            title="Click to view employee & computer specifications"
                        >
                            <div className="flex items-center space-x-3 min-w-0">
                                <div className="p-2 bg-emerald-600 group-hover/emp:bg-emerald-700 text-white rounded-xl transition-colors shrink-0">
                                    <UserIcon className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-xs font-extrabold text-slate-900 group-hover/emp:text-emerald-900 truncate flex items-center gap-1.5">
                                        <span>{employee.name}</span>
                                        <span className="text-[10px] text-emerald-600 font-bold opacity-0 group-hover/emp:opacity-100 transition-opacity">
                                            View Specs →
                                        </span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 font-medium truncate">
                                        {employee.department?.name || 'General Department'} &bull; {employee.email || 'No Email'}
                                    </div>
                                </div>
                            </div>
                            {canEdit && (
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); handleUpdateBlock(selectedBlock.id, { employee_id: null }); }}
                                    className="inline-flex items-center px-2.5 py-1 text-[10px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition cursor-pointer shrink-0 ml-2"
                                    title="Unassign this employee (keep the mounted PC)"
                                >
                                    Unmount Employee
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="p-4 border-2 border-dashed border-slate-200 rounded-2xl text-center space-y-2">
                            <p className="text-xs text-slate-400 font-bold">No employee assigned to this desk</p>
                            {canEdit && (
                                <button
                                    onClick={() => {
                                        setAssigningWorkstation(selectedBlock);
                                        setSelectedBlock(null);
                                    }}
                                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-xs cursor-pointer"
                                >
                                    Assign Employee
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Workstation Desk Size Selector */}
                {canEdit && mode === 'builder' && (
                    <div className="space-y-2">
                        <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                            Workstation Desk Size:
                        </h4>
                        <div className="grid grid-cols-4 gap-2">
                            {[
                                { key: 'compact', label: 'Compact', desc: '72×38', w: 72, h: 38, icon: '▫️' },
                                { key: 'standard', label: 'Standard', desc: '90×46', w: 90, h: 46, icon: '🖥️' },
                                { key: 'executive', label: 'Executive', desc: '120×56', w: 120, h: 56, icon: '🏢' },
                                { key: 'conference', label: 'Meeting', desc: '160×72', w: 160, h: 72, icon: '👥' },
                            ].map((sz) => {
                                const isCurrent =
                                    (selectedBlock.width === sz.w && selectedBlock.height === sz.h) ||
                                    (!selectedBlock.width && sz.key === 'standard');

                                return (
                                    <button
                                        key={sz.key}
                                        type="button"
                                        onClick={() => handleUpdateBlock(selectedBlock.id, { width: sz.w, height: sz.h })}
                                        className={`p-2 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center space-y-1 ${
                                            isCurrent
                                                ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-xs ring-2 ring-indigo-400/20'
                                                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                                        }`}
                                    >
                                        <span className="text-base">{sz.icon}</span>
                                        <div className="text-xs font-extrabold">{sz.label}</div>
                                        <div className="text-[10px] text-slate-400 font-mono">{sz.desc}</div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {canEdit && mode === 'builder' && (
                    <div className="pt-3 border-t border-slate-100 flex justify-start">
                        <button
                            onClick={(e) => handleDeleteBlock(selectedBlock.id, e)}
                            className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-extrabold cursor-pointer"
                        >
                            Delete Workstation
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
