import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import api from '@/lib/api';
import { hasPermission } from '@/lib/permissions';

import MapHeader from './MapHeader';
import MapToolbar from './MapToolbar';
import MapCanvas from './MapCanvas';
import WorkstationInspectorModal from './modals/WorkstationInspectorModal';
import TextBoxModal from './modals/TextBoxModal';
import ClearFloorModal from './modals/ClearFloorModal';
import MountComputerModal from './modals/MountComputerModal';
import AssignEmployeeModal from './modals/AssignEmployeeModal';

export default function ComputerGridMap({ currentUser }) {
    const [computers, setComputers] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [elements, setElements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Modes, Room Settings & Magnetic Alignment Snap
    const [mode, setMode] = useState('live'); // 'live' | 'builder'
    const [currentZone, setCurrentZone] = useState('Main Office');
    const showGridLines = true;
    const [snapAlignment, setSnapAlignment] = useState(true);

    // Sandbox Builder Tools: 'select' (Workstation Drag & Place) | 'pen' (Draw Wall Lines) | 'text' (Room Text Box)
    const [builderTool, setBuilderTool] = useState('select');
    const [penColor, setPenColor] = useState('#0f172a');
    const [penWidth, setPenWidth] = useState(4);

    // Text Box Tool Options
    const [textColor, setTextColor] = useState('#0f172a');
    const [textFontSize, setTextFontSize] = useState(16);

    // Interactive Wall Line Drawing State
    const [drawingLineStart, setDrawingLineStart] = useState(null);
    const [drawingLineCurrent, setDrawingLineCurrent] = useState(null);
    const drawingLineStartRef = useRef(null);

    // Workstation Search & Auto-Highlight State
    const [searchQuery, setSearchQuery] = useState('');
    const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
    const [highlightedElemId, setHighlightedElemId] = useState(null);

    // Bulk Selection & Marquee Selection Box State
    const [selectedElemIds, setSelectedElemIds] = useState([]);
    const [marqueeBox, setMarqueeBox] = useState(null);
    const marqueeStartRef = useRef(null);
    const groupDragStartPositionsRef = useRef({});

    // Text Box Edit / Creation Modal State
    const [editingTextModal, setEditingTextModal] = useState(null);
    const [inputLabelText, setInputLabelText] = useState('');

    // Container Reference & Dynamic ResizeObserver Measurement
    const containerRef = useRef(null);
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
                        setContainerBox(prev => {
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

    // Magnifier / Canvas Zoom Controls
    const [zoomScale, setZoomScale] = useState(1.0);

    // Visual Alignment Guide Lines State
    const [activeGuideX, setActiveGuideX] = useState(null);
    const [activeGuideY, setActiveGuideY] = useState(null);

    // Canvas Reference for Free-Form Drag & Drop Coordinates
    const canvasRef = useRef(null);

    // Mouse Dragging & Click Suppression References
    const [draggingElemId, setDraggingElemId] = useState(null);
    const dragOffsetRef = useRef({ x: 0, y: 0 });
    const startMousePosRef = useRef({ x: 0, y: 0 });
    const wasDraggingRef = useRef(false);

    // Modals & Selected Block Inspector
    const [selectedBlock, setSelectedBlock] = useState(null);
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [assigningWorkstation, setAssigningWorkstation] = useState(null);
    const [empSearch, setEmpSearch] = useState('');
    const [selectedDeptFilter] = useState('All');
    
    // Mount Computer Modal
    const [mountingTable, setMountingTable] = useState(null);

    const canEdit = useMemo(() => {
        return hasPermission(currentUser, 'map', 'edit') || currentUser?.role === 'IT Administrator';
    }, [currentUser]);

    const fetchData = useCallback(async (isInitial = false) => {
        if (isInitial) setLoading(true);
        try {
            const [compRes, empRes, deptRes, elemRes] = await Promise.all([
                api.get('/api/computers'),
                api.get('/api/employees'),
                api.get('/api/departments'),
                api.get(`/api/floor-plan-elements?zone=${encodeURIComponent(currentZone)}`)
            ]);
            const depts = deptRes.data || [];
            setComputers(compRes.data || []);
            setEmployees(empRes.data || []);
            setDepartments(depts);
            setElements(elemRes.data || []);

            if (depts.length > 0 && !currentZone) {
                setCurrentZone(depts[0].name);
            }
        } catch (err) {
            console.error('Failed to load canvas sandbox data:', err);
        } finally {
            if (isInitial) setLoading(false);
        }
    }, [currentZone]);

    useEffect(() => {
        fetchData(true);
    }, [fetchData]);

    // Separate Elements by Type
    const workstationElements = useMemo(() => {
        return elements.filter(el => el.type === 'table' || !el.type);
    }, [elements]);

    const wallElements = useMemo(() => {
        return elements.filter(el => el.type === 'wall' || el.type === 'line');
    }, [elements]);

    const textElements = useMemo(() => {
        return elements.filter(el => el.type === 'text' || el.type === 'label');
    }, [elements]);

    // Live Floor Occupancy & Health Filter State (Feature 2)
    const [liveFilter, setLiveFilter] = useState('all'); // 'all' | 'occupied' | 'vacant' | 'online' | 'offline'

    const floorStats = useMemo(() => {
        const total = workstationElements.length;
        const occupied = workstationElements.filter(el => Boolean(el.employee)).length;
        const vacant = total - occupied;
        const online = workstationElements.filter(el => {
            const comp = el.computer;
            return comp && (comp.scan_status === 'scanned' || comp.scan_status === 'online' || comp.status === 'Online');
        }).length;
        const offline = workstationElements.filter(el => {
            const comp = el.computer;
            return comp && !(comp.scan_status === 'scanned' || comp.scan_status === 'online' || comp.status === 'Online');
        }).length;
        return { total, occupied, vacant, online, offline };
    }, [workstationElements]);

    // Workstation Search Filter Computation
    const searchResults = useMemo(() => {
        if (!searchQuery.trim()) return [];
        const q = searchQuery.toLowerCase().trim();
        return workstationElements.filter(el => {
            const comp = el.computer;
            const emp = el.employee;
            const compName = comp?.name?.toLowerCase() || '';
            const compIp = comp?.ip_address?.toLowerCase() || '';
            const empName = emp?.name?.toLowerCase() || '';
            return compName.includes(q) || compIp.includes(q) || empName.includes(q);
        });
    }, [searchQuery, workstationElements]);

    // Handle Search Result Selection
    const handleSelectSearchResult = (elem) => {
        setHighlightedElemId(elem.id);
        setSearchDropdownOpen(false);
        const label = elem.computer?.name || elem.employee?.name || elem.computer?.ip_address || '';
        if (label) setSearchQuery(label);

        setTimeout(() => {
            setHighlightedElemId(prev => (prev === elem.id ? null : prev));
        }, 8000);
    };

    // Bulk Delete Selected Workstations
    const handleBulkDelete = async () => {
        if (!canEdit || selectedElemIds.length === 0) return;
        setSaving(true);
        try {
            await Promise.all(selectedElemIds.map(id => api.delete(`/api/floor-plan-elements/${id}`)));
            await fetchData(false);
            setSelectedElemIds([]);
        } catch (err) {
            console.error('Failed bulk element deletion:', err);
        } finally {
            setSaving(false);
        }
    };

    // Export Floor Plan to High-Res PNG Image
    const handleExportPNG = () => {
        if (!canvasRef.current) return;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        const rect = canvasRef.current.getBoundingClientRect();
        const width = Math.max(1200, rect.width * 2);
        const height = Math.max(800, rect.height * 2);

        canvas.width = width;
        canvas.height = height;

        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, width, height);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText(`${currentZone} Floor Plan Map`, 40, 55);

        ctx.fillStyle = '#64748b';
        ctx.font = '14px sans-serif';
        ctx.fillText(`Exported on ${new Date().toLocaleDateString()} - Smart Inventory System`, 40, 85);

        ctx.fillStyle = '#cbd5e1';
        const stepX = width * 0.04;
        const stepY = height * 0.04;
        for (let x = stepX; x < width; x += stepX) {
            for (let y = stepY + 80; y < height; y += stepY) {
                ctx.beginPath();
                ctx.arc(x, y, 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        wallElements.forEach(wall => {
            let x1 = wall.x, y1 = wall.y, x2 = wall.x + (wall.width || 1), y2 = wall.y + (wall.height || 1);
            let color = '#0f172a', thickness = 4;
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
            } catch (e) {}

            const px1 = (x1 / 1600) * width;
            const py1 = (y1 / 1000) * height;
            const px2 = (x2 / 1600) * width;
            const py2 = (y2 / 1000) * height;

            ctx.beginPath();
            ctx.moveTo(px1, py1);
            ctx.lineTo(px2, py2);
            ctx.strokeStyle = color;
            ctx.lineWidth = thickness * 2.5;
            ctx.lineCap = 'round';
            ctx.stroke();
        });

        textElements.forEach(txt => {
            let meta = { text: 'Room Label', color: '#0f172a', fontSize: 16 };
            try {
                if (txt.label) meta = { ...meta, ...JSON.parse(txt.label) };
            } catch (e) {}

            const tx = (txt.x / 1600) * width;
            const ty = (txt.y / 1000) * height;

            ctx.fillStyle = meta.color || '#0f172a';
            ctx.font = `bold ${(meta.fontSize || 16) * 1.5}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(meta.text || 'Room Label', tx, ty);
        });

        workstationElements.forEach(elem => {
            const comp = elem.computer;
            const emp = elem.employee;
            const isOnline = comp && (comp.scan_status === 'scanned' || comp.scan_status === 'online' || comp.status === 'Online');

            const cx = (elem.x / 1600) * width;
            const cy = (elem.y / 1000) * height;
            const cardW = 160;
            const cardH = 80;
            const left = cx - cardW / 2;
            const top = cy - cardH / 2;

            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = comp ? (isOnline ? '#10b981' : '#f43f5e') : '#cbd5e1';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(left, top, cardW, cardH, 16);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = comp ? (isOnline ? '#10b981' : '#f43f5e') : '#94a3b8';
            ctx.beginPath();
            ctx.arc(left + 26, top + 26, 12, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#0f172a';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
            ctx.font = 'bold 13px sans-serif';
            ctx.fillText(comp ? (comp.name || comp.ip_address) : 'Workstation', left + 46, top + 30);

            ctx.fillStyle = emp ? '#059669' : '#64748b';
            ctx.font = '12px sans-serif';
            ctx.fillText(emp ? emp.name : 'Vacant Seat', left + 46, top + 54);
        });

        const a = document.createElement('a');
        a.download = `Office_Floor_Plan_${currentZone.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
    };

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
    const getSnappedPosition = useCallback((rawX, rawY, currentId = null) => {
        if (!snapAlignment) return { x: Math.round(rawX), y: Math.round(rawY), alignX: null, alignY: null };

        const SNAP_THRESHOLD = 12; // Snap threshold in pixels (half cell)
        const STEP_SIZE_X = 24; // 24px grid width
        const STEP_SIZE_Y = 24; // 24px grid height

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
    }, [snapAlignment, workstationElements, selectedElemIds, getElemPercentPos]);

    // Handle Creating a New Canvas Block
    const handleAddBlock = async (type = 'table', posX = 800, posY = 500) => {
        if (!canEdit) return;
        setSaving(true);
        try {
            await api.post('/api/floor-plan-elements', {
                type,
                x: Math.round(posX),
                y: Math.round(posY),
                width: type === 'table' ? 120 : 80,
                height: type === 'table' ? 72 : 40,
                rotation: 0,
                zone: currentZone,
            });
            await fetchData(false);
        } catch (err) {
            console.error('Failed to add block:', err);
        } finally {
            setSaving(false);
        }
    };

    // Handle Deleting a Canvas Block
    const handleDeleteBlock = async (id, e) => {
        if (e) e.stopPropagation();
        if (!canEdit) return;
        setSaving(true);
        try {
            await api.delete(`/api/floor-plan-elements/${id}`);
            await fetchData(false);
            if (selectedBlock?.id === id) setSelectedBlock(null);
            setSelectedElemIds(prev => prev.filter(item => item !== id));
        } catch (err) {
            console.error('Failed to delete block:', err);
        } finally {
            setSaving(false);
        }
    };

    // Clear All Workstation Elements on Current Floor
    const handleClearFloor = async () => {
        if (!canEdit) return;
        setSaving(true);
        try {
            await Promise.all(elements.map(el => api.delete(`/api/floor-plan-elements/${el.id}`)));
            await fetchData(false);
            setSelectedBlock(null);
            setSelectedElemIds([]);
            setShowClearConfirm(false);
        } catch (err) {
            console.error('Failed to clear floor layout:', err);
        } finally {
            setSaving(false);
        }
    };

    // Clear All Wall Lines Only
    const handleClearAllWalls = async () => {
        if (!canEdit || wallElements.length === 0) return;
        setSaving(true);
        try {
            await Promise.all(wallElements.map(w => api.delete(`/api/floor-plan-elements/${w.id}`)));
            await fetchData(false);
        } catch (err) {
            console.error('Failed to clear wall lines:', err);
        } finally {
            setSaving(false);
        }
    };

    // Save or Update Text Box Modal Label
    const handleSaveTextBoxModal = async () => {
        if (!canEdit || !editingTextModal) return;
        const textContent = inputLabelText.trim() || 'Room Label';
        const payload = {
            text: textContent,
            color: textColor,
            fontSize: textFontSize,
        };

        setSaving(true);
        try {
            if (editingTextModal.id) {
                await api.put(`/api/floor-plan-elements/${editingTextModal.id}`, {
                    label: JSON.stringify(payload),
                });
            } else {
                await api.post('/api/floor-plan-elements', {
                    type: 'text',
                    label: JSON.stringify(payload),
                    x: Math.round(editingTextModal.x),
                    y: Math.round(editingTextModal.y),
                    width: 10,
                    height: 4,
                    rotation: 0,
                    zone: currentZone,
                });
            }
            await fetchData(false);
            setEditingTextModal(null);
            setInputLabelText('');
        } catch (err) {
            console.error('Failed to save text box element:', err);
        } finally {
            setSaving(false);
        }
    };

    // Freeform Canvas Double Click Handler (Double-click blank floor space to add Workstation)
    const handleFreeformCanvasDoubleClick = (e) => {
        if (mode !== 'builder' || !canEdit || !canvasRef.current || wasDraggingRef.current || saving) {
            wasDraggingRef.current = false;
            return;
        }

        if (builderTool === 'pen' || builderTool === 'text') return;

        const mousePct = getCanvasMousePct(e);
        const snapped = getSnappedPosition(mousePct.x, mousePct.y);
        handleAddBlock('table', snapped.x, snapped.y);
    };

    // Freeform Canvas Single Click Handler (Single-click blank floor space for Room Text Box tool)
    const handleFreeformCanvasClick = (e) => {
        if (mode !== 'builder' || !canEdit || !canvasRef.current || wasDraggingRef.current || saving) {
            wasDraggingRef.current = false;
            return;
        }

        const mousePct = getCanvasMousePct(e);

        if (builderTool === 'text') {
            setEditingTextModal({ id: null, x: mousePct.x, y: mousePct.y });
            setInputLabelText('Room Label');
            return;
        }
    };

    // Interactive Pen Tool & Marquee Box Drag Handlers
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

        if (builderTool === 'select' && e.target === canvasRef.current) {
            const pt = getCanvasMousePct(e);
            marqueeStartRef.current = pt;
            setMarqueeBox({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
            if (!e.shiftKey) {
                setSelectedElemIds([]);
            }
        }
    };

    const handleCanvasMouseMove = (e) => {
        if (drawingLineStartRef.current) {
            const pt = getCanvasMousePct(e);
            const start = drawingLineStartRef.current;
            let finalPt = { ...pt };

            let snapX = null;
            let snapY = null;
            let pointSnapped = false;

            // 1. Proximity snapping to endpoints of other walls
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

                // Proximity to start of wall (wx1, wy1)
                const dist1 = Math.sqrt((pt.x - wx1) ** 2 + (pt.y - wy1) ** 2);
                if (dist1 < POINT_SNAP_THRESHOLD) {
                    finalPt.x = wx1;
                    finalPt.y = wy1;
                    pointSnapped = true;
                    snapX = wx1;
                    snapY = wy1;
                    break;
                }

                // Proximity to end of wall (wx2, wy2)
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

            // 2. Axis alignment snapping to other wall endpoints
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

                    // Align X axis
                    if (snapX === null) {
                        if (Math.abs(pt.x - wx1) < AXIS_SNAP_THRESHOLD) {
                            finalPt.x = wx1;
                            snapX = wx1;
                        } else if (Math.abs(pt.x - wx2) < AXIS_SNAP_THRESHOLD) {
                            finalPt.x = wx2;
                            snapX = wx2;
                        }
                    }

                    // Align Y axis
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

            // 3. Fallback: Straight line snap (snapping X/Y relative to the start point of this line)
            // Only apply if we haven't already snapped to another wall's axis
            const SNAP_STRAIGHT_THRESHOLD = 15;
            if (snapX === null && Math.abs(pt.x - start.x) < SNAP_STRAIGHT_THRESHOLD) {
                finalPt.x = start.x;
            }
            if (snapY === null && Math.abs(pt.y - start.y) < SNAP_STRAIGHT_THRESHOLD) {
                finalPt.y = start.y;
            }

            // Show visual guide lines for external snaps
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

            setSaving(true);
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
                await fetchData(false);
            } catch (err) {
                console.error('Failed to save drawn wall line:', err);
            } finally {
                setSaving(false);
            }
            return;
        }

        if (marqueeStartRef.current && marqueeBox) {
            const minX = marqueeBox.x1;
            const maxX = marqueeBox.x2;
            const minY = marqueeBox.y1;
            const maxY = marqueeBox.y2;

            const enclosed = workstationElements.filter(el => {
                const pos = getElemPercentPos(el);
                return pos.left >= minX && pos.left <= maxX && pos.top >= minY && pos.top <= maxY;
            }).map(el => el.id);

            if (enclosed.length > 0) {
                setSelectedElemIds(prev => Array.from(new Set([...prev, ...enclosed])));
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
        setSelectedBlock(elem);
    };

    // Mouse Pointer Dragging for Free-Form Canvas Elements (Workstations & Group Dragging)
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
            elements.filter(el => selectedElemIds.includes(el.id)).forEach(el => {
                initialMap[el.id] = { x: el.x, y: el.y };
            });
            groupDragStartPositionsRef.current = initialMap;
        } else if (!e.shiftKey) {
            setSelectedElemIds([elem.id]);
            groupDragStartPositionsRef.current = { [elem.id]: { x: elem.x, y: elem.y } };
        }
    };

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

                setElements(prev => prev.map(el => {
                    if (selectedElemIds.includes(el.id) && groupDragStartPositionsRef.current[el.id]) {
                        const init = groupDragStartPositionsRef.current[el.id];
                        return {
                            ...el,
                            x: Math.min(1580, Math.max(20, Number((init.x + deltaX).toFixed(1)))),
                            y: Math.min(980, Math.max(20, Number((init.y + deltaY).toFixed(1)))),
                        };
                    }
                    return el;
                }));
            } else {
                const snapped = getSnappedPosition(rawX, rawY, draggingElemId);
                setActiveGuideX(snapped.alignX);
                setActiveGuideY(snapped.alignY);
                setElements(prev => prev.map(el => el.id === draggingElemId ? { ...el, x: snapped.x, y: snapped.y } : el));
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
                const movedElements = elements.filter(el => targetIds.includes(el.id));
                Promise.all(movedElements.map(el =>
                    api.put(`/api/floor-plan-elements/${el.id}`, {
                        x: Math.round(el.x),
                        y: Math.round(el.y),
                        zone: currentZone,
                    })
                )).catch(err => console.error('Failed to update element position:', err));
            }
        };

        window.addEventListener('mousemove', handleGlobalMouseMove);
        window.addEventListener('mouseup', handleGlobalMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleGlobalMouseMove);
            window.removeEventListener('mouseup', handleGlobalMouseUp);
        };
    }, [draggingElemId, elements, selectedElemIds, getSnappedPosition, currentZone]);

    // Update Block
    const handleUpdateBlock = async (id, data) => {
        if (!canEdit) return;
        setSaving(true);
        const payload = { ...data };
        if (payload.x !== undefined) payload.x = Math.round(payload.x);
        if (payload.y !== undefined) payload.y = Math.round(payload.y);

        try {
            await api.put(`/api/floor-plan-elements/${id}`, payload);
            await fetchData(false);
            setSelectedBlock(null);
            setAssigningWorkstation(null);
            setMountingTable(null);
        } catch (err) {
            console.error('Failed to update canvas block:', err);
        } finally {
            setSaving(false);
        }
    };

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

    // Filter employees in assign modal
    const filteredModalEmployees = useMemo(() => {
        return employees.filter(emp => {
            const matchesDept = selectedDeptFilter === 'All' || String(emp.department_id) === String(selectedDeptFilter);
            const q = empSearch.toLowerCase().trim();
            const matchesQuery = !q || emp.name.toLowerCase().includes(q) || (emp.department?.name && emp.department.name.toLowerCase().includes(q));
            return matchesDept && matchesQuery;
        });
    }, [employees, selectedDeptFilter, empSearch]);

    return (
        <div className="w-full h-full flex-1 min-h-0 flex flex-col gap-3 select-none">
            {/* Header Component */}
            <MapHeader
                mode={mode}
                setMode={setMode}
                canEdit={canEdit}
                setBuilderTool={setBuilderTool}
                selectedElemIds={selectedElemIds}
                setSelectedElemIds={setSelectedElemIds}
                handleBulkDelete={handleBulkDelete}
                currentZone={currentZone}
                setCurrentZone={setCurrentZone}
                departments={departments}
                handleExportPNG={handleExportPNG}
            />

            {/* Toolbar Component */}
            <MapToolbar
                canEdit={canEdit}
                mode={mode}
                setMode={setMode}
                selectedElemIds={selectedElemIds}
                setSelectedElemIds={setSelectedElemIds}
                handleBulkDelete={handleBulkDelete}
                builderTool={builderTool}
                setBuilderTool={setBuilderTool}
                penColor={penColor}
                setPenColor={setPenColor}
                penWidth={penWidth}
                setPenWidth={setPenWidth}
                textColor={textColor}
                setTextColor={setTextColor}
                textFontSize={textFontSize}
                setTextFontSize={setTextFontSize}
                wallElements={wallElements}
                handleClearAllWalls={handleClearAllWalls}
                snapAlignment={snapAlignment}
                setSnapAlignment={setSnapAlignment}
                zoomScale={zoomScale}
                setZoomScale={setZoomScale}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                searchDropdownOpen={searchDropdownOpen}
                setSearchDropdownOpen={setSearchDropdownOpen}
                searchResults={searchResults}
                handleSelectSearchResult={handleSelectSearchResult}
                setHighlightedElemId={setHighlightedElemId}
                setShowClearConfirm={setShowClearConfirm}
                floorStats={floorStats}
                liveFilter={liveFilter}
                setLiveFilter={setLiveFilter}
            />

            {/* Interactive Floor Canvas Component */}
            <MapCanvas
                containerRef={containerRef}
                canvasRef={canvasRef}
                currentZone={currentZone}
                containerBox={containerBox}
                zoomScale={zoomScale}
                mode={mode}
                builderTool={builderTool}
                setBuilderTool={setBuilderTool}
                penColor={penColor}
                setPenColor={setPenColor}
                penWidth={penWidth}
                setPenWidth={setPenWidth}
                textColor={textColor}
                setTextColor={setTextColor}
                textFontSize={textFontSize}
                setTextFontSize={setTextFontSize}
                handleClearAllWalls={handleClearAllWalls}
                loading={loading}
                showGridLines={showGridLines}
                marqueeBox={marqueeBox}
                wallElements={wallElements}
                drawingLineStart={drawingLineStart}
                drawingLineCurrent={drawingLineCurrent}
                activeGuideX={activeGuideX}
                activeGuideY={activeGuideY}
                textElements={textElements}
                workstationElements={workstationElements}
                canEdit={canEdit}
                draggingElemId={draggingElemId}
                highlightedElemId={highlightedElemId}
                selectedElemIds={selectedElemIds}
                setSelectedElemIds={setSelectedElemIds}
                handleBulkDelete={handleBulkDelete}
                liveFilter={liveFilter}
                getElemPercentPos={getElemPercentPos}
                handleDragOver={handleDragOver}
                handleDropOnFreeformCanvas={handleDropOnFreeformCanvas}
                handleFreeformCanvasClick={handleFreeformCanvasClick}
                handleFreeformCanvasDoubleClick={handleFreeformCanvasDoubleClick}
                handleCanvasMouseDown={handleCanvasMouseDown}
                handleCanvasMouseMove={handleCanvasMouseMove}
                handleCanvasMouseUp={handleCanvasMouseUp}
                handleMouseDownBlock={handleMouseDownBlock}
                handleWorkstationClick={handleWorkstationClick}
                handleDeleteBlock={handleDeleteBlock}
                setEditingTextModal={setEditingTextModal}
                setInputLabelText={setInputLabelText}
            />

            {/* Modals */}
            <ClearFloorModal
                showClearConfirm={showClearConfirm}
                setShowClearConfirm={setShowClearConfirm}
                currentZone={currentZone}
                handleClearFloor={handleClearFloor}
            />

            <TextBoxModal
                editingTextModal={editingTextModal}
                setEditingTextModal={setEditingTextModal}
                inputLabelText={inputLabelText}
                setInputLabelText={setInputLabelText}
                textColor={textColor}
                setTextColor={setTextColor}
                textFontSize={textFontSize}
                setTextFontSize={setTextFontSize}
                handleSaveTextBoxModal={handleSaveTextBoxModal}
            />

            <WorkstationInspectorModal
                selectedBlock={selectedBlock}
                setSelectedBlock={setSelectedBlock}
                currentZone={currentZone}
                handleUpdateBlock={handleUpdateBlock}
                handleDeleteBlock={handleDeleteBlock}
                canEdit={canEdit}
                mode={mode}
                setMountingTable={setMountingTable}
                setAssigningWorkstation={setAssigningWorkstation}
            />

            <MountComputerModal
                mountingTable={mountingTable}
                setMountingTable={setMountingTable}
                computers={computers}
                handleUpdateBlock={handleUpdateBlock}
            />

            <AssignEmployeeModal
                assigningWorkstation={assigningWorkstation}
                setAssigningWorkstation={setAssigningWorkstation}
                empSearch={empSearch}
                setEmpSearch={setEmpSearch}
                filteredModalEmployees={filteredModalEmployees}
                handleUpdateBlock={handleUpdateBlock}
            />
        </div>
    );
}
