import { useState, useEffect, useCallback, useRef } from 'react';
import api from '@/lib/api';
import {
    getWallCoords,
    buildWallPayload,
    snapPoint,
    GRID_STEP,
    CANVAS_MIN_X,
    CANVAS_MIN_Y,
    DEFAULT_CANVAS_WIDTH,
    DEFAULT_CANVAS_HEIGHT,
} from '../utils/wallHelpers';

export default function useCanvasInteractions({
    canEdit,
    mode,
    builderTool,
    currentZone,
    elements = [],
    setElements,
    workstationElements = [],
    wallElements = [],
    penColor,
    penWidth,
    drawingLineStartRef,
    setDrawingLineStart,
    setDrawingLineCurrent,
    drawingLineCurrent,
    fetchData,
    handleAddBlock,
    handleUpdateBlock,
    setSelectedBlock,
    saving,
    setSaving,
}) {
    // Zoom & Grid Alignment
    const [zoomScale, setZoomScale] = useState(1.0);
    const [snapAlignment, setSnapAlignment] = useState(true);

    // Dynamic Room Canvas Dimensions (Default: 1600x1000, Expandable by 1.25x per edge click)
    const [canvasDimensions, setCanvasDimensions] = useState(() => {
        try {
            const saved = localStorage.getItem(`ga_room_canvas_size_${currentZone}`);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed.width && parsed.height) return parsed;
            }
        } catch {}
        return { width: DEFAULT_CANVAS_WIDTH, height: DEFAULT_CANVAS_HEIGHT };
    });

    // Update canvasDimensions when switching department room zones
    useEffect(() => {
        try {
            const saved = localStorage.getItem(`ga_room_canvas_size_${currentZone}`);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed.width && parsed.height) {
                    setCanvasDimensions(parsed);
                    return;
                }
            }
        } catch {}
        setCanvasDimensions({ width: DEFAULT_CANVAS_WIDTH, height: DEFAULT_CANVAS_HEIGHT });
    }, [currentZone]);

    // Guide Lines
    const [activeGuideX, setActiveGuideX] = useState(null);
    const [activeGuideY, setActiveGuideY] = useState(null);

    // Selection & Marquee Box
    const [selectedElemIds, setSelectedElemIds] = useState([]);
    const [selectedLineId, setSelectedLineId] = useState(null);
    const [hoveredLineId, setHoveredLineId] = useState(null);
    const [marqueeBox, setMarqueeBox] = useState(null);
    const marqueeStartRef = useRef(null);
    const groupDragStartPositionsRef = useRef({});

    // Workstation Dragging
    const [draggingElemId, setDraggingElemId] = useState(null);
    const dragOffsetRef = useRef({ x: 0, y: 0 });
    const startMousePosRef = useRef({ x: 0, y: 0 });
    const wasDraggingRef = useRef(false);

    // Wall Line Dragging (Whole line vs Endpoint Handles)
    const draggingLineInfoRef = useRef(null);

    // Container & Canvas Measurement
    const containerRef = useRef(null);
    const canvasRef = useRef(null);
    const animFrameRef = useRef(null);
    const [containerBox, setContainerBox] = useState({ width: 1200, height: 700 });

    useEffect(() => {
        if (!containerRef.current) return;

        const handleResize = (entries) => {
            for (const entry of entries) {
                const { width, height } = entry.contentRect;
                if (width > 0 && height > 0) {
                    cancelAnimationFrame(animFrameRef.current);
                    animFrameRef.current = requestAnimationFrame(() => {
                        setContainerBox((prev) => {
                            if (Math.abs(prev.width - width) > 3 || Math.abs(prev.height - height) > 3) {
                                return { width: Math.round(width), height: Math.round(height) };
                            }
                            return prev;
                        });
                    });
                }
            }
        };

        const observer = new ResizeObserver(handleResize);
        observer.observe(containerRef.current);

        return () => {
            cancelAnimationFrame(animFrameRef.current);
            observer.disconnect();
        };
    }, []);

    // Clear line selection when switching modes or tools
    useEffect(() => {
        if (mode !== 'builder' || builderTool !== 'select') {
            setSelectedLineId(null);
        }
    }, [mode, builderTool]);

    // Helper: Convert element (x, y) coordinates to Percentage (0-100%)
    const getElemPercentPos = useCallback((elem) => {
        const maxX = canvasDimensions.width - 20;
        const maxY = canvasDimensions.height - 20;
        return {
            left: Math.min(maxX, Math.max(CANVAS_MIN_X, elem.x)),
            top: Math.min(maxY, Math.max(CANVAS_MIN_Y, elem.y)),
        };
    }, [canvasDimensions]);

    // Helper: Calculate mouse coordinates as Pixels relative to dynamic virtual canvas space
    const getCanvasMousePct = useCallback((e) => {
        if (!canvasRef.current) return { x: canvasDimensions.width / 2, y: canvasDimensions.height / 2 };
        const rect = canvasRef.current.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        const rawX = (clickX / rect.width) * canvasDimensions.width;
        const rawY = (clickY / rect.height) * canvasDimensions.height;
        const maxX = canvasDimensions.width - 20;
        const maxY = canvasDimensions.height - 20;

        return {
            x: Number(Math.min(maxX, Math.max(CANVAS_MIN_X, rawX)).toFixed(1)),
            y: Number(Math.min(maxY, Math.max(CANVAS_MIN_Y, rawY)).toFixed(1)),
        };
    }, [canvasDimensions]);

    // Smart Snap & Magnetic Alignment Calculation (Using 24px grid system)
    const getSnappedPosition = useCallback(
        (rawX, rawY, currentId = null) => {
            if (!snapAlignment) return { x: Math.round(rawX), y: Math.round(rawY), alignX: null, alignY: null };

            const SNAP_THRESHOLD = 12;
            const STEP_SIZE_X = GRID_STEP;
            const STEP_SIZE_Y = GRID_STEP;

            let snappedX = Math.round(rawX / STEP_SIZE_X) * STEP_SIZE_X;
            let snappedY = Math.round(rawY / STEP_SIZE_Y) * STEP_SIZE_Y;
            let guideX = null;
            let guideY = null;

            for (const other of workstationElements) {
                if (other.id === currentId || selectedElemIds.includes(other.id)) continue;
                const otherPos = getElemPercentPos(other);

                if (Math.abs(rawX - otherPos.left) < SNAP_THRESHOLD) {
                    snappedX = otherPos.left;
                    guideX = otherPos.left;
                }
                if (Math.abs(rawY - otherPos.top) < SNAP_THRESHOLD) {
                    snappedY = otherPos.top;
                    guideY = otherPos.top;
                }
            }

            return {
                x: Math.round(snappedX),
                y: Math.round(snappedY),
                alignX: guideX,
                alignY: guideY,
            };
        },
        [snapAlignment, workstationElements, selectedElemIds, getElemPercentPos]
    );

    // ─── Room Expansion by 1.25x Multiplier Handler ───
    const handleExpandRoom = useCallback(
        (direction) => {
            if (!canEdit) return;

            let newWidth = canvasDimensions.width;
            let newHeight = canvasDimensions.height;
            let addedWidth = 0;
            let addedHeight = 0;

            const rawAddW = Math.round(canvasDimensions.width * 0.25);
            const rawAddH = Math.round(canvasDimensions.height * 0.25);
            const gridAddW = Math.max(GRID_STEP, Math.round(rawAddW / GRID_STEP) * GRID_STEP);
            const gridAddH = Math.max(GRID_STEP, Math.round(rawAddH / GRID_STEP) * GRID_STEP);

            if (direction === 'right') {
                newWidth = canvasDimensions.width + gridAddW;
            } else if (direction === 'bottom') {
                newHeight = canvasDimensions.height + gridAddH;
            } else if (direction === 'left') {
                newWidth = canvasDimensions.width + gridAddW;
                addedWidth = gridAddW;
            } else if (direction === 'top') {
                newHeight = canvasDimensions.height + gridAddH;
                addedHeight = gridAddH;
            }

            const updatedDimensions = { width: newWidth, height: newHeight };
            setCanvasDimensions(updatedDimensions);
            try {
                localStorage.setItem(`ga_room_canvas_size_${currentZone}`, JSON.stringify(updatedDimensions));
            } catch (err) {
                console.error('Failed to save room canvas dimensions:', err);
            }

            // If expanding left or top, shift all existing room elements so they maintain their exact real-world positions
            if (addedWidth > 0 || addedHeight > 0) {
                setElements((prev) => {
                    const shifted = prev.map((el) => {
                        if (el.type === 'wall' || el.type === 'line') {
                            const coords = getWallCoords(el, updatedDimensions);
                            const payload = buildWallPayload(
                                coords.x1 + addedWidth,
                                coords.y1 + addedHeight,
                                coords.x2 + addedWidth,
                                coords.y2 + addedHeight,
                                coords.color,
                                coords.thickness,
                                currentZone,
                                updatedDimensions
                            );
                            return { ...el, ...payload };
                        }
                        return {
                            ...el,
                            x: Math.round(el.x + addedWidth),
                            y: Math.round(el.y + addedHeight),
                        };
                    });

                    // Persist shifted elements to backend API
                    Promise.all(
                        shifted.map((el) => {
                            if (el.type === 'wall' || el.type === 'line') {
                                const coords = getWallCoords(el, updatedDimensions);
                                const payload = buildWallPayload(
                                    coords.x1,
                                    coords.y1,
                                    coords.x2,
                                    coords.y2,
                                    coords.color,
                                    coords.thickness,
                                    currentZone,
                                    updatedDimensions
                                );
                                return api.put(`/api/floor-plan-elements/${el.id}`, payload);
                            }
                            return api.put(`/api/floor-plan-elements/${el.id}`, {
                                x: Math.round(el.x),
                                y: Math.round(el.y),
                                zone: currentZone,
                            });
                        })
                    ).catch((err) => console.error('Failed to persist shifted elements after expansion:', err));

                    return shifted;
                });
            }
        },
        [canEdit, canvasDimensions, currentZone, setElements]
    );

    // ─── Room Contraction / Shrink Handler (Directional Reduction) ───
    const handleShrinkRoom = useCallback(
        (direction) => {
            if (!canEdit) return;

            let newWidth = canvasDimensions.width;
            let newHeight = canvasDimensions.height;
            let shiftLeft = 0;
            let shiftTop = 0;

            const rawSubW = Math.round(canvasDimensions.width * 0.2);
            const rawSubH = Math.round(canvasDimensions.height * 0.2);
            const gridSubW = Math.max(GRID_STEP, Math.round(rawSubW / GRID_STEP) * GRID_STEP);
            const gridSubH = Math.max(GRID_STEP, Math.round(rawSubH / GRID_STEP) * GRID_STEP);

            // Compute current bounding box of all elements to prevent clipping
            let minX = Infinity;
            let minY = Infinity;
            let maxX = 0;
            let maxY = 0;

            elements.forEach((el) => {
                if (el.type === 'wall' || el.type === 'line') {
                    const coords = getWallCoords(el, canvasDimensions);
                    minX = Math.min(minX, coords.x1, coords.x2);
                    minY = Math.min(minY, coords.y1, coords.y2);
                    maxX = Math.max(maxX, coords.x1, coords.x2);
                    maxY = Math.max(maxY, coords.y1, coords.y2);
                } else {
                    const w = el.width || 80;
                    const h = el.height || 60;
                    minX = Math.min(minX, el.x);
                    minY = Math.min(minY, el.y);
                    maxX = Math.max(maxX, el.x + w);
                    maxY = Math.max(maxY, el.y + h);
                }
            });

            const PADDING = 48; // minimum buffer around elements

            if (direction === 'right') {
                const targetW = canvasDimensions.width - gridSubW;
                const minAllowedW = maxX > 0 ? Math.max(DEFAULT_CANVAS_WIDTH, Math.ceil((maxX + PADDING) / GRID_STEP) * GRID_STEP) : DEFAULT_CANVAS_WIDTH;
                newWidth = Math.max(minAllowedW, targetW);
                if (newWidth >= canvasDimensions.width) return;
            } else if (direction === 'bottom') {
                const targetH = canvasDimensions.height - gridSubH;
                const minAllowedH = maxY > 0 ? Math.max(DEFAULT_CANVAS_HEIGHT, Math.ceil((maxY + PADDING) / GRID_STEP) * GRID_STEP) : DEFAULT_CANVAS_HEIGHT;
                newHeight = Math.max(minAllowedH, targetH);
                if (newHeight >= canvasDimensions.height) return;
            } else if (direction === 'left') {
                const targetW = canvasDimensions.width - gridSubW;
                if (minX !== Infinity && minX < gridSubW + PADDING) {
                    shiftLeft = Math.max(0, Math.floor((minX - PADDING) / GRID_STEP) * GRID_STEP);
                } else {
                    shiftLeft = gridSubW;
                }
                newWidth = Math.max(DEFAULT_CANVAS_WIDTH, canvasDimensions.width - shiftLeft);
                if (shiftLeft <= 0 || newWidth >= canvasDimensions.width) return;
            } else if (direction === 'top') {
                const targetH = canvasDimensions.height - gridSubH;
                if (minY !== Infinity && minY < gridSubH + PADDING) {
                    shiftTop = Math.max(0, Math.floor((minY - PADDING) / GRID_STEP) * GRID_STEP);
                } else {
                    shiftTop = gridSubH;
                }
                newHeight = Math.max(DEFAULT_CANVAS_HEIGHT, canvasDimensions.height - shiftTop);
                if (shiftTop <= 0 || newHeight >= canvasDimensions.height) return;
            }

            const updatedDimensions = { width: newWidth, height: newHeight };
            setCanvasDimensions(updatedDimensions);
            try {
                localStorage.setItem(`ga_room_canvas_size_${currentZone}`, JSON.stringify(updatedDimensions));
            } catch (err) {
                console.error('Failed to save room canvas dimensions:', err);
            }

            // If shrinking from left or top, shift elements left/up
            if (shiftLeft > 0 || shiftTop > 0) {
                setElements((prev) => {
                    const shifted = prev.map((el) => {
                        if (el.type === 'wall' || el.type === 'line') {
                            const coords = getWallCoords(el, updatedDimensions);
                            const payload = buildWallPayload(
                                Math.max(0, coords.x1 - shiftLeft),
                                Math.max(0, coords.y1 - shiftTop),
                                Math.max(0, coords.x2 - shiftLeft),
                                Math.max(0, coords.y2 - shiftTop),
                                coords.color,
                                coords.thickness,
                                currentZone,
                                updatedDimensions
                            );
                            return { ...el, ...payload };
                        }
                        return {
                            ...el,
                            x: Math.max(0, Math.round(el.x - shiftLeft)),
                            y: Math.max(0, Math.round(el.y - shiftTop)),
                        };
                    });

                    // Persist shifted elements to backend API
                    Promise.all(
                        shifted.map((el) => {
                            if (el.type === 'wall' || el.type === 'line') {
                                const coords = getWallCoords(el, updatedDimensions);
                                const payload = buildWallPayload(
                                    coords.x1,
                                    coords.y1,
                                    coords.x2,
                                    coords.y2,
                                    coords.color,
                                    coords.thickness,
                                    currentZone,
                                    updatedDimensions
                                );
                                return api.put(`/api/floor-plan-elements/${el.id}`, payload);
                            }
                            return api.put(`/api/floor-plan-elements/${el.id}`, {
                                x: Math.round(el.x),
                                y: Math.round(el.y),
                                zone: currentZone,
                            });
                        })
                    ).catch((err) => console.error('Failed to persist shifted elements after shrink:', err));

                    return shifted;
                });
            }
        },
        [canEdit, canvasDimensions, elements, currentZone, setElements]
    );

    // Reset Canvas Dimensions to Default 1600x1000
    const handleResetCanvasDimensions = useCallback(() => {
        const defaultDim = { width: DEFAULT_CANVAS_WIDTH, height: DEFAULT_CANVAS_HEIGHT };
        setCanvasDimensions(defaultDim);
        try {
            localStorage.setItem(`ga_room_canvas_size_${currentZone}`, JSON.stringify(defaultDim));
        } catch {}
    }, [currentZone]);

    // Freeform Canvas Double Click Handler
    const handleFreeformCanvasDoubleClick = (e) => {
        if (mode !== 'builder' || !canEdit || !canvasRef.current || saving) {
            return;
        }

        if (builderTool === 'pen') return;

        if (e.target.closest && (e.target.closest('.workstation-card-elem') || e.target.closest('.wall-line-elem'))) {
            return;
        }

        const mousePct = getCanvasMousePct(e);
        const snapped = getSnappedPosition(mousePct.x, mousePct.y);
        handleAddBlock('table', snapped.x, snapped.y);
    };

    // Freeform Canvas Single Click Handler
    const handleFreeformCanvasClick = (e) => {
        if (mode !== 'builder' || !canEdit || !canvasRef.current || wasDraggingRef.current || saving) {
            wasDraggingRef.current = false;
            return;
        }
    };

    // Canvas Mouse Down
    const handleCanvasMouseDown = (e) => {
        if (mode !== 'builder' || !canEdit) return;

        if (builderTool === 'pen') {
            e.preventDefault();
            e.stopPropagation();
            const pt = getCanvasMousePct(e);
            drawingLineStartRef.current = pt;
            setDrawingLineStart(pt);
            setDrawingLineCurrent(pt);
            return;
        }

        if (
            builderTool === 'select' &&
            (!e.target.closest ||
                (!e.target.closest('.workstation-card-elem') &&
                    !e.target.closest('.wall-line-elem') &&
                    !e.target.closest('.wall-handle-elem')))
        ) {
            setSelectedLineId(null);
            const pt = getCanvasMousePct(e);
            marqueeStartRef.current = pt;
            setMarqueeBox({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
            if (!e.shiftKey) {
                setSelectedElemIds([]);
            }
        }
    };

    // Mouse Down on Wall Line Body (Initiates whole-line drag)
    const handleMouseDownWallLine = (e, wall) => {
        if (!canEdit || mode !== 'builder' || builderTool !== 'select') return;
        e.preventDefault();
        e.stopPropagation();
        wasDraggingRef.current = false;
        setSelectedLineId(wall.id);

        if (!e.shiftKey) {
            setSelectedElemIds([wall.id]);
        } else {
            setSelectedElemIds((prev) => (prev.includes(wall.id) ? prev : [...prev, wall.id]));
        }

        const pt = getCanvasMousePct(e);
        const coords = getWallCoords(wall, canvasDimensions);
        draggingLineInfoRef.current = {
            id: wall.id,
            type: 'whole',
            startMouse: pt,
            initialCoords: coords,
            hasMoved: false,
        };
    };

    // Mouse Down on Wall Endpoint Handle (Initiates endpoint handle drag)
    const handleMouseDownWallHandle = (e, wall, handleType) => {
        if (!canEdit || mode !== 'builder' || builderTool !== 'select') return;
        e.preventDefault();
        e.stopPropagation();
        wasDraggingRef.current = false;
        setSelectedLineId(wall.id);

        const pt = getCanvasMousePct(e);
        const coords = getWallCoords(wall, canvasDimensions);
        const anchor =
            handleType === 'start'
                ? { x: coords.x2, y: coords.y2 }
                : { x: coords.x1, y: coords.y1 };

        draggingLineInfoRef.current = {
            id: wall.id,
            type: handleType,
            startMouse: pt,
            anchor,
            initialCoords: coords,
            hasMoved: false,
        };
    };

    // Canvas Mouse Move (during active pen drawing or marquee)
    const handleCanvasMouseMove = (e) => {
        if (drawingLineStartRef.current) {
            const pt = getCanvasMousePct(e);
            const start = drawingLineStartRef.current;

            const snapped = snapPoint({
                rawX: pt.x,
                rawY: pt.y,
                anchor: start,
                wallElements,
                snapToGrid: snapAlignment,
                maxBounds: canvasDimensions,
            });

            setActiveGuideX(snapped.guideX);
            setActiveGuideY(snapped.guideY);
            setDrawingLineCurrent({ x: snapped.x, y: snapped.y });
            return;
        }

        if (marqueeStartRef.current) {
            const pt = getCanvasMousePct(e);
            setMarqueeBox({
                x1: Math.min(marqueeStartRef.current.x, pt.x),
                y1: Math.min(marqueeStartRef.current.y, pt.y),
                x2: Math.max(marqueeStartRef.current.x, pt.x),
                y2: Math.max(marqueeStartRef.current.y, pt.y),
            });
        }
    };

    // Canvas Mouse Up (Pen finish or Marquee finish)
    const handleCanvasMouseUp = async (e) => {
        if (drawingLineStartRef.current) {
            const start = drawingLineStartRef.current;
            drawingLineStartRef.current = null;
            const current = drawingLineCurrent;
            setDrawingLineStart(null);
            setDrawingLineCurrent(null);
            setActiveGuideX(null);
            setActiveGuideY(null);

            if (!current) return;
            const dx = current.x - start.x;
            const dy = current.y - start.y;
            if (Math.hypot(dx, dy) < 2.0) return;

            const payload = buildWallPayload(
                start.x,
                start.y,
                current.x,
                current.y,
                penColor,
                penWidth,
                currentZone,
                canvasDimensions
            );

            if (setSaving) setSaving(true);
            try {
                const res = await api.post('/api/floor-plan-elements', payload);
                if (res?.data?.id) {
                    setSelectedLineId(res.data.id);
                }
                if (fetchData) await fetchData(false);
            } catch (err) {
                console.error('Failed to save drawn wall line:', err);
            } finally {
                if (setSaving) setSaving(false);
            }
            return;
        }

        if (marqueeStartRef.current && marqueeBox) {
            const minX = marqueeBox.x1;
            const maxX = marqueeBox.x2;
            const minY = marqueeBox.y1;
            const maxY = marqueeBox.y2;

            const enclosedWorkstations = workstationElements
                .filter((el) => {
                    const pos = getElemPercentPos(el);
                    return pos.left >= minX && pos.left <= maxX && pos.top >= minY && pos.top <= maxY;
                })
                .map((el) => el.id);

            const enclosedWalls = wallElements
                .filter((wall) => {
                    const coords = getWallCoords(wall, canvasDimensions);
                    const wMinX = Math.min(coords.x1, coords.x2);
                    const wMaxX = Math.max(coords.x1, coords.x2);
                    const wMinY = Math.min(coords.y1, coords.y2);
                    const wMaxY = Math.max(coords.y1, coords.y2);
                    return wMinX >= minX && wMaxX <= maxX && wMinY >= minY && wMaxY <= maxY;
                })
                .map((w) => w.id);

            const enclosed = Array.from(new Set([...enclosedWorkstations, ...enclosedWalls]));
            if (enclosed.length > 0) {
                setSelectedElemIds((prev) => Array.from(new Set([...prev, ...enclosed])));
                if (enclosedWalls.length === 1 && enclosedWorkstations.length === 0) {
                    setSelectedLineId(enclosedWalls[0]);
                }
            }

            marqueeStartRef.current = null;
            setMarqueeBox(null);
        }
    };

    // Single Click Handler for Workstation Unit (Opens Inspector Modal)
    const handleWorkstationClick = (e, elem) => {
        e.stopPropagation();
        if (wasDraggingRef.current) {
            wasDraggingRef.current = false;
            return;
        }
        if (setSelectedBlock) setSelectedBlock(elem);
    };

    // Mouse Pointer Dragging for Free-Form Canvas Workstation Blocks
    const handleMouseDownBlock = (e, elem) => {
        if (!canEdit || !canvasRef.current || mode !== 'builder' || builderTool === 'pen') return;
        e.stopPropagation();
        setSelectedLineId(null);
        setDraggingElemId(elem.id);
        wasDraggingRef.current = false;
        startMousePosRef.current = { x: e.clientX, y: e.clientY };

        const rect = canvasRef.current.getBoundingClientRect();
        const pos = getElemPercentPos(elem);
        const currentElemXPx = (pos.left / canvasDimensions.width) * rect.width;
        const currentElemYPx = (pos.top / canvasDimensions.height) * rect.height;

        dragOffsetRef.current = {
            x: e.clientX - rect.left - currentElemXPx,
            y: e.clientY - rect.top - currentElemYPx,
        };

        const isGroupMove = selectedElemIds.includes(elem.id) && selectedElemIds.length > 1;
        if (isGroupMove) {
            const initialMap = {};
            elements
                .filter((el) => selectedElemIds.includes(el.id))
                .forEach((el) => {
                    initialMap[el.id] = { x: el.x, y: el.y };
                });
            groupDragStartPositionsRef.current = initialMap;
        } else if (!e.shiftKey) {
            setSelectedElemIds([elem.id]);
            groupDragStartPositionsRef.current = { [elem.id]: { x: elem.x, y: elem.y } };
        }
    };

    // Global Mouse Move & Mouse Up Listeners
    useEffect(() => {
        const handleGlobalMouseMove = (e) => {
            if (drawingLineStartRef.current || marqueeStartRef.current) {
                handleCanvasMouseMove(e);
                return;
            }

            const canvasMaxX = canvasDimensions.width - 20;
            const canvasMaxY = canvasDimensions.height - 20;

            // ─── 1. Handling Wall Line Dragging (Whole or Endpoint) ───
            if (draggingLineInfoRef.current && canvasRef.current) {
                const info = draggingLineInfoRef.current;
                const pt = getCanvasMousePct(e);

                if (Math.hypot(pt.x - info.startMouse.x, pt.y - info.startMouse.y) > 3) {
                    info.hasMoved = true;
                    wasDraggingRef.current = true;
                }

                if (info.type === 'whole') {
                    const deltaX = pt.x - info.startMouse.x;
                    const deltaY = pt.y - info.startMouse.y;

                    let snappedDeltaX = deltaX;
                    let snappedDeltaY = deltaY;
                    let guideX = null;
                    let guideY = null;

                    if (snapAlignment) {
                        snappedDeltaX = Math.round(deltaX / GRID_STEP) * GRID_STEP;
                        snappedDeltaY = Math.round(deltaY / GRID_STEP) * GRID_STEP;

                        const rawX1 = info.initialCoords.x1 + deltaX;
                        const rawY1 = info.initialCoords.y1 + deltaY;
                        const rawX2 = info.initialCoords.x2 + deltaX;
                        const rawY2 = info.initialCoords.y2 + deltaY;

                        for (const other of wallElements) {
                            if (other.id === info.id) continue;
                            const oc = getWallCoords(other, canvasDimensions);
                            if (Math.abs(rawX1 - oc.x1) < 12) {
                                snappedDeltaX = oc.x1 - info.initialCoords.x1;
                                guideX = oc.x1;
                                break;
                            }
                            if (Math.abs(rawX2 - oc.x2) < 12) {
                                snappedDeltaX = oc.x2 - info.initialCoords.x2;
                                guideX = oc.x2;
                                break;
                            }
                        }

                        for (const other of wallElements) {
                            if (other.id === info.id) continue;
                            const oc = getWallCoords(other, canvasDimensions);
                            if (Math.abs(rawY1 - oc.y1) < 12) {
                                snappedDeltaY = oc.y1 - info.initialCoords.y1;
                                guideY = oc.y1;
                                break;
                            }
                            if (Math.abs(rawY2 - oc.y2) < 12) {
                                snappedDeltaY = oc.y2 - info.initialCoords.y2;
                                guideY = oc.y2;
                                break;
                            }
                        }
                    }

                    setActiveGuideX(guideX);
                    setActiveGuideY(guideY);

                    let newX1 = info.initialCoords.x1 + snappedDeltaX;
                    let newY1 = info.initialCoords.y1 + snappedDeltaY;
                    let newX2 = info.initialCoords.x2 + snappedDeltaX;
                    let newY2 = info.initialCoords.y2 + snappedDeltaY;

                    // Ensure within dynamic canvas boundaries
                    const minX = Math.min(newX1, newX2);
                    const maxX = Math.max(newX1, newX2);
                    const minY = Math.min(newY1, newY2);
                    const maxY = Math.max(newY1, newY2);

                    if (minX < CANVAS_MIN_X) {
                        const shift = CANVAS_MIN_X - minX;
                        newX1 += shift;
                        newX2 += shift;
                    }
                    if (maxX > canvasMaxX) {
                        const shift = maxX - canvasMaxX;
                        newX1 -= shift;
                        newX2 -= shift;
                    }
                    if (minY < CANVAS_MIN_Y) {
                        const shift = CANVAS_MIN_Y - minY;
                        newY1 += shift;
                        newY2 += shift;
                    }
                    if (maxY > canvasMaxY) {
                        const shift = maxY - canvasMaxY;
                        newY1 -= shift;
                        newY2 -= shift;
                    }

                    const payload = buildWallPayload(
                        newX1,
                        newY1,
                        newX2,
                        newY2,
                        info.initialCoords.color,
                        info.initialCoords.thickness,
                        currentZone,
                        canvasDimensions
                    );

                    setElements((prev) =>
                        prev.map((el) => (el.id === info.id ? { ...el, ...payload } : el))
                    );
                    return;
                }

                if (info.type === 'start') {
                    const snapped = snapPoint({
                        rawX: pt.x,
                        rawY: pt.y,
                        anchor: info.anchor,
                        wallElements,
                        excludeWallId: info.id,
                        snapToGrid: snapAlignment,
                        maxBounds: canvasDimensions,
                    });

                    setActiveGuideX(snapped.guideX);
                    setActiveGuideY(snapped.guideY);

                    const payload = buildWallPayload(
                        snapped.x,
                        snapped.y,
                        info.anchor.x,
                        info.anchor.y,
                        info.initialCoords.color,
                        info.initialCoords.thickness,
                        currentZone,
                        canvasDimensions
                    );

                    setElements((prev) =>
                        prev.map((el) => (el.id === info.id ? { ...el, ...payload } : el))
                    );
                    return;
                }

                if (info.type === 'end') {
                    const snapped = snapPoint({
                        rawX: pt.x,
                        rawY: pt.y,
                        anchor: info.anchor,
                        wallElements,
                        excludeWallId: info.id,
                        snapToGrid: snapAlignment,
                        maxBounds: canvasDimensions,
                    });

                    setActiveGuideX(snapped.guideX);
                    setActiveGuideY(snapped.guideY);

                    const payload = buildWallPayload(
                        info.anchor.x,
                        info.anchor.y,
                        snapped.x,
                        snapped.y,
                        info.initialCoords.color,
                        info.initialCoords.thickness,
                        currentZone,
                        canvasDimensions
                    );

                    setElements((prev) =>
                        prev.map((el) => (el.id === info.id ? { ...el, ...payload } : el))
                    );
                    return;
                }
            }

            // ─── 2. Handling Workstation Dragging ───
            if (!draggingElemId || !canvasRef.current) return;

            const dxPx = Math.abs(e.clientX - startMousePosRef.current.x);
            const dyPx = Math.abs(e.clientY - startMousePosRef.current.y);
            if (dxPx > 4 || dyPx > 4) {
                wasDraggingRef.current = true;
            }

            const rect = canvasRef.current.getBoundingClientRect();
            const mouseX = e.clientX - rect.left - dragOffsetRef.current.x;
            const mouseY = e.clientY - rect.top - dragOffsetRef.current.y;

            const rawX = (mouseX / rect.width) * canvasDimensions.width;
            const rawY = (mouseY / rect.height) * canvasDimensions.height;

            const isGroupMove = selectedElemIds.includes(draggingElemId) && selectedElemIds.length > 1;

            if (isGroupMove) {
                const primaryInitial = groupDragStartPositionsRef.current[draggingElemId];
                if (!primaryInitial) return;

                const deltaX = rawX - primaryInitial.x;
                const deltaY = rawY - primaryInitial.y;

                setElements((prev) =>
                    prev.map((el) => {
                        if (selectedElemIds.includes(el.id) && groupDragStartPositionsRef.current[el.id]) {
                            const init = groupDragStartPositionsRef.current[el.id];
                            return {
                                ...el,
                                x: Math.min(canvasMaxX, Math.max(CANVAS_MIN_X, Number((init.x + deltaX).toFixed(1)))),
                                y: Math.min(canvasMaxY, Math.max(CANVAS_MIN_Y, Number((init.y + deltaY).toFixed(1)))),
                            };
                        }
                        return el;
                    })
                );
            } else {
                const snapped = getSnappedPosition(rawX, rawY, draggingElemId);
                setActiveGuideX(snapped.alignX);
                setActiveGuideY(snapped.alignY);
                setElements((prev) =>
                    prev.map((el) => (el.id === draggingElemId ? { ...el, x: snapped.x, y: snapped.y } : el))
                );
            }
        };

        const handleGlobalMouseUp = (e) => {
            if (drawingLineStartRef.current || marqueeStartRef.current) {
                handleCanvasMouseUp(e);
                return;
            }

            // ─── Finish Wall Line Dragging ───
            if (draggingLineInfoRef.current) {
                const info = draggingLineInfoRef.current;
                draggingLineInfoRef.current = null;
                setActiveGuideX(null);
                setActiveGuideY(null);

                if (info.hasMoved) {
                    const currentWall = elements.find((el) => el.id === info.id);
                    if (currentWall) {
                        const coords = getWallCoords(currentWall, canvasDimensions);
                        const payload = buildWallPayload(
                            coords.x1,
                            coords.y1,
                            coords.x2,
                            coords.y2,
                            coords.color,
                            coords.thickness,
                            currentZone,
                            canvasDimensions
                        );
                        api.put(`/api/floor-plan-elements/${info.id}`, payload).catch((err) =>
                            console.error('Failed to update wall line position:', err)
                        );
                    }
                }
                return;
            }

            // ─── Finish Workstation Dragging ───
            if (!draggingElemId) return;
            const isGroupMove = selectedElemIds.includes(draggingElemId) && selectedElemIds.length > 1;
            const targetIds = isGroupMove ? selectedElemIds : [draggingElemId];

            setDraggingElemId(null);
            setActiveGuideX(null);
            setActiveGuideY(null);

            if (wasDraggingRef.current) {
                const movedElements = elements.filter((el) => targetIds.includes(el.id));
                Promise.all(
                    movedElements.map((el) =>
                        api.put(`/api/floor-plan-elements/${el.id}`, {
                            x: Math.round(el.x),
                            y: Math.round(el.y),
                            zone: currentZone,
                        })
                    )
                ).catch((err) => console.error('Failed to update element position:', err));
            }
        };

        window.addEventListener('mousemove', handleGlobalMouseMove);
        window.addEventListener('mouseup', handleGlobalMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleGlobalMouseMove);
            window.removeEventListener('mouseup', handleGlobalMouseUp);
        };
    }, [
        draggingElemId,
        elements,
        selectedElemIds,
        getSnappedPosition,
        currentZone,
        setElements,
        getCanvasMousePct,
        snapAlignment,
        wallElements,
        canvasDimensions,
    ]);

    // Keyboard Shortcuts for Wall Line Manipulation & Deletion
    useEffect(() => {
        if (!canEdit || mode !== 'builder') return;

        const handleKeyDown = async (e) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

            const canvasMaxX = canvasDimensions.width - 20;
            const canvasMaxY = canvasDimensions.height - 20;

            // Delete selected line or selected elements
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (selectedLineId) {
                    e.preventDefault();
                    const lineIdToDelete = selectedLineId;
                    try {
                        await api.delete(`/api/floor-plan-elements/${lineIdToDelete}`);
                        setElements((prev) => prev.filter((el) => el.id !== lineIdToDelete));
                        setSelectedElemIds((prev) => prev.filter((id) => id !== lineIdToDelete));
                        setSelectedLineId(null);
                    } catch (err) {
                        console.error('Failed to delete wall line via keyboard:', err);
                    }
                }
            }

            // Deselect on Escape
            if (e.key === 'Escape') {
                setSelectedLineId(null);
                setSelectedElemIds([]);
            }

            // Arrow key nudging for selected wall line
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedLineId) {
                e.preventDefault();
                const step = e.shiftKey ? 4 : GRID_STEP;
                let dx = 0;
                let dy = 0;
                if (e.key === 'ArrowLeft') dx = -step;
                if (e.key === 'ArrowRight') dx = step;
                if (e.key === 'ArrowUp') dy = -step;
                if (e.key === 'ArrowDown') dy = step;

                const wall = elements.find((el) => el.id === selectedLineId);
                if (!wall) return;
                const coords = getWallCoords(wall, canvasDimensions);
                const newX1 = Math.min(canvasMaxX, Math.max(CANVAS_MIN_X, coords.x1 + dx));
                const newY1 = Math.min(canvasMaxY, Math.max(CANVAS_MIN_Y, coords.y1 + dy));
                const newX2 = Math.min(canvasMaxX, Math.max(CANVAS_MIN_X, coords.x2 + dx));
                const newY2 = Math.min(canvasMaxY, Math.max(CANVAS_MIN_Y, coords.y2 + dy));

                const payload = buildWallPayload(
                    newX1,
                    newY1,
                    newX2,
                    newY2,
                    coords.color,
                    coords.thickness,
                    currentZone,
                    canvasDimensions
                );

                setElements((prev) =>
                    prev.map((el) => (el.id === selectedLineId ? { ...el, ...payload } : el))
                );

                api.put(`/api/floor-plan-elements/${selectedLineId}`, payload).catch((err) =>
                    console.error('Failed to nudge wall line:', err)
                );
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [canEdit, mode, selectedLineId, elements, currentZone, setElements, setSelectedElemIds, canvasDimensions]);

    // HTML5 Drag and Drop Handlers for Freeform Canvas
    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
    };

    const handleDropOnFreeformCanvas = (e) => {
        e.preventDefault();
        if (!canvasRef.current || builderTool === 'pen') return;
        try {
            const raw = e.dataTransfer.getData('application/json');
            if (!raw) return;
            const data = JSON.parse(raw);
            const mousePct = getCanvasMousePct(e);
            const snapped = getSnappedPosition(mousePct.x, mousePct.y, data.id || null);

            if (data.kind === 'new_block') {
                handleAddBlock('table', snapped.x, snapped.y);
            } else if (data.kind === 'move_block') {
                handleUpdateBlock(data.id, { x: Math.round(snapped.x), y: Math.round(snapped.y) });
            }
        } catch (err) {
            console.error('Freeform drop error:', err);
        }
    };

    return {
        zoomScale,
        setZoomScale,
        canvasDimensions,
        setCanvasDimensions,
        handleExpandRoom,
        handleShrinkRoom,
        handleResetCanvasDimensions,
        snapAlignment,
        setSnapAlignment,
        activeGuideX,
        activeGuideY,
        selectedElemIds,
        setSelectedElemIds,
        selectedLineId,
        setSelectedLineId,
        hoveredLineId,
        setHoveredLineId,
        marqueeBox,
        draggingElemId,
        containerRef,
        canvasRef,
        containerBox,
        getElemPercentPos,
        getCanvasMousePct,
        getSnappedPosition,
        handleFreeformCanvasDoubleClick,
        handleFreeformCanvasClick,
        handleCanvasMouseDown,
        handleCanvasMouseMove,
        handleCanvasMouseUp,
        handleMouseDownWallLine,
        handleMouseDownWallHandle,
        handleWorkstationClick,
        handleMouseDownBlock,
        handleDragOver,
        handleDropOnFreeformCanvas,
    };
}
