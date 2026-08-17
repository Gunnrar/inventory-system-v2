import React from 'react';
import WorkstationCard from './WorkstationCard';
import { CursorIcon, PenIcon, PALETTE_COLORS } from './MapIcons';

// High-visibility crisp black crosshair cursor with white outer border and center reticle dot
const BLACK_CROSSHAIR_CURSOR = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'%3E%3Cpath stroke='%23ffffff' stroke-width='4' stroke-linecap='round' d='M14 2v24M2 14h24'/%3E%3Cpath stroke='%23000000' stroke-width='2' stroke-linecap='round' d='M14 2v24M2 14h24'/%3E%3Ccircle cx='14' cy='14' r='2.5' fill='%23000000' stroke='%23ffffff' stroke-width='1'/%3E%3C/svg%3E") 14 14, crosshair`;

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
    handleAddBlock,
    setEditingTextModal,
    setInputLabelText,
    setMode,
}) {
    return (
        <div ref={containerRef} className="bg-white p-3.5 sm:p-4 rounded-3xl relative overflow-hidden w-full h-full flex-1 min-h-0 flex flex-col gap-2.5 shadow-sm border border-slate-200/80">
            <div className="flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${mode === 'builder' ? (builderTool === 'pen' ? 'bg-amber-500 animate-pulse' : builderTool === 'text' ? 'bg-sky-500' : 'bg-indigo-600') : 'bg-emerald-500'}`} />
                    <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                        <span>{currentZone}</span>
                    </h3>
                </div>

                {/* Bulk Selection Controls (Deselect All & Delete Group on right side of title) */}
                {canEdit && mode === 'builder' && selectedElemIds && selectedElemIds.length > 0 && (
                    <div className="flex items-center space-x-1.5 bg-slate-50 p-1 px-2 rounded-2xl border border-slate-200 animate-in fade-in">
                        <span className="text-[10px] font-black text-indigo-700 px-1">
                            {selectedElemIds.length} Selected
                        </span>

                        <button
                            onClick={() => setSelectedElemIds([])}
                            className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-[11px] font-bold cursor-pointer transition-all shadow-2xs"
                        >
                            Deselect All
                        </button>

                        <button
                            onClick={handleBulkDelete}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white shadow-2xs rounded-xl text-[11px] font-black cursor-pointer transition-all flex items-center space-x-1"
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
                /* Outer Floor Plan Frame Container (Clean White Well) */
                <div className="flex-1 w-full h-full min-h-[480px] overflow-auto rounded-2xl bg-white p-0 relative border border-slate-200/90 shadow-xs flex flex-col">
                    {/* Empty State Centered Overlay */}
                    {workstationElements.length === 0 && wallElements.length === 0 && textElements.length === 0 && (
                        <div className="absolute inset-0 flex items-center justify-center text-center p-6 pointer-events-none z-30">
                            <span className="text-slate-400 text-sm font-semibold select-none">
                                This room is empty
                            </span>
                        </div>
                    )}

                    {/* FLOATING IN-CANVAS ROOM LAYOUT TOOLBAR HUD */}
                    {canEdit && mode === 'builder' && (
                        <div className="absolute top-3 left-3 z-50 bg-white/95 backdrop-blur-md p-2 rounded-2xl shadow-md border border-slate-200/90 flex flex-wrap items-center gap-2 text-xs font-bold pointer-events-auto">
                            {/* Tool Switcher: Pointer vs Draw Wall Line */}
                            <div className="flex items-center space-x-1 bg-[#eef2f6] p-1 rounded-xl shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]">
                                <button
                                    onClick={() => setBuilderTool('select')}
                                    className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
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
                            </div>

                            {/* Wall Line Color Swatches */}
                            {builderTool === 'pen' && (
                                <div className="flex items-center space-x-1 bg-[#eef2f6] px-2 py-1 rounded-xl shadow-[inset_2px_2px_4px_#c8d3e2,inset_-2px_-2px_4px_#ffffff]">
                                    <span className="text-slate-500 text-[10px]">Color:</span>
                                    {PALETTE_COLORS.map(pc => (
                                        <button
                                            key={pc.color}
                                            onClick={() => setPenColor(pc.color)}
                                            style={{ backgroundColor: pc.color }}
                                            className={`w-4 h-4 rounded-full cursor-pointer transition-all border ${
                                                penColor === pc.color ? 'ring-2 ring-indigo-600 scale-110 border-white shadow-xs' : 'border-slate-300 opacity-80 hover:opacity-100'
                                            }`}
                                            title={pc.name}
                                        />
                                    ))}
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
                            minHeight: '480px',
                            position: 'relative',
                            cursor: builderTool === 'pen' && mode === 'builder' ? BLACK_CROSSHAIR_CURSOR : 'default',
                        }}
                        className={`w-full h-full flex-1 min-h-[480px] relative select-none bg-white ${showGridLines ? 'bg-[radial-gradient(#e2e8f0_1.5px,transparent_1.5px)] [background-size:24px_24px]' : ''}`}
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

                            {/* Live Drawing Preview Line & High-Contrast Black Endpoint Crosshair Dots */}
                            {drawingLineStart && drawingLineCurrent && (() => {
                                const isStraight = drawingLineStart.x === drawingLineCurrent.x || drawingLineStart.y === drawingLineCurrent.y;
                                return (
                                    <g>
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
                                        {/* Start point anchor */}
                                        <circle
                                            cx={drawingLineStart.x}
                                            cy={drawingLineStart.y}
                                            r="5"
                                            fill="#4f46e5"
                                            stroke="#ffffff"
                                            strokeWidth="2"
                                        />
                                        {/* High-visibility active drawing cursor endpoint */}
                                        <circle
                                            cx={drawingLineCurrent.x}
                                            cy={drawingLineCurrent.y}
                                            r="6"
                                            fill="#000000"
                                            stroke="#ffffff"
                                            strokeWidth="2.5"
                                        />
                                        <circle
                                            cx={drawingLineCurrent.x}
                                            cy={drawingLineCurrent.y}
                                            r="1.5"
                                            fill="#ffffff"
                                        />
                                    </g>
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

                        {workstationElements.map(elem => (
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
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
