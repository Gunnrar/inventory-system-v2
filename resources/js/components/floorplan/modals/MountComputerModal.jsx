import React, { useState, useMemo } from 'react';
import { ComputerIcon } from '../MapIcons';

export default function MountComputerModal({
    mountingTable,
    setMountingTable,
    computers,
    handleUpdateBlock,
}) {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredComputers = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        if (!q) return computers;
        return computers.filter(comp => {
            const name = comp.name?.toLowerCase() || '';
            const ip = comp.ip_address?.toLowerCase() || '';
            const status = comp.status?.toLowerCase() || '';
            const empName = comp.employee?.name?.toLowerCase() || '';
            return name.includes(q) || ip.includes(q) || status.includes(q) || empName.includes(q);
        });
    }, [computers, searchQuery]);

    if (!mountingTable) return null;

    const handleSelectComputer = (comp) => {
        handleUpdateBlock(mountingTable.id, { computer_id: comp.id });
        setSearchQuery('');
        setMountingTable(null);
    };

    return (
        <div onClick={() => { setSearchQuery(''); setMountingTable(null); }} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div onClick={(e) => e.stopPropagation()} className="bg-white p-6 rounded-3xl shadow-xl max-w-md w-full border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                        <ComputerIcon className="w-5 h-5 text-indigo-600" />
                        <span>Mount Computer to Workstation</span>
                    </h3>
                    <button onClick={() => { setSearchQuery(''); setMountingTable(null); }} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
                </div>

                <div className="space-y-3">
                    <div className="relative">
                        <label className="block text-xs font-bold text-slate-600 mb-1">Search & Select Computer:</label>
                        <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:bg-white">
                            <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        if (filteredComputers.length > 0) {
                                            handleSelectComputer(filteredComputers[0]);
                                        }
                                    }
                                }}
                                placeholder="Type PC name, IP, or user..."
                                className="w-full bg-transparent text-xs font-extrabold text-slate-800 focus:outline-none"
                                autoFocus
                            />
                            {searchQuery && (
                                <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600 font-bold text-xs">✕</button>
                            )}
                        </div>
                    </div>

                    <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100 bg-white">
                        {filteredComputers.length === 0 ? (
                            <div className="p-4 text-center text-xs font-bold text-slate-400">
                                No matching computers found
                            </div>
                        ) : (
                            filteredComputers.map(comp => (
                                <div
                                    key={comp.id}
                                    onClick={() => handleSelectComputer(comp)}
                                    className="p-3 hover:bg-indigo-50/70 cursor-pointer flex items-center justify-between text-xs transition-colors group"
                                >
                                    <div className="flex items-center space-x-2.5 min-w-0">
                                        <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors shrink-0">
                                            <ComputerIcon className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="font-extrabold text-slate-900 group-hover:text-indigo-900 truncate">
                                                {comp.name || comp.ip_address}
                                            </div>
                                            <div className="text-[10px] text-slate-500 font-mono flex flex-wrap items-center gap-1.5 mt-0.5">
                                                <span>IP: {comp.ip_address || 'No IP'}</span>
                                                {comp.employee && (
                                                    <span className="font-sans text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-bold border border-emerald-100">
                                                        👤 {comp.employee.name}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold group-hover:bg-indigo-600 group-hover:text-white transition-colors shrink-0 ml-2">
                                        Select & Mount
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button onClick={() => { setSearchQuery(''); setMountingTable(null); }} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-extrabold cursor-pointer">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}
