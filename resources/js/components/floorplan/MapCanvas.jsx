import React, { useState, useRef, useCallback } from 'react';
import WorkstationCard from './WorkstationCard';
import { CursorIcon, PenIcon, PALETTE_COLORS } from './MapIcons';
import { getWallCoords, DEFAULT_CANVAS_WIDTH, DEFAULT_CANVAS_HEIGHT } from './utils/wallHelpers';

// High-visibility crisp black crosshair cursor with white outer border and center reticle dot
const BLACK_CROSSHAIR_CURSOR = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'%3E%3Cpath stroke='%23ffffff' stroke-width='4' stroke-linecap='round' d='M14 2v24M2 14h24'/%3E%3Cpath stroke='%23000000' stroke-width='2' stroke-linecap='round' d='M14 2v24M2 14h24'/%3E%3Ccircle cx='14' cy='14' r='2.5' fill='%23000000' stroke='%23ffffff' stroke-width='1'/%3E%3C/svg%3E") 14 14, crosshair`;

export default function MapCanvas({
    containerRef,
    canvasRef,
    currentZone,
    containerBox,
    zoomScale,
    canvasDimensions = { width: DEFAULT_CANVAS_WIDTH, height: DEFAULT_CANVAS_HEIGHT },
    handleExpandRoom,
    handleShrinkRoom,
    handleResetCanvasDimensions,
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
    selectedLineId,
    setSelectedLineId,
    hoveredLineId,
    setHoveredLineId,
    handleMouseDownWallLine,
    handleMouseDownWallHandle,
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
    const isCustomDimensions =
        canvasDimensions.width !== DEFAULT_CANVAS_WIDTH || canvasDimensions.height !== DEFAULT_CANVAS_HEIGHT;

    const canShrinkWidth = canvasDimensions.width > DEFAULT_CANVAS_WIDTH;
    const canShrinkHeight = canvasDimensions.height > DEFAULT_CANVAS_HEIGHT;

    // Edge-Proximity Mouse Detection State ('bottom' | 'right' | null)
    const [hoveredEdge, setHoveredEdge] = useState(null);
    const viewportRef = useRef(null);

    const handleViewportMouseMove = useCallback(
        (e) => {
            if (mode !== 'builder' || !canEdit || !viewportRef.current) {
                if (hoveredEdge !== null) setHoveredEdge(null);
                return;
            }

            const rect = viewportRef.current.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            if (mouseX < 0 || mouseX > rect.width || mouseY < 0 || mouseY > rect.height) {
                if (hoveredEdge !== null) setHoveredEdge(null);
                return;
            }

            const distBottom = rect.height - mouseY;
            const distRight = rect.width - mouseX;

            const minDist = Math.min(distBottom, distRight);
            const PROXIMITY_THRESHOLD = 50; // 50px activation zone from edge

            if (minDist <= PROXIMITY_THRESHOLD) {
                let target = null;
                if (distBottom === minDist) target = 'bottom';
                else if (distRight === minDist) target = 'right';

                if (hoveredEdge !== target) setHoveredEdge(target);
            } else {
                if (hoveredEdge !== null) setHoveredEdge(null);
            }
        },
        [mode, canEdit, hoveredEdge]
    );

    const handleViewportMouseLeave = useCallback(() => {
        setHoveredEdge(null);
    }, []);

    return (
        <div ref={containerRef} className="bg-white p-3.5 sm:p-4 rounded-3xl relative overflow-hidden w-full h-full flex-1 min-h-0 flex flex-col gap-2.5 shadow-sm border border-slate-200/80">
            <div className="flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${mode === 'builder' ? (builderTool === 'pen' ? 'bg-amber-500 animate-pulse' : builderTool === 'text' ? 'bg-sky-500' : 'bg-indigo-600') : 'bg-emerald-500'}`} />
                    <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                        <span>{currentZone}</span>
                    </h3>
                    {mode === 'builder' && (
                        <span className="text-[10px] font-mono text-slate-500 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-md">
                            {canvasDimensions.width} × {canvasDimensions.height} px
                        </span>
                    )}
                </div>

                {/* Bulk Selection Controls (Deselect All & Delete Group on right side of title) */}
                {canEdit && mode === 'builder' && selectedElemIds && selectedElemIds.length > 0 && (
                    <div className="flex items-center space-x-1.5 bg-slate-50 p-1 px-2 rounded-2xl border border-slate-200 animate-in fade-in">
                        <span className="text-[10px] font-black text-indigo-700 px-1">
                            {selectedElemIds.length} Selected
                        </span>

                        <button
                            onClick={() => {
                                setSelectedElemIds([]);
                                if (setSelectedLineId) setSelectedLineId(null);
                            }}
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
                /* Outer Frame Container (Fixed Boundary with Proximity Detection & Sticky Overlays) */
                <div
                    ref={viewportRef}
                    onMouseMove={handleViewportMouseMove}
                    onMouseLeave={handleViewportMouseLeave}
                    className="flex-1 w-full h-full min-h-0 rounded-2xl bg-slate-50/40 p-0 relative border border-slate-200/90 shadow-xs overflow-hidden flex flex-col"
                >
                    {/* Empty State Centered Overlay */}
                    {workstationElements.length === 0 && wallElements.length === 0 && textElements.length === 0 && (
                        <div className="absolute inset-0 flex items-center justify-center text-center p-6 pointer-events-none z-30">
                            <span className="text-slate-400 text-sm font-semibold select-none">
                                This room is empty
                            </span>
                        </div>
                    )}

                    {/* ─── 1. AUTOMATIC STICKY FLOATING ROOM LAYOUT TOOLBAR HUD (Always in view while scrolling) ─── */}
                    {canEdit && mode === 'builder' && (
                        <div className="absolute top-3 left-3 z-50 bg-white/95 backdrop-blur-md p-2 rounded-2xl shadow-md border border-slate-200/90 flex flex-wrap items-center gap-2 text-xs font-bold pointer-events-auto select-none transition-all duration-200">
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
                                    onClick={() => {
                                        setBuilderTool('pen');
                                        if (setSelectedLineId) setSelectedLineId(null);
                                    }}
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
                                    {PALETTE_COLORS.map((pc) => (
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
                                    ].map((th) => (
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

                            {/* Reset Room Dimensions Button (if expanded) */}
                            {isCustomDimensions && handleResetCanvasDimensions && (
                                <button
                                    onClick={handleResetCanvasDimensions}
                                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] font-bold cursor-pointer transition-all border border-slate-200"
                                    title="Reset room dimensions back to default 1600x1000"
                                >
                                    Reset Size
                                </button>
                            )}
                        </div>
                    )}

                    {/* ─── 2. STICKY BOTTOM & RIGHT EDGE-PROXIMITY "+" & "−" ROOM RESIZE BUTTONS ─── */}
                    {canEdit && mode === 'builder' && handleExpandRoom && (
                        <>
                            {/* Bottom Edge Buttons (+ and −) */}
                            <div
                                className={`absolute bottom-2.5 left-1/2 -translate-x-1/2 z-40 transition-all duration-200 ease-out ${
                                    hoveredEdge === 'bottom'
                                        ? 'opacity-100 scale-100 pointer-events-auto'
                                        : 'opacity-0 scale-90 pointer-events-none'
                                }`}
                            >
                                <div className="flex items-center space-x-1 bg-white/95 backdrop-blur-md p-1 px-1.5 rounded-full border border-slate-300 shadow-[0_2px_10px_rgba(0,0,0,0.12)]">
                                    {canShrinkHeight && handleShrinkRoom && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleShrinkRoom('bottom');
                                            }}
                                            className="w-6 h-6 rounded-full text-slate-600 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-all active:scale-90"
                                            title="Shrink room height (-20%)"
                                        >
                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                                            </svg>
                                        </button>
                                    )}
                                    {canShrinkHeight && handleShrinkRoom && <div className="w-px h-3.5 bg-slate-200" />}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleExpandRoom('bottom');
                                        }}
                                        className="w-6 h-6 rounded-full text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 flex items-center justify-center cursor-pointer transition-all active:scale-90"
                                        title={`Expand room height downward (+25%) (Current: ${canvasDimensions.height}px)`}
                                    >
                                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            {/* Right Edge Buttons (+ and −) */}
                            <div
                                className={`absolute right-2.5 top-1/2 -translate-y-1/2 z-40 transition-all duration-200 ease-out ${
                                    hoveredEdge === 'right'
                                        ? 'opacity-100 scale-100 pointer-events-auto'
                                        : 'opacity-0 scale-90 pointer-events-none'
                                }`}
                            >
                                <div className="flex flex-col items-center space-y-1 bg-white/95 backdrop-blur-md p-1.5 py-1 rounded-full border border-slate-300 shadow-[0_2px_10px_rgba(0,0,0,0.12)]">
                                    {canShrinkWidth && handleShrinkRoom && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleShrinkRoom('right');
                                            }}
                                            className="w-6 h-6 rounded-full text-slate-600 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-all active:scale-90"
                                            title="Shrink room width (-20%)"
                                        >
                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                                            </svg>
                                        </button>
                                    )}
                                    {canShrinkWidth && handleShrinkRoom && <div className="h-px w-3.5 bg-slate-200" />}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleExpandRoom('right');
                                        }}
                                        className="w-6 h-6 rounded-full text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 flex items-center justify-center cursor-pointer transition-all active:scale-90"
                                        title={`Expand room width toward right (+25%) (Current: ${canvasDimensions.width}px)`}
                                    >
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </>
                    )}

                    {/* ─── 3. INNER SCROLLABLE CANVAS VIEWPORT (Smooth scrolling & panning) ─── */}
                    <div className="w-full h-full flex-1 overflow-auto relative">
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
                                width: `${canvasDimensions.width * zoomScale}px`,
                                height: `${canvasDimensions.height * zoomScale}px`,
                                minWidth: `${canvasDimensions.width * zoomScale}px`,
                                minHeight: `${canvasDimensions.height * zoomScale}px`,
                                position: 'relative',
                                cursor: builderTool === 'pen' && mode === 'builder' ? BLACK_CROSSHAIR_CURSOR : 'default',
                            }}
                            className={`shrink-0 relative select-none bg-white ${
                                showGridLines
                                    ? 'bg-[radial-gradient(#cbd5e1_1.5px,transparent_1.5px)] [background-size:24px_24px] [background-position:0_0]'
                                    : ''
                            }`}
                        >
                            {/* Marquee Selection Box Overlay */}
                            {marqueeBox && (
                                <div
                                    style={{
                                        left: `${(Math.min(marqueeBox.x1, marqueeBox.x2) / canvasDimensions.width) * 100}%`,
                                        top: `${(Math.min(marqueeBox.y1, marqueeBox.y2) / canvasDimensions.height) * 100}%`,
                                        width: `${(Math.abs(marqueeBox.x2 - marqueeBox.x1) / canvasDimensions.width) * 100}%`,
                                        height: `${(Math.abs(marqueeBox.y2 - marqueeBox.y1) / canvasDimensions.height) * 100}%`,
                                    }}
                                    className="absolute bg-indigo-500/20 border-2 border-indigo-500 rounded-xl z-40 pointer-events-none"
                                />
                            )}

                            {/* ARCHITECTURAL SVG WALL LINES LAYER */}
                            <svg
                                className="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible"
                                viewBox={`0 0 ${canvasDimensions.width} ${canvasDimensions.height}`}
                                preserveAspectRatio="none"
                            >
                                {/* Render Persisted Wall Lines */}
                                {wallElements.map((wall) => {
                                    const { x1, y1, x2, y2, color, thickness } = getWallCoords(wall, canvasDimensions);
                                    const midX = (x1 + x2) / 2;
                                    const midY = (y1 + y2) / 2;

                                    const isSelected = selectedLineId === wall.id || (selectedElemIds && selectedElemIds.includes(wall.id));
                                    const isHovered = hoveredLineId === wall.id;
                                    const isPointerMode = mode === 'builder' && builderTool === 'select' && canEdit;

                                    return (
                                        <g
                                            key={wall.id}
                                            className="group"
                                            onMouseEnter={() => {
                                                if (isPointerMode && setHoveredLineId) setHoveredLineId(wall.id);
                                            }}
                                            onMouseLeave={() => {
                                                if (setHoveredLineId) setHoveredLineId(null);
                                            }}
                                        >
                                            {/* Invisible Wider Hit Area Line for Easy Grabbing & Moving */}
                                            {isPointerMode && (
                                                <line
                                                    x1={x1}
                                                    y1={y1}
                                                    x2={x2}
                                                    y2={y2}
                                                    stroke="transparent"
                                                    strokeWidth={Math.max(thickness + 18, 24)}
                                                    strokeLinecap="round"
                                                    className="wall-line-elem cursor-grab active:cursor-grabbing pointer-events-auto"
                                                    onMouseDown={(e) => handleMouseDownWallLine && handleMouseDownWallLine(e, wall)}
                                                />
                                            )}

                                            {/* Selection & Hover Aura Glow Indicator */}
                                            {(isSelected || (isHovered && isPointerMode)) && (
                                                <line
                                                    x1={x1}
                                                    y1={y1}
                                                    x2={x2}
                                                    y2={y2}
                                                    stroke={isSelected ? '#6366f1' : '#93c5fd'}
                                                    strokeWidth={thickness + (isSelected ? 6 : 4)}
                                                    strokeOpacity={isSelected ? 0.65 : 0.45}
                                                    strokeLinecap="round"
                                                    className="pointer-events-none transition-all duration-150"
                                                />
                                            )}

                                            {/* Main Visible Architectural Wall Line */}
                                            <line
                                                x1={x1}
                                                y1={y1}
                                                x2={x2}
                                                y2={y2}
                                                stroke={color}
                                                strokeWidth={thickness}
                                                strokeLinecap="round"
                                                className="pointer-events-none"
                                            />

                                            {/* Start Endpoint Handle (x1, y1) */}
                                            {isPointerMode && (isSelected || isHovered) && (
                                                <g
                                                    className="wall-handle-elem cursor-crosshair pointer-events-auto group/handle"
                                                    onMouseDown={(e) => handleMouseDownWallHandle && handleMouseDownWallHandle(e, wall, 'start')}
                                                >
                                                    {/* Expanded invisible hit target */}
                                                    <circle cx={x1} cy={y1} r="14" fill="transparent" />
                                                    {/* Outer visible ring */}
                                                    <circle
                                                        cx={x1}
                                                        cy={y1}
                                                        r={isSelected ? 7 : 6}
                                                        fill="#ffffff"
                                                        stroke={isSelected ? '#4f46e5' : '#475569'}
                                                        strokeWidth={isSelected ? 2.5 : 2}
                                                        className="transition-colors duration-150 shadow-sm group-hover/handle:stroke-indigo-600 group-hover/handle:fill-indigo-50"
                                                    />
                                                    {/* Inner center dot */}
                                                    <circle
                                                        cx={x1}
                                                        cy={y1}
                                                        r={isSelected ? 2.5 : 2}
                                                        fill={isSelected ? '#4f46e5' : '#475569'}
                                                        className="transition-colors duration-150 group-hover/handle:fill-indigo-600"
                                                    />
                                                </g>
                                            )}

                                            {/* End Endpoint Handle (x2, y2) */}
                                            {isPointerMode && (isSelected || isHovered) && (
                                                <g
                                                    className="wall-handle-elem cursor-crosshair pointer-events-auto group/handle"
                                                    onMouseDown={(e) => handleMouseDownWallHandle && handleMouseDownWallHandle(e, wall, 'end')}
                                                >
                                                    {/* Expanded invisible hit target */}
                                                    <circle cx={x2} cy={y2} r="14" fill="transparent" />
                                                    {/* Outer visible ring */}
                                                    <circle
                                                        cx={x2}
                                                        cy={y2}
                                                        r={isSelected ? 7 : 6}
                                                        fill="#ffffff"
                                                        stroke={isSelected ? '#4f46e5' : '#475569'}
                                                        strokeWidth={isSelected ? 2.5 : 2}
                                                        className="transition-colors duration-150 shadow-sm group-hover/handle:stroke-indigo-600 group-hover/handle:fill-indigo-50"
                                                    />
                                                    {/* Inner center dot */}
                                                    <circle
                                                        cx={x2}
                                                        cy={y2}
                                                        r={isSelected ? 2.5 : 2}
                                                        fill={isSelected ? '#4f46e5' : '#475569'}
                                                        className="transition-colors duration-150 group-hover/handle:fill-indigo-600"
                                                    />
                                                </g>
                                            )}

                                            {/* Eraser / Delete Badge in Builder Mode */}
                                            {canEdit && mode === 'builder' && (
                                                <g
                                                    onClick={(e) => handleDeleteBlock(wall.id, e)}
                                                    className="cursor-pointer opacity-80 hover:opacity-100 transition-opacity pointer-events-auto group/del"
                                                    title="Delete Wall Line (or select & press Delete)"
                                                >
                                                    <circle
                                                        cx={midX}
                                                        cy={midY}
                                                        r="10"
                                                        fill="#dc2626"
                                                        stroke="#ffffff"
                                                        strokeWidth="2"
                                                        className="shadow-sm transition-colors group-hover/del:fill-rose-700"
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

                                {/* Live Drawing Preview Line & High-Contrast Endpoint Crosshair Dots */}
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
                                    style={{ left: `${(activeGuideX / canvasDimensions.width) * 100}%` }}
                                >
                                    <span className="text-[8px] font-mono bg-indigo-600 text-white px-1 py-0.5 rounded absolute top-2 -translate-x-1/2">
                                        Aligned X
                                    </span>
                                </div>
                            )}
                            {activeGuideY !== null && (
                                <div
                                    className="absolute left-0 right-0 border-t-2 border-dashed border-indigo-500 z-30 pointer-events-none"
                                    style={{ top: `${(activeGuideY / canvasDimensions.height) * 100}%` }}
                                >
                                    <span className="text-[8px] font-mono bg-indigo-600 text-white px-1 py-0.5 rounded absolute left-2 -translate-y-1/2">
                                        Aligned Y
                                    </span>
                                </div>
                            )}

                            {workstationElements.map((elem) => (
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
                                    canvasDimensions={canvasDimensions}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
