import React from 'react';
import { UserIcon } from '../MapIcons';

export default function AssignEmployeeModal({
    assigningWorkstation,
    setAssigningWorkstation,
    empSearch,
    setEmpSearch,
    filteredModalEmployees,
    handleUpdateBlock,
}) {
    if (!assigningWorkstation) return null;

    const handleSelectEmployee = (emp) => {
        handleUpdateBlock(assigningWorkstation.id, { employee_id: emp.id });
        setEmpSearch('');
        setAssigningWorkstation(null);
    };

    return (
        <div onClick={() => { setEmpSearch(''); setAssigningWorkstation(null); }} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div onClick={(e) => e.stopPropagation()} className="bg-white p-6 rounded-3xl shadow-xl max-w-md w-full border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                        <UserIcon className="w-5 h-5 text-emerald-600" />
                        <span>Assign Employee to Workstation</span>
                    </h3>
                    <button onClick={() => { setEmpSearch(''); setAssigningWorkstation(null); }} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
                </div>

                <div className="space-y-3">
                    <div className="relative">
                        <label className="block text-xs font-bold text-slate-600 mb-1">Search & Select Employee:</label>
                        <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-emerald-500 focus-within:bg-white">
                            <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={empSearch}
                                onChange={(e) => setEmpSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        if (filteredModalEmployees.length > 0) {
                                            handleSelectEmployee(filteredModalEmployees[0]);
                                        }
                                    }
                                }}
                                placeholder="Type employee name or department..."
                                className="w-full bg-transparent text-xs font-extrabold text-slate-800 focus:outline-none"
                                autoFocus
                            />
                            {empSearch && (
                                <button onClick={() => setEmpSearch('')} className="text-slate-400 hover:text-slate-600 font-bold text-xs">✕</button>
                            )}
                        </div>
                    </div>

                    <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100 bg-white">
                        {filteredModalEmployees.length === 0 ? (
                            <div className="p-4 text-center text-xs font-bold text-slate-400">
                                No matching employees found
                            </div>
                        ) : (
                            filteredModalEmployees.map(emp => {
                                const assignedPc = emp.computers && emp.computers.length > 0 ? emp.computers[0] : null;
                                return (
                                    <div
                                        key={emp.id}
                                        onClick={() => handleSelectEmployee(emp)}
                                        className="p-3 hover:bg-emerald-50/70 cursor-pointer flex items-center justify-between text-xs transition-colors group"
                                    >
                                        <div className="flex items-center space-x-2.5">
                                            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                                                <UserIcon className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <div className="font-extrabold text-slate-900 group-hover:text-emerald-900 flex items-center space-x-1.5">
                                                    <span>{emp.name}</span>
                                                    {assignedPc && (
                                                        <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.2 rounded font-bold border border-indigo-100">
                                                            🖥️ {assignedPc.name || 'PC'}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-[10px] text-slate-500 font-medium">
                                                    {emp.department?.name || 'General Department'} {emp.email ? `• ${emp.email}` : ''}
                                                </div>
                                            </div>
                                        </div>
                                        <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0 ml-2">
                                            Assign Seat
                                        </span>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button onClick={() => { setEmpSearch(''); setAssigningWorkstation(null); }} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-extrabold cursor-pointer">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}
