import React, { useState } from 'react';

export default function WorkstationCard({
    elem,
    pos,
    canEdit,
    mode,
    isBeingDragged,
    isHighlighted,
    isSelected,
    setSelectedElemIds,
    handleMouseDownBlock,
    handleWorkstationClick,
    liveFilter = 'all',
}) {
    const [isHovered, setIsHovered] = useState(false);
    const computer = elem.computer;
    const employee = elem.employee;
    const isOnline = computer && (computer.scan_status === 'scanned' || computer.scan_status === 'online' || computer.status === 'Online');

    // Neumorphic Soft UI Shadows (Extruded vs Inset)
    let neumorphicShadow = '4px 4px 8px #c8d3e2, -4px -4px 8px #ffffff';

    if (computer) {
        if (isOnline) {
            neumorphicShadow = '4px 4px 8px #c8d3e2, -4px -4px 8px #ffffff, inset 0 0 0 1.5px rgba(16, 185, 129, 0.75)';
        } else {
            neumorphicShadow = '4px 4px 8px #c8d3e2, -4px -4px 8px #ffffff, inset 0 0 0 1.5px rgba(244, 63, 94, 0.75)';
        }
    } else {
        neumorphicShadow = '4px 4px 8px #c8d3e2, -4px -4px 8px #ffffff, inset 0 0 0 1px rgba(203, 213, 225, 0.6)';
    }

    if (isBeingDragged) {
        neumorphicShadow = 'inset 3px 3px 6px #bcc9db, inset -3px -3px 6px #ffffff, 0 0 0 2px #4f46e5';
    } else if (isSelected) {
        neumorphicShadow = '4px 4px 10px #bcc9db, -4px -4px 10px #ffffff, 0 0 0 2px #4f46e5';
    } else if (isHighlighted) {
        neumorphicShadow = '4px 4px 10px #bcc9db, -4px -4px 10px #ffffff, 0 0 0 2px #f59e0b';
    }

    // Live Filter Dimming Logic
    let matchesFilter = true;
    if (liveFilter === 'occupied') matchesFilter = Boolean(employee);
    else if (liveFilter === 'vacant') matchesFilter = !employee;
    else if (liveFilter === 'online') matchesFilter = Boolean(computer && isOnline);
    else if (liveFilter === 'offline') matchesFilter = Boolean(computer && !isOnline);

    const filterOpacityClass = matchesFilter ? 'opacity-100' : 'opacity-25 grayscale-[70%]';

    const cardWidth = 84;
    const cardHeight = 44;

    // Helper functions for initials & short name
    const getInitials = (name) => {
        if (!name) return 'WS';
        const parts = name.trim().split(/\s+/);
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const getShortName = (name) => {
        if (!name) return '';
        return name.trim().split(/\s+/)[0];
    };

    return (
        <div
            key={elem.id}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onMouseDown={(e) => {
                if (e.shiftKey && canEdit && mode === 'builder') {
                    e.stopPropagation();
                    setSelectedElemIds(prev => prev.includes(elem.id) ? prev.filter(id => id !== elem.id) : [...prev, elem.id]);
                    return;
                }
                handleMouseDownBlock(e, elem);
            }}
            onClick={(e) => {
                if (e.shiftKey && canEdit && mode === 'builder') {
                    e.stopPropagation();
                    return;
                }
                handleWorkstationClick(e, elem);
            }}
            style={{
                left: `${(pos.left / 1600) * 100}%`,
                top: `${(pos.top / 1000) * 100}%`,
                width: `${cardWidth}px`,
                height: `${cardHeight}px`,
                transform: `translate(-50%, -50%) rotate(${elem.rotation || 0}deg)`,
                boxShadow: neumorphicShadow,
                zIndex: isBeingDragged ? 40 : isHighlighted ? 50 : isSelected ? 35 : isHovered ? 45 : 30,
            }}
            className={`absolute rounded-2xl bg-[#eef2f6] cursor-pointer flex items-center px-2 space-x-2 select-none transition-all duration-150 hover:scale-105 ${filterOpacityClass}`}
            title={computer || employee ? `${computer ? (computer.name || computer.ip_address) + ' (' + (isOnline ? 'Online' : 'Offline') + ')' : 'No PC'} - ${employee ? employee.name : 'Vacant'}` : 'Click to inspect workstation'}
        >
            {/* Left Monogram / Status Orb */}
            {employee ? (
                <div className={`w-7 h-7 rounded-full bg-slate-900 text-white font-black text-[10px] flex items-center justify-center shrink-0 shadow-2xs ${
                    computer ? (isOnline ? 'ring-2 ring-emerald-400' : 'ring-2 ring-rose-400') : ''
                }`}>
                    {getInitials(employee.name)}
                </div>
            ) : computer ? (
                <div className={`w-7 h-7 rounded-full font-black text-[8.5px] flex items-center justify-center shrink-0 shadow-2xs text-white ${
                    isOnline ? 'bg-emerald-500' : 'bg-rose-500'
                }`}>
                    PC
                </div>
            ) : (
                <div className="w-7 h-7 rounded-full bg-slate-200/90 text-slate-400 font-bold text-xs flex items-center justify-center shrink-0">
                    +
                </div>
            )}

            {/* Right Information Details */}
            <div className="min-w-0 flex-1 text-left space-y-0.5">
                {employee ? (
                    <>
                        <div className="font-black text-[9.5px] text-slate-800 tracking-tight leading-none truncate">
                            {getShortName(employee.name)}
                        </div>
                        {computer && (
                            <div className="text-[7.5px] font-mono font-bold text-slate-500 leading-none truncate">
                                {computer.name || computer.ip_address?.split('.').slice(-2).join('.')}
                            </div>
                        )}
                    </>
                ) : computer ? (
                    <>
                        <div className="font-bold text-[8.5px] font-mono text-slate-700 tracking-tight leading-none truncate">
                            {computer.name || computer.ip_address?.split('.').slice(-2).join('.') || 'PC'}
                        </div>
                        <div className="text-[7px] font-bold text-slate-400 uppercase tracking-wider leading-none">
                            Unassigned
                        </div>
                    </>
                ) : (
                    <div className="font-bold text-[8px] text-slate-400 uppercase tracking-wider leading-none">
                        Open Desk
                    </div>
                )}
            </div>

            {/* Quick Specs & Info Hover Tooltip (Feature 3) */}
            {isHovered && mode === 'live' && !isBeingDragged && (
                <div
                    style={{
                        position: 'absolute',
                        left: '50%',
                        [pos.top < 320 ? 'top' : 'bottom']: 'calc(100% + 10px)',
                        transform: 'translateX(-50%)',
                        zIndex: 100,
                    }}
                    className="w-56 p-3 rounded-2xl bg-[#eef2f6] shadow-[8px_8px_20px_#c5d0de,-8px_-8px_20px_#ffffff] border border-white/80 text-left pointer-events-none animate-in fade-in zoom-in-95 duration-150 space-y-2"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-slate-200/60 pb-1.5">
                        <span className="text-[10px] font-black text-slate-800 tracking-tight">Workstation Preview</span>
                        <span className={`px-1.5 py-0.5 rounded-full text-[8.5px] font-bold ${
                            computer 
                                ? isOnline 
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                                : 'bg-slate-200 text-slate-600'
                        }`}>
                            {computer ? (isOnline ? '● Online' : '● Offline') : 'No PC'}
                        </span>
                    </div>

                    {/* Employee Info */}
                    <div className="space-y-0.5">
                        <div className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider">Assigned User</div>
                        {employee ? (
                            <div>
                                <div className="text-xs font-black text-slate-900">{employee.name}</div>
                                <div className="text-[10px] text-indigo-600 font-bold">{employee.department?.name || 'Department Member'}</div>
                            </div>
                        ) : (
                            <div className="text-[10.5px] font-medium text-slate-400 italic">Vacant Seat</div>
                        )}
                    </div>

                    {/* Computer Specs */}
                    <div className="space-y-0.5 pt-1 border-t border-slate-200/40">
                        <div className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider">Mounted PC</div>
                        {computer ? (
                            <div className="text-[10px] space-y-0.5">
                                <div className="font-bold text-slate-800 truncate">{computer.name || 'Unnamed PC'}</div>
                                <div className="font-mono text-slate-500 text-[9px] truncate">IP: {computer.ip_address || 'N/A'}</div>
                                {computer.mac_address && (
                                    <div className="font-mono text-slate-400 text-[8.5px] truncate">MAC: {computer.mac_address}</div>
                                )}
                            </div>
                        ) : (
                            <div className="text-[10.5px] font-medium text-slate-400 italic">No PC Mounted</div>
                        )}
                    </div>

                    <div className="text-[8px] font-bold text-indigo-600 text-center pt-0.5">
                        Click desk to view full inspector
                    </div>
                </div>
            )}
        </div>
    );
}
