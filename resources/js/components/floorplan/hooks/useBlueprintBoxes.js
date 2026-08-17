import { useState, useCallback, useRef } from 'react';
import { DEFAULT_ROOM_BOXES, LOCAL_STORAGE_BOXES_KEY } from '../constants/defaultRoomBoxes';

export default function useBlueprintBoxes({ departments = [], viewTab = 'live' }) {
    // Transparent Room Boxes List (persisted in localStorage)
    const [roomBoxes, setRoomBoxes] = useState(() => {
        try {
            const saved = localStorage.getItem(LOCAL_STORAGE_BOXES_KEY);
            return saved ? JSON.parse(saved) : DEFAULT_ROOM_BOXES;
        } catch {
            return DEFAULT_ROOM_BOXES;
        }
    });

    // Selection & Editing State
    const [selectedBoxId, setSelectedBoxId] = useState(null);
    const [hoveredBoxId, setHoveredBoxId] = useState(null);
    const [editingBoxModal, setEditingBoxModal] = useState(null);
    const [isDrawingNewBox, setIsDrawingNewBox] = useState(false);
    const [drawingStart, setDrawingStart] = useState(null);
    const [drawingCurrent, setDrawingCurrent] = useState(null);
    const [snapToGrid, setSnapToGrid] = useState(true);

    // Box Dragging State
    const [draggedBoxId, setDraggedBoxId] = useState(null);
    const [dragStartMouse, setDragStartMouse] = useState({ x: 0, y: 0 });
    const [dragStartBoxPos, setDragStartBoxPos] = useState({ x: 0, y: 0 });

    // Box Resizing State
    const [resizingInfo, setResizingInfo] = useState(null);

    const svgContainerRef = useRef(null);

    // Save Boxes to localStorage
    const saveBoxes = useCallback((updatedBoxes) => {
        setRoomBoxes(updatedBoxes);
        try {
            localStorage.setItem(LOCAL_STORAGE_BOXES_KEY, JSON.stringify(updatedBoxes));
        } catch (err) {
            console.error('Failed to save room boxes:', err);
        }
    }, []);

    // Reset to Default Boxes
    const handleResetDefaults = useCallback(() => {
        if (window.confirm('Reset all transparent room boxes to the default 4th floor layout?')) {
            saveBoxes(DEFAULT_ROOM_BOXES);
            setSelectedBoxId(null);
        }
    }, [saveBoxes]);

    // Add New Room Box
    const handleAddNewBox = useCallback(() => {
        const newId = `box_${Date.now()}`;
        const newBox = {
            id: newId,
            name: `New Room ${roomBoxes.length + 1}`,
            zoneId: `Zone ${roomBoxes.length + 1}`,
            x: 400,
            y: 300,
            w: 160,
            h: 120,
            color: '#6366f1',
            category: departments[0]?.name || 'IT',
            description: 'Custom created room zone sandbox.',
        };
        const updated = [...roomBoxes, newBox];
        saveBoxes(updated);
        setSelectedBoxId(newId);
        setEditingBoxModal(newBox);
    }, [roomBoxes, departments, saveBoxes]);

    // Delete Box
    const handleDeleteBox = useCallback((boxId) => {
        const updated = roomBoxes.filter((b) => b.id !== boxId);
        saveBoxes(updated);
        if (selectedBoxId === boxId) setSelectedBoxId(null);
        if (editingBoxModal?.id === boxId) setEditingBoxModal(null);
    }, [roomBoxes, selectedBoxId, editingBoxModal, saveBoxes]);

    // Open Edit Box Modal with valid department category
    const handleOpenEditBoxModal = useCallback((box) => {
        if (!box) return;
        const matchedDept = departments.find(
            (d) => d.name.toLowerCase() === (box.category || '').toLowerCase()
        );
        const validCategory = matchedDept
            ? matchedDept.name
            : departments.some((d) => d.name === box.category)
                ? box.category
                : departments[0]?.name || 'IT';

        setEditingBoxModal({
            ...box,
            category: validCategory,
        });
    }, [departments]);

    // Save Box Properties
    const handleSaveBoxModal = useCallback((formData) => {
        const updated = roomBoxes.map((b) =>
            b.id === formData.id
                ? {
                      ...b,
                      ...formData,
                      zoneId: formData.name || b.zoneId,
                      category: formData.category || departments[0]?.name || 'IT',
                  }
                : b
        );
        saveBoxes(updated);
        setEditingBoxModal(null);
    }, [roomBoxes, departments, saveBoxes]);

    // Helper to calculate SVG coordinate from mouse event
    const getSvgCoordinates = useCallback((e) => {
        if (!svgContainerRef.current) return { x: 0, y: 0 };
        const rect = svgContainerRef.current.getBoundingClientRect();
        const clientX = e.clientX ?? (e.touches ? e.touches[0].clientX : 0);
        const clientY = e.clientY ?? (e.touches ? e.touches[0].clientY : 0);

        const rawX = ((clientX - rect.left) / rect.width) * 1024;
        const rawY = ((clientY - rect.top) / rect.height) * 768;

        return {
            x: Math.max(0, Math.min(1024, Math.round(rawX))),
            y: Math.max(0, Math.min(768, Math.round(rawY))),
        };
    }, []);

    // Mouse Down on Box
    const handleMouseDownBox = useCallback((e, box) => {
        if (viewTab !== 'edit_boxes') return;
        e.stopPropagation();
        setSelectedBoxId(box.id);

        const coords = getSvgCoordinates(e);
        setDraggedBoxId(box.id);
        setDragStartMouse(coords);
        setDragStartBoxPos({ x: box.x, y: box.y });
    }, [viewTab, getSvgCoordinates]);

    // Mouse Down on Resize Handle
    const handleMouseDownResizeHandle = useCallback((e, box, handle) => {
        if (viewTab !== 'edit_boxes') return;
        e.stopPropagation();
        setSelectedBoxId(box.id);

        const coords = getSvgCoordinates(e);
        setResizingInfo({
            boxId: box.id,
            handle,
            startMouse: coords,
            startBox: { x: box.x, y: box.y, w: box.w, h: box.h },
        });
    }, [viewTab, getSvgCoordinates]);

    // Mouse Move on SVG
    const handleSvgMouseMove = useCallback(
        (e) => {
            if (viewTab !== 'edit_boxes') return;
            const coords = getSvgCoordinates(e);

            // Handle Box Move Dragging
            if (draggedBoxId) {
                const dx = coords.x - dragStartMouse.x;
                const dy = coords.y - dragStartMouse.y;
                let newX = dragStartBoxPos.x + dx;
                let newY = dragStartBoxPos.y + dy;

                if (snapToGrid) {
                    newX = Math.round(newX / 5) * 5;
                    newY = Math.round(newY / 5) * 5;
                }

                newX = Math.max(0, Math.min(1024 - 40, newX));
                newY = Math.max(0, Math.min(768 - 40, newY));

                setRoomBoxes((prev) =>
                    prev.map((b) => (b.id === draggedBoxId ? { ...b, x: newX, y: newY } : b))
                );
                return;
            }

            // Handle Box Resizing
            if (resizingInfo) {
                const { boxId, handle, startMouse, startBox } = resizingInfo;
                const dx = coords.x - startMouse.x;
                const dy = coords.y - startMouse.y;

                let { x, y, w, h } = startBox;

                if (handle.includes('e')) w = Math.max(40, startBox.w + dx);
                if (handle.includes('s')) h = Math.max(30, startBox.h + dy);
                if (handle.includes('w')) {
                    const newW = Math.max(40, startBox.w - dx);
                    x = startBox.x + (startBox.w - newW);
                    w = newW;
                }
                if (handle.includes('n')) {
                    const newH = Math.max(30, startBox.h - dy);
                    y = startBox.y + (startBox.h - newH);
                    h = newH;
                }

                if (snapToGrid) {
                    x = Math.round(x / 5) * 5;
                    y = Math.round(y / 5) * 5;
                    w = Math.round(w / 5) * 5;
                    h = Math.round(h / 5) * 5;
                }

                setRoomBoxes((prev) =>
                    prev.map((b) => (b.id === boxId ? { ...b, x, y, w, h } : b))
                );
                return;
            }

            // Handle Drawing New Box Drag
            if (isDrawingNewBox && drawingStart) {
                setDrawingCurrent(coords);
            }
        },
        [viewTab, draggedBoxId, dragStartMouse, dragStartBoxPos, resizingInfo, isDrawingNewBox, drawingStart, snapToGrid, getSvgCoordinates]
    );

    // Mouse Up on SVG
    const handleSvgMouseUp = useCallback(() => {
        if (draggedBoxId || resizingInfo) {
            saveBoxes(roomBoxes);
            setDraggedBoxId(null);
            setResizingInfo(null);
        }

        if (isDrawingNewBox && drawingStart && drawingCurrent) {
            const x = Math.min(drawingStart.x, drawingCurrent.x);
            const y = Math.min(drawingStart.y, drawingCurrent.y);
            const w = Math.max(40, Math.abs(drawingCurrent.x - drawingStart.x));
            const h = Math.max(30, Math.abs(drawingCurrent.y - drawingStart.y));

            if (w > 20 && h > 20) {
                const newId = `box_${Date.now()}`;
                const newBox = {
                    id: newId,
                    name: `Custom Room ${roomBoxes.length + 1}`,
                    zoneId: `Custom Zone ${roomBoxes.length + 1}`,
                    x,
                    y,
                    w,
                    h,
                    color: '#6366f1',
                    category: departments[0]?.name || 'IT',
                    description: 'Custom drawn room zone sandbox.',
                };
                const updated = [...roomBoxes, newBox];
                saveBoxes(updated);
                setSelectedBoxId(newId);
                setEditingBoxModal(newBox);
            }

            setIsDrawingNewBox(false);
            setDrawingStart(null);
            setDrawingCurrent(null);
        }
    }, [draggedBoxId, resizingInfo, isDrawingNewBox, drawingStart, drawingCurrent, roomBoxes, departments, saveBoxes]);

    const selectedBox = roomBoxes.find((b) => b.id === selectedBoxId) || null;

    return {
        roomBoxes,
        setRoomBoxes,
        saveBoxes,
        selectedBoxId,
        setSelectedBoxId,
        hoveredBoxId,
        setHoveredBoxId,
        selectedBox,
        editingBoxModal,
        setEditingBoxModal,
        isDrawingNewBox,
        setIsDrawingNewBox,
        drawingStart,
        setDrawingStart,
        drawingCurrent,
        setDrawingCurrent,
        snapToGrid,
        setSnapToGrid,
        svgContainerRef,
        handleResetDefaults,
        handleAddNewBox,
        handleDeleteBox,
        handleOpenEditBoxModal,
        handleSaveBoxModal,
        handleMouseDownBox,
        handleMouseDownResizeHandle,
        handleSvgMouseMove,
        handleSvgMouseUp,
        getSvgCoordinates,
    };
}
