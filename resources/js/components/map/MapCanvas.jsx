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
    // Auto-fit scale calculations to fit the 1600x1000 canvas in the container viewport
    const fitScaleX = (containerBox.width - 40) / 1600;
    const fitScaleY = Math.max(400, containerBox.height - 80) / 1000;
    const finalScale = Math.min(fitScaleX, fitScaleY, 1.0) * zoomScale;

    return (
        <div ref={containerRef} className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs relative overflow-hidden w-full h-[calc(100vh-210px)] min-h-[500px] flex flex-col space-y-3">
            <div className="flex items-center justify-between flex-shrink-0">
                <div className="flex items-center space-x-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${mode === 'builder' ? (builderTool === 'pen' ? 'bg-amber-500 animate-pulse' : builderTool === 'text' ? 'bg-sky-500' : 'bg-indigo-600') : 'bg-emerald-500'}`} />
                    <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                        <span>{currentZone} Floor Plan ({containerBox.width}px &times; {Math.max(400, containerBox.height - 60)}px)</span>
                        {mode === 'builder' && builderTool === 'pen' && (
                            <span className="text-[10px] bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded-full font-bold">
                                Wall Line Pen Active (Click & Drag to Draw)
                            </span>
                        )}
                        {mode === 'builder' && builderTool === 'text' && (
                            <span className="text-[10px] bg-sky-100 text-sky-800 border border-sky-300 px-2 py-0.5 rounded-full font-bold">
                                Text Box Tool Active (Click Floor to Place Label)
                            </span>
                        )}
                    </h3>
                </div>
            </div>

            {loading ? (
                <div className="flex-1 flex items-center justify-center">
                    <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
            ) : (
                /* Outer Floor Plan Frame Container (Occupies 100% of container space with zero scrollbars) */
                <div className="flex-1 w-full h-full overflow-hidden rounded-3xl border border-slate-200/90 bg-slate-50/50 p-0 relative flex items-center justify-center">
                    {/* FLOATING IN-CANVAS ROOM LAYOUT & LABEL TOOLBAR HUD */}
                    {canEdit && mode === 'builder' && (
                        <div className="absolute top-3 left-3 z-50 bg-white/95 backdrop-blur-md p-2 rounded-2xl shadow-lg border border-slate-200/90 flex flex-wrap items-center gap-2 text-xs font-bold pointer-events-auto">
                            <span className="text-indigo-700 font-black text-[11px] px-1 uppercase tracking-wider">Tools:</span>

                            {/* Tool Switcher: Pointer vs Draw Wall Line Pen vs Text Box */}
                            <div className="flex items-center space-x-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200">
                                <button
                                    onClick={() => setBuilderTool('select')}
                                    className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                                        builderTool === 'select'
                                            ? 'bg-indigo-600 text-white shadow-xs'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                                    }`}
                                >
                                    <CursorIcon className="w-3.5 h-3.5" />
                                    <span>Pointer</span>
                                </button>
                                <button
                                    onClick={() => setBuilderTool('pen')}
                                    className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                                        builderTool === 'pen'
                                            ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-400/50'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                                    }`}
                                >
                                    <PenIcon className="w-3.5 h-3.5 text-amber-500" />
                                    <span>Draw Wall Line</span>
                                </button>
                                <button
                                    onClick={() => setBuilderTool('text')}
                                    className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                                        builderTool === 'text'
                                            ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-400/50'
                                            : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                                    }`}
                                >
                                    <TextIcon className="w-3.5 h-3.5 text-sky-500" />
                                    <span>Room Text Box</span>
                                </button>
                            </div>

                            {/* Pen / Text Color Swatches */}
                            {(builderTool === 'pen' || builderTool === 'text') && (
                                <div className="flex items-center space-x-1 bg-slate-100/90 px-2 py-1 rounded-xl border border-slate-200">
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
                                <div className="flex items-center space-x-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200">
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
                                                penWidth === th.val ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-white'
                                            }`}
                                        >
                                            {th.label}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Text Box Font Size Selector */}
                            {builderTool === 'text' && (
                                <div className="flex items-center space-x-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200">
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
                                                textFontSize === fs.val ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-white'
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
                                    className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-[11px] font-bold cursor-pointer transition-all"
                                >
                                    Clear {wallElements.length} Walls
                                </button>
                            )}
                        </div>
                    )}

                    <div
                        style={{
                            width: `${1600 * finalScale}px`,
                            height: `${1000 * finalScale}px`,
                            position: 'relative',
                            overflow: 'hidden',
                        }}
                        className="rounded-3xl border border-slate-200/90 shadow-sm flex-shrink-0 bg-white"
                    >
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
                                position: 'absolute',
                                left: 0,
                                top: 0,
                                width: '1600px',
                                height: '1000px',
                                transform: `scale(${finalScale})`,
                                transformOrigin: 'top left',
                                cursor: builderTool === 'pen' && mode === 'builder' ? BLACK_PEN_CURSOR : builderTool === 'text' && mode === 'builder' ? BLACK_TEXT_CURSOR : 'default',
                            }}
                            className={showGridLines ? 'bg-[radial-gradient(#cbd5e1_1.2px,transparent_1.2px)] [background-size:24px_24px] bg-slate-50/70' : 'bg-white'}
                        >
                            {/* Marquee Selection Box Overlay */}
                            {marqueeBox && (
                                <div
                                    style={{
                                        left: `${marqueeBox.x1}px`,
                                        top: `${marqueeBox.y1}px`,
                                        width: `${marqueeBox.x2 - marqueeBox.x1}px`,
                                        height: `${marqueeBox.y2 - marqueeBox.y1}px`,
                                    }}
                                    className="absolute bg-indigo-500/20 border-2 border-indigo-500 rounded-xl z-40 pointer-events-none"
                                />
                            )}

                            {/* ARCHITECTURAL SVG WALL LINES LAYER */}
                            <svg className="absolute inset-0 w-full h-full pointer-events-none z-20">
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
                                    style={{ left: `${activeGuideX}px` }}
                                >
                                    <span className="text-[8px] font-mono bg-indigo-600 text-white px-1 py-0.5 rounded absolute top-2 -translate-x-1/2">
                                        Aligned X
                                    </span>
                                </div>
                            )}
                            {activeGuideY !== null && (
                                <div
                                    className="absolute left-0 right-0 border-t-2 border-dashed border-indigo-500 z-30 pointer-events-none"
                                    style={{ top: `${activeGuideY}px` }}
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
                                    />
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
