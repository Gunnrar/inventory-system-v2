import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import ComputerGridMap from './ComputerGridMap';
import useBlueprintBoxes from './hooks/useBlueprintBoxes';
import useBlueprintSearch from './hooks/useBlueprintSearch';
import BlueprintHeader from './blueprint/BlueprintHeader';
import BlueprintActionBar from './blueprint/BlueprintActionBar';
import BlueprintSvgCanvas from './blueprint/BlueprintSvgCanvas';
import BlueprintSidebar from './blueprint/BlueprintSidebar';
import EditRoomBoxModal from './modals/EditRoomBoxModal';

export default function FloorPlanInteractiveView({ currentUser }) {
    // Top Level Tabs: 'live' | 'edit_boxes'
    const [viewTab, setViewTab] = useState('live');

    // Room Sandbox Active State (if set, renders ComputerGridMap for that zone)
    const [activeSandboxZone, setActiveSandboxZone] = useState(null);

    // All Floor Plan Elements & Departments
    const [allElements, setAllElements] = useState([]);
    const [departments, setDepartments] = useState([]);

    useEffect(() => {
        const fetchFloorElements = async () => {
            try {
                const [elemRes, deptRes] = await Promise.all([
                    api.get('/api/floor-plan-elements?zone=all'),
                    api.get('/api/departments'),
                ]);
                setAllElements(elemRes.data || []);
                setDepartments(deptRes.data || []);
            } catch (err) {
                console.error('Failed to load floor elements & departments for room directory:', err);
            }
        };
        fetchFloorElements();
    }, [activeSandboxZone]);

    // Transparent Room Boxes & Interaction State Hook
    const {
        roomBoxes,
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
        handleAddNewBox,
        handleDeleteBox,
        handleOpenEditBoxModal,
        handleSaveBoxModal,
        handleMouseDownBox,
        handleMouseDownResizeHandle,
        handleSvgMouseMove,
        handleSvgMouseUp,
        getSvgCoordinates,
    } = useBlueprintBoxes({ departments, viewTab });

    // Deep Search Hook across Rooms, Staff, Computers, IPs
    const {
        searchQuery,
        setSearchQuery,
        getRoomComputerCount,
        checkRoomMatchesQuery,
        getRoomMatchedItemInfo,
        filteredBoxes,
    } = useBlueprintSearch({ roomBoxes, allElements });

    // If in Active Room Sandbox: Render Workstation Map Sandbox for that Room
    if (activeSandboxZone) {
        return (
            <div className="w-full h-full flex-1 flex flex-col min-h-0 space-y-3 animate-in fade-in duration-150">
                <ComputerGridMap
                    currentUser={currentUser}
                    initialZone={activeSandboxZone}
                    onBack={() => setActiveSandboxZone(null)}
                />
            </div>
        );
    }

    // Master Floor Plan Blueprint View
    return (
        <div className="flex-1 min-h-0 overflow-y-auto animate-in fade-in duration-200 pr-1 no-scrollbar">
            {/* Top Header Card */}
            <BlueprintHeader
                viewTab={viewTab}
                setViewTab={setViewTab}
                setSelectedBoxId={setSelectedBoxId}
                setIsDrawingNewBox={setIsDrawingNewBox}
            />

            {/* Mode-Specific Action Bar */}
            <BlueprintActionBar
                viewTab={viewTab}
                setViewTab={setViewTab}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                handleAddNewBox={handleAddNewBox}
                snapToGrid={snapToGrid}
                setSnapToGrid={setSnapToGrid}
                saveBoxes={saveBoxes}
                roomBoxes={roomBoxes}
            />

            {/* Main Interactive Canvas & Zone Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* SVG Blueprint Canvas */}
                <BlueprintSvgCanvas
                    svgContainerRef={svgContainerRef}
                    viewTab={viewTab}
                    isDrawingNewBox={isDrawingNewBox}
                    handleSvgMouseMove={handleSvgMouseMove}
                    handleSvgMouseUp={handleSvgMouseUp}
                    getSvgCoordinates={getSvgCoordinates}
                    setDrawingStart={setDrawingStart}
                    setDrawingCurrent={setDrawingCurrent}
                    setSelectedBoxId={setSelectedBoxId}
                    filteredBoxes={filteredBoxes}
                    selectedBoxId={selectedBoxId}
                    hoveredBoxId={hoveredBoxId}
                    setHoveredBoxId={setHoveredBoxId}
                    searchQuery={searchQuery}
                    checkRoomMatchesQuery={checkRoomMatchesQuery}
                    getRoomMatchedItemInfo={getRoomMatchedItemInfo}
                    getRoomComputerCount={getRoomComputerCount}
                    setActiveSandboxZone={setActiveSandboxZone}
                    handleMouseDownBox={handleMouseDownBox}
                    handleMouseDownResizeHandle={handleMouseDownResizeHandle}
                    drawingStart={drawingStart}
                    drawingCurrent={drawingCurrent}
                />

                {/* Right Inspector / Room Directory Sidebar */}
                <BlueprintSidebar
                    viewTab={viewTab}
                    selectedBox={selectedBox}
                    setSelectedBoxId={setSelectedBoxId}
                    handleOpenEditBoxModal={handleOpenEditBoxModal}
                    setActiveSandboxZone={setActiveSandboxZone}
                    handleDeleteBox={handleDeleteBox}
                    filteredBoxes={filteredBoxes}
                    getRoomComputerCount={getRoomComputerCount}
                    getRoomMatchedItemInfo={getRoomMatchedItemInfo}
                    checkRoomMatchesQuery={checkRoomMatchesQuery}
                    searchQuery={searchQuery}
                    selectedBoxId={selectedBoxId}
                    setHoveredBoxId={setHoveredBoxId}
                    hoveredBoxId={hoveredBoxId}
                />
            </div>

            {/* Edit Room Box Properties Modal */}
            <EditRoomBoxModal
                editingBoxModal={editingBoxModal}
                setEditingBoxModal={setEditingBoxModal}
                departments={departments}
                handleSaveBoxModal={handleSaveBoxModal}
            />
        </div>
    );
}
