import React from 'react';
import floorPlanImage from '../../../images/floorplan_reference.png';

export default function BlueprintSvgCanvas({
    svgContainerRef,
    viewTab,
    isDrawingNewBox,
    handleSvgMouseMove,
    handleSvgMouseUp,
    getSvgCoordinates,
    setDrawingStart,
    setDrawingCurrent,
    setSelectedBoxId,
    filteredBoxes = [],
    selectedBoxId,
    hoveredBoxId,
    setHoveredBoxId,
    searchQuery,
    checkRoomMatchesQuery,
    getRoomMatchedItemInfo,
    getRoomComputerCount,
    setActiveSandboxZone,
    handleMouseDownBox,
    handleMouseDownResizeHandle,
    drawingStart,
    drawingCurrent,
}) {
    return (
        <div
            className="lg:col-span-3 rounded-3xl border border-slate-300/80 bg-slate-100/90 shadow-sm relative overflow-hidden flex flex-col transition-all duration-300"
            style={{ minHeight: '620px' }}
        >
            {/* SVG Viewport */}
            <div
                ref={svgContainerRef}
                onMouseMove={handleSvgMouseMove}
                onMouseUp={handleSvgMouseUp}
                onMouseDown={(e) => {
                    if (viewTab === 'edit_boxes' && isDrawingNewBox) {
                        const coords = getSvgCoordinates(e);
                        setDrawingStart(coords);
                        setDrawingCurrent(coords);
                    } else if (viewTab === 'edit_boxes') {
                        setSelectedBoxId(null);
                    }
                }}
                className="w-full h-full flex-1 flex items-center justify-center p-3 relative select-none overflow-hidden"
            >
                <svg
                    viewBox="0 0 1024 768"
                    preserveAspectRatio="xMidYMid meet"
                    className={`w-full h-full max-h-[780px] transition-all duration-150 ${
                        isDrawingNewBox ? 'cursor-crosshair' : 'cursor-default'
                    }`}
                >
                    <defs>
                        {/* Neon Glow Filter for Searched Departments */}
                        <filter id="search-neon-glow" x="-50%" y="-50%" width="200%" height="200%">
                            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur1" />
                            <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="blur2" />
                            <feMerge>
                                <feMergeNode in="blur2" />
                                <feMergeNode in="blur1" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>

                        <radialGradient id="searched-room-glow-fill" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="#818cf8" stopOpacity="0.7" />
                            <stop offset="100%" stopColor="#4338ca" stopOpacity="0.35" />
                        </radialGradient>
                    </defs>

                    {/* Base Clean Architectural PNG Blueprint Image */}
                    <image
                        href={floorPlanImage}
                        x="0"
                        y="0"
                        width="1024"
                        height="768"
                        preserveAspectRatio="xMidYMid meet"
                        opacity="0.95"
                    />

                    {/* ─── Render Transparent Room Boxes Overlay ─── */}
                    {filteredBoxes.map((box) => {
                        const isSelected = selectedBoxId === box.id;
                        const isHovered = hoveredBoxId === box.id;
                        const isSearched = checkRoomMatchesQuery(box, searchQuery);
                        const matchedInfo = getRoomMatchedItemInfo(box, searchQuery);
                        const pcCount = getRoomComputerCount(box);

                        return (
                            <g
                                key={box.id}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (viewTab === 'live') {
                                        setActiveSandboxZone(box.zoneId || box.name);
                                    } else {
                                        setSelectedBoxId(box.id);
                                    }
                                }}
                                onMouseEnter={() => setHoveredBoxId(box.id)}
                                onMouseLeave={() => setHoveredBoxId(null)}
                                onMouseDown={(e) => handleMouseDownBox(e, box)}
                                style={{ pointerEvents: 'all', cursor: viewTab === 'live' ? 'pointer' : 'move' }}
                                className={viewTab === 'live' ? 'cursor-pointer group' : 'cursor-move'}
                            >
                                {/* Neon Glow Aura Layer for Searched Department */}
                                {isSearched && (
                                    <>
                                        <rect
                                            x={box.x - 6}
                                            y={box.y - 6}
                                            width={box.w + 12}
                                            height={box.h + 12}
                                            rx="12"
                                            fill="none"
                                            stroke="#6366f1"
                                            strokeWidth="6"
                                            filter="url(#search-neon-glow)"
                                            opacity="0.9"
                                            className="animate-pulse"
                                            style={{ pointerEvents: 'none' }}
                                        />
                                        <rect
                                            x={box.x - 3}
                                            y={box.y - 3}
                                            width={box.w + 6}
                                            height={box.h + 6}
                                            rx="9"
                                            fill="none"
                                            stroke="#4f46e5"
                                            strokeWidth="3.5"
                                            strokeDasharray="8 4"
                                            className="animate-pulse"
                                            style={{ pointerEvents: 'none' }}
                                        />
                                    </>
                                )}

                                {/* Main Transparent Box Surface */}
                                <rect
                                    x={box.x}
                                    y={box.y}
                                    width={box.w}
                                    height={box.h}
                                    rx="6"
                                    fill={
                                        isSearched
                                            ? 'url(#searched-room-glow-fill)'
                                            : viewTab === 'edit_boxes'
                                                ? isSelected
                                                    ? 'rgba(99, 102, 241, 0.25)'
                                                    : isHovered
                                                        ? 'rgba(99, 102, 241, 0.18)'
                                                        : 'rgba(99, 102, 241, 0.08)'
                                                : isHovered
                                                    ? 'rgba(99, 102, 241, 0.28)'
                                                    : 'rgba(99, 102, 241, 0.06)'
                                    }
                                    stroke={
                                        isSearched
                                            ? '#3730a3'
                                            : viewTab === 'edit_boxes'
                                                ? isSelected
                                                    ? '#4f46e5'
                                                    : '#6366f1'
                                                : isHovered
                                                    ? '#4f46e5'
                                                    : 'rgba(99, 102, 241, 0.65)'
                                    }
                                    strokeWidth={isSearched ? 4 : isSelected ? 3 : isHovered ? 2.5 : 1.5}
                                    strokeDasharray={viewTab === 'edit_boxes' ? (isSelected ? 'none' : '4 3') : 'none'}
                                    style={{ pointerEvents: 'all' }}
                                    className="transition-all duration-150"
                                />

                                {/* Center Room Monogram & Name Pill */}
                                <g
                                    transform={`translate(${box.x + box.w / 2}, ${box.y + box.h / 2})`}
                                    style={{ pointerEvents: 'all' }}
                                >
                                    <rect
                                        x={-Math.min(box.w / 2 - 4, 85)}
                                        y="-12"
                                        width={Math.min(box.w - 8, 170)}
                                        height="24"
                                        rx="12"
                                        fill={isHovered && viewTab === 'live' ? '#4f46e5' : isSearched ? '#3730a3' : 'rgba(15, 23, 42, 0.85)'}
                                        stroke={isSearched ? '#c7d2fe' : 'rgba(255, 255, 255, 0.4)'}
                                        strokeWidth={isSearched ? '2.5' : '1'}
                                        style={{ pointerEvents: 'all' }}
                                        className="shadow-sm transition-all duration-150"
                                    />
                                    <text
                                        x="0"
                                        y="4"
                                        textAnchor="middle"
                                        fill="#ffffff"
                                        fontSize={box.w > 120 ? '10' : '8.5'}
                                        fontWeight="bold"
                                        fontFamily="sans-serif"
                                        style={{ pointerEvents: 'none' }}
                                    >
                                        {box.name.length > 18 ? box.name.slice(0, 16) + '...' : box.name}
                                        {pcCount > 0 ? ` (${pcCount} PCs)` : ''}
                                    </text>

                                    {/* Matched Search Detail Tag */}
                                    {matchedInfo && (
                                        <g transform="translate(0, 18)">
                                            <rect
                                                x={-Math.min(box.w / 2 - 4, 80)}
                                                y="-8"
                                                width={Math.min(box.w - 8, 160)}
                                                height="16"
                                                rx="8"
                                                fill="#4f46e5"
                                                stroke="#ffffff"
                                                strokeWidth="1"
                                                className="shadow-md"
                                            />
                                            <text
                                                x="0"
                                                y="3.5"
                                                textAnchor="middle"
                                                fill="#ffffff"
                                                fontSize="8"
                                                fontWeight="bold"
                                                fontFamily="sans-serif"
                                            >
                                                {matchedInfo.label.length > 20 ? matchedInfo.label.slice(0, 18) + '...' : matchedInfo.label}
                                            </text>
                                        </g>
                                    )}
                                </g>

                                {/* ─── Resize Handles (Shown when Box is selected in Editing Mode) ─── */}
                                {viewTab === 'edit_boxes' && isSelected && (
                                    <>
                                        {/* NW Handle */}
                                        <circle
                                            cx={box.x}
                                            cy={box.y}
                                            r="6"
                                            fill="#ffffff"
                                            stroke="#4f46e5"
                                            strokeWidth="2"
                                            className="cursor-nwse-resize"
                                            onMouseDown={(e) => handleMouseDownResizeHandle(e, box, 'nw')}
                                        />
                                        {/* NE Handle */}
                                        <circle
                                            cx={box.x + box.w}
                                            cy={box.y}
                                            r="6"
                                            fill="#ffffff"
                                            stroke="#4f46e5"
                                            strokeWidth="2"
                                            className="cursor-nesw-resize"
                                            onMouseDown={(e) => handleMouseDownResizeHandle(e, box, 'ne')}
                                        />
                                        {/* SE Handle */}
                                        <circle
                                            cx={box.x + box.w}
                                            cy={box.y + box.h}
                                            r="6"
                                            fill="#ffffff"
                                            stroke="#4f46e5"
                                            strokeWidth="2"
                                            className="cursor-nwse-resize"
                                            onMouseDown={(e) => handleMouseDownResizeHandle(e, box, 'se')}
                                        />
                                        {/* SW Handle */}
                                        <circle
                                            cx={box.x}
                                            cy={box.y + box.h}
                                            r="6"
                                            fill="#ffffff"
                                            stroke="#4f46e5"
                                            strokeWidth="2"
                                            className="cursor-nesw-resize"
                                            onMouseDown={(e) => handleMouseDownResizeHandle(e, box, 'sw')}
                                        />
                                    </>
                                )}
                            </g>
                        );
                    })}

                    {/* ─── Render Live Drawing Box Preview ─── */}
                    {isDrawingNewBox && drawingStart && drawingCurrent && (
                        <rect
                            x={Math.min(drawingStart.x, drawingCurrent.x)}
                            y={Math.min(drawingStart.y, drawingCurrent.y)}
                            width={Math.abs(drawingCurrent.x - drawingStart.x)}
                            height={Math.abs(drawingCurrent.y - drawingStart.y)}
                            fill="rgba(245, 158, 11, 0.25)"
                            stroke="#f59e0b"
                            strokeWidth="2"
                            strokeDasharray="4 4"
                        />
                    )}
                </svg>
            </div>
        </div>
    );
}
