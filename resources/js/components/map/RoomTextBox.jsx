import React from 'react';

export default function RoomTextBox({
    txt,
    pos,
    canEdit,
    mode,
    isBeingDragged,
    handleMouseDownBlock,
    setEditingTextModal,
    setInputLabelText,
    setTextColor,
    setTextFontSize,
    handleDeleteBlock,
}) {
    let meta = { text: 'Room Label', color: '#0f172a', fontSize: 16 };
    try {
        if (txt.label) meta = { ...meta, ...JSON.parse(txt.label) };
    } catch (e) {}

    return (
        <div
            key={txt.id}
            onMouseDown={(e) => handleMouseDownBlock(e, txt)}
            onClick={(e) => {
                e.stopPropagation();
                if (canEdit && mode === 'builder') {
                    setEditingTextModal({ id: txt.id, x: txt.x, y: txt.y });
                    setInputLabelText(meta.text || '');
                    setTextColor(meta.color || '#0f172a');
                    setTextFontSize(meta.fontSize || 16);
                }
            }}
            style={{
                left: `${pos.left}px`,
                top: `${pos.top}px`,
                transform: 'translate(-50%, -50%)',
                zIndex: isBeingDragged ? 40 : 25,
            }}
            className={`absolute px-3 py-1.5 rounded-xl border backdrop-blur-xs shadow-xs transition-all select-none group flex items-center space-x-2 ${
                mode === 'builder' ? 'cursor-grab active:cursor-grabbing hover:border-indigo-500 hover:ring-2 hover:ring-indigo-400/50 bg-white/90 border-slate-300' : 'bg-white/70 border-slate-200/60'
            }`}
        >
            <span
                style={{
                    color: meta.color || '#0f172a',
                    fontSize: `${meta.fontSize || 16}px`,
                }}
                className="font-extrabold tracking-tight whitespace-nowrap"
            >
                {meta.text || 'Room Label'}
            </span>

            {/* Edit & Delete Buttons in Builder Mode */}
            {canEdit && mode === 'builder' && (
                <button
                    onClick={(e) => handleDeleteBlock(txt.id, e)}
                    className="opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-700 font-black text-xs p-0.5 rounded cursor-pointer transition-opacity"
                    title="Delete Text Box"
                >
                    ✕
                </button>
            )}
        </div>
    );
}
