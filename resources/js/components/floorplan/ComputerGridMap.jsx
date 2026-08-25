import React, { useState, useEffect, useMemo, useCallback } from 'react';
import api from '@/lib/api';
import { hasPermission } from '@/lib/permissions';

import MapHeader from './MapHeader';
import MapToolbar from './MapToolbar';
import MapCanvas from './MapCanvas';
import WorkstationInspectorModal from './modals/WorkstationInspectorModal';
import ClearFloorModal from './modals/ClearFloorModal';
import MountComputerModal from './modals/MountComputerModal';
import AssignEmployeeModal from './modals/AssignEmployeeModal';
import SpecDetailsModal from '../specs/SpecDetailsModal';

import useFloorPlanData from './hooks/useFloorPlanData';
import useWallDrawing from './hooks/useWallDrawing';
import useCanvasInteractions from './hooks/useCanvasInteractions';

export default function ComputerGridMap({ currentUser, initialZone = 'Main Office', onBack = null }) {
    // Modes & Room Zone
    const [mode, setMode] = useState('live'); // 'live' | 'builder'
    const [currentZone, setCurrentZone] = useState(initialZone);

    useEffect(() => {
        if (initialZone) {
            setCurrentZone(initialZone);
        }
    }, [initialZone]);

    // Modals & Selected Block Inspector State
    const [selectedBlock, setSelectedBlock] = useState(null);
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [assigningWorkstation, setAssigningWorkstation] = useState(null);
    const [empSearch, setEmpSearch] = useState('');
    const [selectedDeptFilter] = useState('All');
    const [mountingTable, setMountingTable] = useState(null);
    const [viewingSpec, setViewingSpec] = useState(null);

    const canEdit = useMemo(() => {
        return (
            !currentUser ||
            hasPermission(currentUser, 'floorplan', 'edit') ||
            hasPermission(currentUser, 'map', 'edit') ||
            currentUser?.role === 'IT Administrator'
        );
    }, [currentUser]);

    const handleViewSpec = useCallback(async (comp, emp) => {
        if (!comp && !emp) return;
        try {
            const res = await api.get('/api/computer-specs');
            const allSpecs = res.data || [];
            const found = comp?.id
                ? allSpecs.find((s) => s.id === comp.id)
                : comp?.mac_address
                ? allSpecs.find((s) => s.mac_address === comp.mac_address)
                : emp?.id
                ? allSpecs.find((s) => s.employee_id === emp.id)
                : null;

            if (found) {
                setViewingSpec(found);
                return;
            }
        } catch (e) {
            console.error('Error fetching computer specs for floorplan:', e);
        }

        const targetComp = comp || (emp?.computers && emp.computers.length > 0 ? emp.computers[0] : null);
        const targetEmp = emp || comp?.employee;

        setViewingSpec({
            id: targetComp?.id || null,
            computer_name: targetComp?.name || targetComp?.computer_name || targetComp?.ip_address || 'Workstation',
            ip_address: targetComp?.ip_address || 'N/A',
            mac_address: targetComp?.mac_address || 'N/A',
            employee_name: targetEmp?.name || 'Unassigned',
            employee_department: targetEmp?.department?.name || 'Unassigned',
            department: targetEmp?.department?.name || 'Unassigned',
            product_assignments: targetComp?.product_assignments || targetComp?.productAssignments || [],
            raw_json: targetComp?.raw_json || null,
            scan_status: targetComp?.scan_status || targetComp?.status || 'Online / Synced',
            updated_at: targetComp?.updated_at || new Date().toISOString(),
        });
    }, []);

    // 1. Wall Line Drawing & Text State Hook
    const {
        builderTool,
        setBuilderTool,
        penColor,
        setPenColor,
        penWidth,
        setPenWidth,
        drawingLineStart,
        setDrawingLineStart,
        drawingLineCurrent,
        setDrawingLineCurrent,
        drawingLineStartRef,
        textColor,
        setTextColor,
        textFontSize,
        setTextFontSize,
        editingTextModal,
        setEditingTextModal,
        inputLabelText,
        setInputLabelText,
        handleSaveTextBoxModal,
    } = useWallDrawing({ canEdit, currentZone });

    // 2. Data & CRUD Hook
    const {
        computers,
        employees,
        departments,
        elements,
        setElements,
        allElements,
        loading,
        saving,
        setSaving,
        fetchData,
        workstationElements,
        wallElements,
        textElements,
        liveFilter,
        setLiveFilter,
        floorStats,
        searchQuery,
        setSearchQuery,
        searchDropdownOpen,
        setSearchDropdownOpen,
        highlightedElemId,
        setHighlightedElemId,
        searchResults,
        handleSelectSearchResult,
        handleBulkDelete,
        handleAddBlock,
        handleDeleteBlock,
        handleUpdateBlock,
        handleClearFloor,
        handleClearAllWalls,
        handleExportPNG,
        availableComputers,
        filteredModalEmployees,
    } = useFloorPlanData({
        currentZone,
        setCurrentZone,
        canEdit,
        mountingTable,
        assigningWorkstation,
        empSearch,
        selectedDeptFilter,
        setSelectedBlock,
        setAssigningWorkstation,
        setMountingTable,
        setShowClearConfirm,
    });

    // 3. Canvas Interactions, Snapping & Drag-and-Drop Hook
    const {
        zoomScale,
        setZoomScale,
        canvasDimensions,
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
    } = useCanvasInteractions({
        canEdit,
        mode,
        builderTool,
        currentZone,
        elements,
        setElements,
        workstationElements,
        wallElements,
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
    });

    const showGridLines = true;

    return (
        <div className="w-full h-full flex-1 min-h-0 flex flex-col gap-3 select-none overflow-hidden">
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
                onBack={onBack}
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
                canvasDimensions={canvasDimensions}
                handleExpandRoom={handleExpandRoom}
                handleShrinkRoom={handleShrinkRoom}
                handleResetCanvasDimensions={handleResetCanvasDimensions}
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
                selectedLineId={selectedLineId}
                setSelectedLineId={setSelectedLineId}
                hoveredLineId={hoveredLineId}
                setHoveredLineId={setHoveredLineId}
                handleMouseDownWallLine={handleMouseDownWallLine}
                handleMouseDownWallHandle={handleMouseDownWallHandle}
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
                handleAddBlock={handleAddBlock}
                setEditingTextModal={setEditingTextModal}
                setInputLabelText={setInputLabelText}
                setMode={setMode}
            />

            {/* Modals */}
            <ClearFloorModal
                showClearConfirm={showClearConfirm}
                setShowClearConfirm={setShowClearConfirm}
                currentZone={currentZone}
                handleClearFloor={handleClearFloor}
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
                onViewSpec={handleViewSpec}
            />

            <MountComputerModal
                mountingTable={mountingTable}
                setMountingTable={setMountingTable}
                computers={availableComputers}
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

            <SpecDetailsModal
                isOpen={Boolean(viewingSpec)}
                spec={viewingSpec}
                onClose={() => setViewingSpec(null)}
            />
        </div>
    );
}
