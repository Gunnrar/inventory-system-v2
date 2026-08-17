import { useState, useEffect, useCallback, useRef } from 'react';
import api from '@/lib/api';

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

    // Guide Lines
    const [activeGuideX, setActiveGuideX] = useState(null);
    const [activeGuideY, setActiveGuideY] = useState(null);

    // Selection & Marquee Box
    const [selectedElemIds, setSelectedElemIds] = useState([]);
    const [marqueeBox, setMarqueeBox] = useState(null);
    const marqueeStartRef = useRef(null);
    const groupDragStartPositionsRef = useRef({});

    // Dragging
    const [draggingElemId, setDraggingElemId] = useState(null);
    const dragOffsetRef = useRef({ x: 0, y: 0 });
    const startMousePosRef = useRef({ x: 0, y: 0 });
    const wasDraggingRef = useRef(false);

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

    // Helper: Convert element (x, y) coordinates to Percentage (0-100%)
    const getElemPercentPos = useCallback((elem) => {
        return {
            left: Math.min(1580, Math.max(20, elem.x)),
            top: Math.min(980, Math.max(20, elem.y)),
        };
    }, []);

    // Helper: Calculate mouse coordinates as Pixels relative to 1600x1000 virtual space
    const getCanvasMousePct = useCallback((e) => {
        if (!canvasRef.current) return { x: 800, y: 500 };
        const rect = canvasRef.current.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        const rawX = (clickX / rect.width) * 1600;
        const rawY = (clickY / rect.height) * 1000;
        return {
            x: Number(Math.min(1580, Math.max(20, rawX)).toFixed(1)),
            y: Number(Math.min(980, Math.max(20, rawY)).toFixed(1)),
        };
    }, []);

    // Smart Snap & Magnetic Alignment Calculation (Using 24px grid system)
    const getSnappedPosition = useCallback(
        (rawX, rawY, currentId = null) => {
            if (!snapAlignment) return { x: Math.round(rawX), y: Math.round(rawY), alignX: null, alignY: null };

            const SNAP_THRESHOLD = 12;
            const STEP_SIZE_X = 24;
            const STEP_SIZE_Y = 24;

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

    // Freeform Canvas Double Click Handler
    const handleFreeformCanvasDoubleClick = (e) => {
        if (mode !== 'builder' || !canEdit || !canvasRef.current || saving) {
            return;
        }

        if (builderTool === 'pen') return;

        if (e.target.closest && e.target.closest('.workstation-card-elem')) {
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

        if (builderTool === 'select' && (!e.target.closest || !e.target.closest('.workstation-card-elem'))) {
            const pt = getCanvasMousePct(e);
            marqueeStartRef.current = pt;
            setMarqueeBox({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
            if (!e.shiftKey) {
                setSelectedElemIds([]);
            }
        }
    };

    // Canvas Mouse Move
    const handleCanvasMouseMove = (e) => {
        if (drawingLineStartRef.current) {
            const pt = getCanvasMousePct(e);
            const start = drawingLineStartRef.current;
            let finalPt = { ...pt };

            let snapX = null;
            let snapY = null;
            let pointSnapped = false;

            const POINT_SNAP_THRESHOLD = 15;
            for (const wall of wallElements) {
                let wx1 = wall.x;
                let wy1 = wall.y;
                let wx2 = wall.x + (wall.width || 1);
                let wy2 = wall.y + (wall.height || 1);
                try {
                    if (wall.label) {
                        const parsed = JSON.parse(wall.label);
                        if (parsed.x1 !== undefined) wx1 = parsed.x1;
                        if (parsed.y1 !== undefined) wy1 = parsed.y1;
                        if (parsed.x2 !== undefined) wx2 = parsed.x2;
                        if (parsed.y2 !== undefined) wy2 = parsed.y2;
                    }
                } catch (err) {}

                const dist1 = Math.sqrt((pt.x - wx1) ** 2 + (pt.y - wy1) ** 2);
                if (dist1 < POINT_SNAP_THRESHOLD) {
                    finalPt.x = wx1;
                    finalPt.y = wy1;
                    pointSnapped = true;
                    snapX = wx1;
                    snapY = wy1;
                    break;
                }

                const dist2 = Math.sqrt((pt.x - wx2) ** 2 + (pt.y - wy2) ** 2);
                if (dist2 < POINT_SNAP_THRESHOLD) {
                    finalPt.x = wx2;
                    finalPt.y = wy2;
                    pointSnapped = true;
                    snapX = wx2;
                    snapY = wy2;
                    break;
                }
            }

            if (!pointSnapped) {
                const AXIS_SNAP_THRESHOLD = 12;
                for (const wall of wallElements) {
                    let wx1 = wall.x;
                    let wy1 = wall.y;
                    let wx2 = wall.x + (wall.width || 1);
                    let wy2 = wall.y + (wall.height || 1);
                    try {
                        if (wall.label) {
                            const parsed = JSON.parse(wall.label);
                            if (parsed.x1 !== undefined) wx1 = parsed.x1;
                            if (parsed.y1 !== undefined) wy1 = parsed.y1;
                            if (parsed.x2 !== undefined) wx2 = parsed.x2;
                            if (parsed.y2 !== undefined) wy2 = parsed.y2;
                        }
                    } catch (err) {}

                    if (snapX === null) {
                        if (Math.abs(pt.x - wx1) < AXIS_SNAP_THRESHOLD) {
                            finalPt.x = wx1;
                            snapX = wx1;
                        } else if (Math.abs(pt.x - wx2) < AXIS_SNAP_THRESHOLD) {
                            finalPt.x = wx2;
                            snapX = wx2;
                        }
                    }

                    if (snapY === null) {
                        if (Math.abs(pt.y - wy1) < AXIS_SNAP_THRESHOLD) {
                            finalPt.y = wy1;
                            snapY = wy1;
                        } else if (Math.abs(pt.y - wy2) < AXIS_SNAP_THRESHOLD) {
                            finalPt.y = wy2;
                            snapY = wy2;
                        }
                    }
                }
            }

            const SNAP_STRAIGHT_THRESHOLD = 15;
            if (snapX === null && Math.abs(pt.x - start.x) < SNAP_STRAIGHT_THRESHOLD) {
                finalPt.x = start.x;
            }
            if (snapY === null && Math.abs(pt.y - start.y) < SNAP_STRAIGHT_THRESHOLD) {
                finalPt.y = start.y;
            }

            setActiveGuideX(snapX);
            setActiveGuideY(snapY);
            setDrawingLineCurrent(finalPt);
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

    // Canvas Mouse Up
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
            if (Math.sqrt(dx * dx + dy * dy) < 1.0) return;

            const wallPayload = {
                x1: Number(start.x.toFixed(1)),
                y1: Number(start.y.toFixed(1)),
                x2: Number(current.x.toFixed(1)),
                y2: Number(current.y.toFixed(1)),
                color: penColor,
                thickness: penWidth,
            };

            if (setSaving) setSaving(true);
            try {
                await api.post('/api/floor-plan-elements', {
                    type: 'wall',
                    label: JSON.stringify(wallPayload),
                    x: Math.round(Math.min(start.x, current.x)),
                    y: Math.round(Math.min(start.y, current.y)),
                    width: Math.max(1, Math.round(Math.abs(current.x - start.x))),
                    height: Math.max(1, Math.round(Math.abs(current.y - start.y))),
                    rotation: 0,
                    zone: currentZone,
                });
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

            const enclosed = workstationElements
                .filter((el) => {
                    const pos = getElemPercentPos(el);
                    return pos.left >= minX && pos.left <= maxX && pos.top >= minY && pos.top <= maxY;
                })
                .map((el) => el.id);

            if (enclosed.length > 0) {
                setSelectedElemIds((prev) => Array.from(new Set([...prev, ...enclosed])));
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

    // Mouse Pointer Dragging for Free-Form Canvas Elements
    const handleMouseDownBlock = (e, elem) => {
        if (!canEdit || !canvasRef.current || mode !== 'builder' || builderTool === 'pen') return;
        e.stopPropagation();
        setDraggingElemId(elem.id);
        wasDraggingRef.current = false;
        startMousePosRef.current = { x: e.clientX, y: e.clientY };

        const rect = canvasRef.current.getBoundingClientRect();
        const pos = getElemPercentPos(elem);
        const currentElemXPx = (pos.left / 1600) * rect.width;
        const currentElemYPx = (pos.top / 1000) * rect.height;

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

            if (!draggingElemId || !canvasRef.current) return;

            const dxPx = Math.abs(e.clientX - startMousePosRef.current.x);
            const dyPx = Math.abs(e.clientY - startMousePosRef.current.y);
            if (dxPx > 4 || dyPx > 4) {
                wasDraggingRef.current = true;
            }

            const rect = canvasRef.current.getBoundingClientRect();
            const mouseX = e.clientX - rect.left - dragOffsetRef.current.x;
            const mouseY = e.clientY - rect.top - dragOffsetRef.current.y;

            const rawX = (mouseX / rect.width) * 1600;
            const rawY = (mouseY / rect.height) * 1000;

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
                                x: Math.min(1580, Math.max(20, Number((init.x + deltaX).toFixed(1)))),
                                y: Math.min(980, Math.max(20, Number((init.y + deltaY).toFixed(1)))),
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
    }, [draggingElemId, elements, selectedElemIds, getSnappedPosition, currentZone, setElements]);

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
        snapAlignment,
        setSnapAlignment,
        activeGuideX,
        activeGuideY,
        selectedElemIds,
        setSelectedElemIds,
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
        handleWorkstationClick,
        handleMouseDownBlock,
        handleDragOver,
        handleDropOnFreeformCanvas,
    };
}
