import React from 'react';
import { UserIcon } from './MapIcons';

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
}) {
    const computer = elem.computer;
    const employee = elem.employee;
    const isOnline = computer && (computer.scan_status === 'scanned' || computer.scan_status === 'online' || computer.status === 'Online');

    // Status Color Logic: Green = Scanned Online, Red = Offline, Grey = No PC
    let iconBgClass = 'bg-slate-100 text-slate-400';
    let cardBorderClass = 'border-slate-200/90 hover:border-slate-400';

    if (computer) {
        if (isOnline) {
            iconBgClass = 'bg-emerald-500 text-white shadow-2xs';
            cardBorderClass = 'border-emerald-300 ring-1 ring-emerald-400/40 hover:border-emerald-500';
        } else {
            iconBgClass = 'bg-rose-500 text-white shadow-2xs';
            cardBorderClass = 'border-rose-300 ring-1 ring-rose-400/40 hover:border-rose-500';
        }
    }

    return (
        <div
            key={elem.id}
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
                left: `${pos.left}px`,
                top: `${pos.top}px`,
                width: `${elem.width || 120}px`,
                height: `${elem.height || 72}px`,
                transform: 'translate(-50%, -50%)',
                zIndex: isBeingDragged ? 40 : isHighlighted ? 50 : isSelected ? 35 : 30,
            }}
            className={`absolute p-2 rounded-2xl bg-white border shadow-xs hover:shadow-lg cursor-pointer flex flex-col items-center justify-center space-y-1 text-center select-none transition-all ${
                isBeingDragged 
                    ? 'ring-2 ring-indigo-500 border-indigo-500 shadow-2xl scale-105 cursor-grabbing' 
                    : isHighlighted
                        ? 'ring-2 ring-indigo-500 border-indigo-600 bg-indigo-50/80 shadow-md'
                        : isSelected
                            ? 'ring-2 ring-indigo-600 border-indigo-600 bg-indigo-50/70 shadow-md'
                            : cardBorderClass
            }`}
            title={computer || employee ? `${computer ? (computer.name || computer.ip_address) + ' (' + (isOnline ? 'Online' : 'Offline') + ')' : 'No PC'} - ${employee ? employee.name : 'Vacant'}` : 'Click to inspect workstation'}
        >

            {/* Person Icon with Online (Green) / Offline (Red) / No PC (Grey) Indicator */}
            <div className="relative">
                <div className={`p-1.5 rounded-xl transition-colors ${iconBgClass}`}>
                    <UserIcon className="w-5 h-5" />
                </div>
                {computer && (
                    <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-white ${isOnline ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse'}`} title={isOnline ? 'Online' : 'Offline'} />
                )}
            </div>

            {/* Assigned Employee Tag (Only shown if employee exists) */}
            {employee && (
                <div className="w-full px-1 py-0.5 rounded-md bg-emerald-600 text-white text-[8.5px] font-bold truncate shadow-2xs flex items-center justify-center space-x-1">
                    <UserIcon className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{employee.name}</span>
                </div>
            )}
        </div>
    );
}
