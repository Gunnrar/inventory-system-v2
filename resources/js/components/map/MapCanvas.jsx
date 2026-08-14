import React from 'react';
import WorkstationCard from './WorkstationCard';
import RoomTextBox from './RoomTextBox';
import { BLACK_PEN_CURSOR, BLACK_TEXT_CURSOR, CursorIcon, PenIcon, TextIcon, PALETTE_COLORS } from './MapIcons';

export default function MapCanvas({
    containerRef,
    canvasRef,
    currentZone,
    containerBox,
    zoomScale,
    mode,
    builderTool,
    setBuilderTool,
    penColor,
    setPenColor,
    penWidth,
    setPenWidth,
    textColor,
    setTextColor,
    textFontSize,
    setTextFontSize,
    handleClearAllWalls,
    loading,
    showGridLines,
    marqueeBox,
    wallElements,
    drawingLineStart,
    drawingLineCurrent,
    activeGuideX,
    activeGuideY,
    textElements,
    workstationElements,
    canEdit,
    draggingElemId,
    highlightedElemId,
    selectedElemIds,
    setSelectedElemIds,
    handleBulkDelete,
    liveFilter = 'all',
    getElemPercentPos,
    handleDragOver,
    handleDropOnFreeformCanvas,
    handleFreeformCanvasClick,
    handleFreeformCanvasDoubleClick,
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    handleMouseDownBlock,
    handleWorkstationClick,
    handleDeleteBlock,
    setEditingTextModal,
    setInputLabelText,
}) {
    return (
        <div ref={containerRef} className="bg-[#eef2f6] p-3.5 sm:p-4 rounded-3xl relative overflow-hidden w-full h-full flex-1 min-h-0 flex flex-col gap-2.5 shadow-[6px_6px_16px_#c8d3e2,-6px_-6px_16px_#ffffff] border border-white/40">
            <div className="flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${mode === 'builder' ? (builderTool === 'pen' ? 'bg-amber-500 animate-pulse' : builderTool === 'text' ? 'bg-sky-500' : 'bg-indigo-600') : 'bg-emerald-500'}`} />
                    <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                        <span>{currentZone}</span>
                    </h3>
                </div>

                {/* Bulk Selection Controls (Deselect All & Delete Group on right side of title) */}
                {canEdit && mode === 'builder' && selectedElemIds && selectedElemIds.length > 0 && (
                    <div className="flex items-center space-x-1.5 bg-[#eef2f6] p-1 px-2 rounded-2xl shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff] animate-in fade-in">
                        <span className="text-[10px] font-black text-indigo-700 px-1">
                            {selectedElemIds.length} Selected
                        </span>

                        <button
                            onClick={() => setSelectedElemIds([])}
                            className="px-2.5 py-1 bg-[#eef2f6] hover:bg-white text-slate-700 shadow-[2px_2px_4px_#c8d3e2,-2px_-2px_4px_#ffffff] rounded-xl text-[11px] font-bold cursor-pointer transition-all"
                        >
                            Deselect All
                        </button>

                        <button
                            onClick={handleBulkDelete}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white shadow-[2px_2px_4px_#c8d3e2,-2px_-2px_4px_#ffffff] rounded-xl text-[11px] font-black cursor-pointer transition-all flex items-center space-x-1"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            <span>Delete Group ({selectedElemIds.length})</span>
                        </button>
                    </div>
                )}
            </div>

            {loading ? (
                <div className="flex-1 flex items-center justify-center">
                    <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
            ) : (
                /* Outer Floor Plan Frame Container (Neumorphic Sunken Well) */
                <div className="flex-1 w-full h-full min-h-0 overflow-auto rounded-2xl bg-[#eef2f6] p-0 relative shadow-[inset_5px_5px_12px_#c5d0de,inset_-5px_-5px_12px_#ffffff] border border-white/20">
                    {/* FLOATING IN-CANVAS ROOM LAYOUT & LABEL TOOLBAR HUD */}
                    {canEdit && mode === 'builder' && (
                        <div className="absolute top-3 left-3 z-50 bg-[#eef2f6]/95 backdrop-blur-md p-2 rounded-2xl shadow-[6px_6px_14px_#c8d3e2,-6px_-6px_14px_#ffffff] border border-white/70 flex flex-wrap items-center gap-2 text-xs font-bold pointer-events-auto">
                            <span className="text-indigo-700 font-black text-[11px] px-1 uppercase tracking-wider">Tools:</span>

                            {/* Tool Switcher: Pointer vs Draw Wall Line Pen vs Text Box */}
                            <div className="flex items-center space-x-1 bg-[#eef2f6] p-1 rounded-xl shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]">
                                <button
                                    onClick={() => setBuilderTool('select')}
                                    className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                                        builderTool === 'select'
                                            ? 'bg-[#eef2f6] text-indigo-700 shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <CursorIcon className="w-3.5 h-3.5" />
                                    <span>Pointer</span>
                                </button>
                                <button
                                    onClick={() => setBuilderTool('pen')}
                                    className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                                        builderTool === 'pen'
                                            ? 'bg-[#eef2f6] text-indigo-700 shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <PenIcon className="w-3.5 h-3.5 text-amber-500" />
                                    <span>Draw Wall Line</span>
                                </button>
                                <button
                                    onClick={() => setBuilderTool('text')}
                                    className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                                        builderTool === 'text'
                                            ? 'bg-[#eef2f6] text-indigo-700 shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <TextIcon className="w-3.5 h-3.5 text-sky-500" />
                                    <span>Room Text Box</span>
                                </button>
                            </div>

                            {/* Pen / Text Color Swatches */}
                            {(builderTool === 'pen' || builderTool === 'text') && (
                                <div className="flex items-center space-x-1 bg-[#eef2f6] px-2 py-1 rounded-xl shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]">
                                    <span className="text-slate-500 text-[10px]">Color:</span>
                                    {PALETTE_COLORS.map(pc => {
                                        const currentColor = builderTool === 'pen' ? penColor : textColor;
                                        const setColorFunc = builderTool === 'pen' ? setPenColor : setTextColor;
                                        return (
                                            <button
                                                key={pc.color}
                                                onClick={() => setColorFunc(pc.color)}
                                                style={{ backgroundColor: pc.color }}
                                                className={`w-4 h-4 rounded-full cursor-pointer transition-all border ${
                                                    currentColor === pc.color ? 'ring-2 ring-indigo-600 scale-110 border-white shadow-xs' : 'border-slate-300 opacity-80 hover:opacity-100'
                                                }`}
                                                title={pc.name}
                                            />
                                        );
                                    })}
                                </div>
                            )}

                            {/* Wall Line Thickness Selector */}
                            {builderTool === 'pen' && (
                                <div className="flex items-center space-x-1 bg-[#eef2f6] p-1 rounded-xl shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]">
                                    <span className="text-slate-500 text-[10px] px-1">Thickness:</span>
                                    {[
                                        { label: 'Thin', val: 2 },
                                        { label: 'Med', val: 4 },
                                        { label: 'Thick', val: 8 },
                                    ].map(th => (
                                        <button
                                            key={th.val}
                                            onClick={() => setPenWidth(th.val)}
                                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold cursor-pointer transition-all ${
                                                penWidth === th.val ? 'bg-[#eef2f6] text-indigo-700 shadow-[inset_1.5px_1.5px_3px_#c8d3e2,inset_-1.5px_-1.5px_3px_#ffffff]' : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            {th.label}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Text Box Font Size Selector */}
                            {builderTool === 'text' && (
                                <div className="flex items-center space-x-1 bg-[#eef2f6] p-1 rounded-xl shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]">
                                    <span className="text-slate-500 text-[10px] px-1">Font:</span>
                                    {[
                                        { label: 'Sm', val: 12 },
                                        { label: 'Med', val: 16 },
                                        { label: 'Lg', val: 22 },
                                        { label: 'Title', val: 30 },
                                    ].map(fs => (
                                        <button
                                            key={fs.val}
                                            onClick={() => setTextFontSize(fs.val)}
                                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold cursor-pointer transition-all ${
                                                textFontSize === fs.val ? 'bg-[#eef2f6] text-indigo-700 shadow-[inset_1.5px_1.5px_3px_#c8d3e2,inset_-1.5px_-1.5px_3px_#ffffff]' : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            {fs.label}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Clear All Drawn Walls Button */}
                            {wallElements.length > 0 && (
                                <button
                                    onClick={handleClearAllWalls}
                                    className="px-2.5 py-1 bg-[#eef2f6] hover:bg-rose-50 text-rose-700 shadow-[2px_2px_5px_#c8d3e2,-2px_-2px_5px_#ffffff] rounded-xl text-[11px] font-bold cursor-pointer transition-all"
                                >
                                    Clear {wallElements.length} Walls
                                </button>
                            )}
                        </div>
                    )}

                    <div
                        ref={canvasRef}
                        onDragOver={handleDragOver}
                        onDrop={handleDropOnFreeformCanvas}
                        onClick={handleFreeformCanvasClick}
                        onDoubleClick={handleFreeformCanvasDoubleClick}
                        onMouseDown={handleCanvasMouseDown}
                        onMouseMove={handleCanvasMouseMove}
                        onMouseUp={handleCanvasMouseUp}
                        style={{
                            width: zoomScale === 1.0 ? '100%' : `${100 * zoomScale}%`,
                            height: zoomScale === 1.0 ? '100%' : `${100 * zoomScale}%`,
                            position: 'relative',
                            cursor: builderTool === 'pen' && mode === 'builder' ? BLACK_PEN_CURSOR : builderTool === 'text' && mode === 'builder' ? BLACK_TEXT_CURSOR : 'default',
                        }}
                        className={`w-full h-full relative select-none ${showGridLines ? 'bg-[radial-gradient(#b4c1d2_1.2px,transparent_1.2px)] [background-size:24px_24px]' : ''}`}
                    >
                        {/* Marquee Selection Box Overlay */}
                        {marqueeBox && (
                            <div
                                style={{
                                    left: `${(Math.min(marqueeBox.x1, marqueeBox.x2) / 1600) * 100}%`,
                                    top: `${(Math.min(marqueeBox.y1, marqueeBox.y2) / 1000) * 100}%`,
                                    width: `${(Math.abs(marqueeBox.x2 - marqueeBox.x1) / 1600) * 100}%`,
                                    height: `${(Math.abs(marqueeBox.y2 - marqueeBox.y1) / 1000) * 100}%`,
                                }}
                                className="absolute bg-indigo-500/20 border-2 border-indigo-500 rounded-xl z-40 pointer-events-none"
                            />
                        )}

                        {/* ARCHITECTURAL SVG WALL LINES LAYER */}
                        <svg
                            className="absolute inset-0 w-full h-full pointer-events-none z-20"
                            viewBox="0 0 1600 1000"
                            preserveAspectRatio="none"
                        >
                            {/* Render Persisted Wall Lines */}
                            {wallElements.map(wall => {
                                let x1 = wall.x;
                                let y1 = wall.y;
                                let x2 = wall.x + (wall.width || 1);
                                let y2 = wall.y + (wall.height || 1);
                                let color = '#0f172a';
                                let thickness = 4;

                                try {
                                    if (wall.label) {
                                        const parsed = JSON.parse(wall.label);
                                        if (parsed.x1 !== undefined) x1 = parsed.x1;
                                        if (parsed.y1 !== undefined) y1 = parsed.y1;
                                        if (parsed.x2 !== undefined) x2 = parsed.x2;
                                        if (parsed.y2 !== undefined) y2 = parsed.y2;
                                        if (parsed.color) color = parsed.color;
                                        if (parsed.thickness) thickness = parsed.thickness;
                                    }
                                } catch (e) {
                                    // Fallback
                                }

                                const midX = (x1 + x2) / 2;
                                const midY = (y1 + y2) / 2;

                                return (
                                    <g key={wall.id} className="group">
                                        <line
                                            x1={x1}
                                            y1={y1}
                                            x2={x2}
                                            y2={y2}
                                            stroke={color}
                                            strokeWidth={thickness}
                                            strokeLinecap="round"
                                        />
                                        {/* Eraser Trash Icon in Builder Mode */}
                                        {canEdit && mode === 'builder' && (
                                            <g
                                                onClick={(e) => handleDeleteBlock(wall.id, e)}
                                                className="cursor-pointer opacity-80 hover:opacity-100 pointer-events-auto"
                                            >
                                                <circle
                                                    cx={midX}
                                                    cy={midY}
                                                    r="10"
                                                    fill="#dc2626"
                                                    stroke="#ffffff"
                                                    strokeWidth="2"
                                                />
                                                <text
                                                    x={midX}
                                                    y={midY}
                                                    fill="#ffffff"
                                                    fontSize="10"
                                                    fontWeight="bold"
                                                    textAnchor="middle"
                                                    dominantBaseline="central"
                                                >
                                                    ✕
                                                </text>
                                            </g>
                                        )}
                                    </g>
                                );
                            })}

                            {/* Live Drawing Preview Dashed Line */}
                            {drawingLineStart && drawingLineCurrent && (() => {
                                const isStraight = drawingLineStart.x === drawingLineCurrent.x || drawingLineStart.y === drawingLineCurrent.y;
                                return (
                                    <line
                                        x1={drawingLineStart.x}
                                        y1={drawingLineStart.y}
                                        x2={drawingLineCurrent.x}
                                        y2={drawingLineCurrent.y}
                                        stroke={isStraight ? '#10b981' : penColor}
                                        strokeWidth={isStraight ? penWidth + 1.5 : penWidth}
                                        strokeDasharray={isStraight ? undefined : '6 4'}
                                        strokeLinecap="round"
                                        className="transition-colors duration-150"
                                    />
                                );
                            })()}
                        </svg>

                        {/* Dynamic Magnetic Visual Alignment Guide Lines */}
                        {activeGuideX !== null && (
                            <div
                                className="absolute top-0 bottom-0 border-l-2 border-dashed border-indigo-500 z-30 pointer-events-none"
                                style={{ left: `${(activeGuideX / 1600) * 100}%` }}
                            >
                                <span className="text-[8px] font-mono bg-indigo-600 text-white px-1 py-0.5 rounded absolute top-2 -translate-x-1/2">
                                    Aligned X
                                </span>
                            </div>
                        )}
                        {activeGuideY !== null && (
                            <div
                                className="absolute left-0 right-0 border-t-2 border-dashed border-indigo-500 z-30 pointer-events-none"
                                style={{ top: `${(activeGuideY / 1000) * 100}%` }}
                            >
                                <span className="text-[8px] font-mono bg-indigo-600 text-white px-1 py-0.5 rounded absolute left-2 -translate-y-1/2">
                                    Aligned Y
                                </span>
                            </div>
                        )}

                        {/* ROOM TEXT BOX LABELS LAYER */}
                        {textElements.map(txt => (
                            <RoomTextBox
                                key={txt.id}
                                txt={txt}
                                pos={getElemPercentPos(txt)}
                                canEdit={canEdit}
                                mode={mode}
                                isBeingDragged={draggingElemId === txt.id}
                                handleMouseDownBlock={handleMouseDownBlock}
                                setEditingTextModal={setEditingTextModal}
                                setInputLabelText={setInputLabelText}
                                setTextColor={setTextColor}
                                setTextFontSize={setTextFontSize}
                                handleDeleteBlock={handleDeleteBlock}
                            />
                        ))}

                        {workstationElements.length === 0 && wallElements.length === 0 && textElements.length === 0 ? (
                            <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-xs font-bold pointer-events-none z-10">
                                Floor map is empty! Click floor space to place Workstations, draw Walls, or add Room Text Boxes.
                            </div>
                        ) : (
                            workstationElements.map(elem => (
                                <WorkstationCard
                                    key={elem.id}
                                    elem={elem}
                                    pos={getElemPercentPos(elem)}
                                    canEdit={canEdit}
                                    mode={mode}
                                    isBeingDragged={draggingElemId === elem.id}
                                    isHighlighted={highlightedElemId === elem.id}
                                    isSelected={selectedElemIds.includes(elem.id)}
                                    setSelectedElemIds={setSelectedElemIds}
                                    handleMouseDownBlock={handleMouseDownBlock}
                                    handleWorkstationClick={handleWorkstationClick}
                                    liveFilter={liveFilter}
                                />
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
