import { useState, useEffect, useMemo, useCallback } from 'react';
import api from '@/lib/api';

export default function useFloorPlanData({
    currentZone,
    setCurrentZone,
    canEdit,
    selectedElemIds = [],
    setSelectedElemIds,
    canvasRef,
    mountingTable,
    assigningWorkstation,
    empSearch = '',
    selectedDeptFilter = 'All',
    setSelectedBlock,
    setAssigningWorkstation,
    setMountingTable,
    setShowClearConfirm,
}) {
    const [computers, setComputers] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [elements, setElements] = useState([]);
    const [allElements, setAllElements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Live Floor Occupancy & Health Filter State
    const [liveFilter, setLiveFilter] = useState('all'); // 'all' | 'occupied' | 'vacant' | 'online' | 'offline'

    // Workstation Search & Auto-Highlight State
    const [searchQuery, setSearchQuery] = useState('');
    const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
    const [highlightedElemId, setHighlightedElemId] = useState(null);

    const fetchData = useCallback(
        async (isInitial = false) => {
            if (isInitial) setLoading(true);
            try {
                const [compRes, empRes, deptRes, elemRes, allElemRes] = await Promise.all([
                    api.get('/api/computers'),
                    api.get('/api/employees'),
                    api.get('/api/departments'),
                    api.get(`/api/floor-plan-elements?zone=${encodeURIComponent(currentZone)}`),
                    api.get('/api/floor-plan-elements?zone=all'),
                ]);
                const depts = deptRes.data || [];
                setComputers(compRes.data || []);
                setEmployees(empRes.data || []);
                setDepartments(depts);
                setElements(elemRes.data || []);
                setAllElements(allElemRes.data || []);

                if (depts.length > 0 && !currentZone) {
                    setCurrentZone(depts[0].name);
                }
            } catch (err) {
                console.error('Failed to load canvas sandbox data:', err);
            } finally {
                if (isInitial) setLoading(false);
            }
        },
        [currentZone, setCurrentZone]
    );

    useEffect(() => {
        fetchData(true);
    }, [fetchData]);

    // Separate Elements by Type
    const workstationElements = useMemo(() => {
        return elements.filter((el) => el.type === 'table' || !el.type);
    }, [elements]);

    const wallElements = useMemo(() => {
        return elements.filter((el) => el.type === 'wall' || el.type === 'line');
    }, [elements]);

    const textElements = useMemo(() => {
        return elements.filter((el) => el.type === 'text' || el.type === 'label');
    }, [elements]);

    // Live Floor Statistics
    const floorStats = useMemo(() => {
        const total = workstationElements.length;
        const occupied = workstationElements.filter((el) => Boolean(el.employee)).length;
        const vacant = total - occupied;
        const online = workstationElements.filter((el) => {
            const comp = el.computer;
            return comp && (comp.scan_status === 'scanned' || comp.scan_status === 'online' || comp.status === 'Online');
        }).length;
        const offline = workstationElements.filter((el) => {
            const comp = el.computer;
            return comp && !(comp.scan_status === 'scanned' || comp.scan_status === 'online' || comp.status === 'Online');
        }).length;
        return { total, occupied, vacant, online, offline };
    }, [workstationElements]);

    // Workstation Search Filter Computation
    const searchResults = useMemo(() => {
        if (!searchQuery.trim()) return [];
        const q = searchQuery.toLowerCase().trim();
        return workstationElements.filter((el) => {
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
            setHighlightedElemId((prev) => (prev === elem.id ? null : prev));
        }, 8000);
    };

    // Bulk Delete Selected Workstations
    const handleBulkDelete = async () => {
        if (!canEdit || selectedElemIds.length === 0) return;
        setSaving(true);
        try {
            await Promise.all(selectedElemIds.map((id) => api.delete(`/api/floor-plan-elements/${id}`)));
            await fetchData(false);
            if (setSelectedElemIds) setSelectedElemIds([]);
        } catch (err) {
            console.error('Failed bulk element deletion:', err);
        } finally {
            setSaving(false);
        }
    };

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
            if (setSelectedBlock) setSelectedBlock(null);
            if (setSelectedElemIds) setSelectedElemIds((prev) => prev.filter((item) => item !== id));
        } catch (err) {
            console.error('Failed to delete block:', err);
        } finally {
            setSaving(false);
        }
    };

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
            if (setSelectedBlock) setSelectedBlock(null);
            if (setAssigningWorkstation) setAssigningWorkstation(null);
            if (setMountingTable) setMountingTable(null);
        } catch (err) {
            console.error('Failed to update canvas block:', err);
        } finally {
            setSaving(false);
        }
    };

    // Clear All Workstation Elements on Current Floor
    const handleClearFloor = async () => {
        if (!canEdit) return;
        setSaving(true);
        try {
            await Promise.all(elements.map((el) => api.delete(`/api/floor-plan-elements/${el.id}`)));
            await fetchData(false);
            if (setSelectedBlock) setSelectedBlock(null);
            if (setSelectedElemIds) setSelectedElemIds([]);
            if (setShowClearConfirm) setShowClearConfirm(false);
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
            await Promise.all(wallElements.map((w) => api.delete(`/api/floor-plan-elements/${w.id}`)));
            await fetchData(false);
        } catch (err) {
            console.error('Failed to clear wall lines:', err);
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

        wallElements.forEach((wall) => {
            let x1 = wall.x,
                y1 = wall.y,
                x2 = wall.x + (wall.width || 1),
                y2 = wall.y + (wall.height || 1);
            let color = '#0f172a',
                thickness = 4;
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

        textElements.forEach((txt) => {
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

        workstationElements.forEach((elem) => {
            const comp = elem.computer;
            const emp = elem.employee;
            const isOnline =
                comp && (comp.scan_status === 'scanned' || comp.scan_status === 'online' || comp.status === 'Online');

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
            ctx.fillText(comp ? comp.name || comp.ip_address : 'Workstation', left + 46, top + 30);

            ctx.fillStyle = emp ? '#059669' : '#64748b';
            ctx.font = '12px sans-serif';
            ctx.fillText(emp ? emp.name : 'Vacant Seat', left + 46, top + 54);
        });

        const a = document.createElement('a');
        a.download = `Office_Floor_Plan_${currentZone.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
    };

    // Calculate all computer IDs and employee IDs currently mounted/assigned
    const assignedComputerIds = useMemo(() => {
        const ids = new Set();
        (allElements.length > 0 ? allElements : elements).forEach((el) => {
            if (el.computer_id) ids.add(Number(el.computer_id));
            if (el.computer?.id) ids.add(Number(el.computer.id));
        });
        return ids;
    }, [allElements, elements]);

    const assignedEmployeeIds = useMemo(() => {
        const ids = new Set();
        (allElements.length > 0 ? allElements : elements).forEach((el) => {
            if (el.employee_id) ids.add(Number(el.employee_id));
            if (el.employee?.id) ids.add(Number(el.employee.id));
        });
        return ids;
    }, [allElements, elements]);

    // Available unmounted computers for mounting modal.
    // A PC is "available" only if it is not mounted on another workstation AND
    // not already assigned to an employee in inventory — it must be unassigned
    // before it can be mounted somewhere new. The currently-mounted PC (the one
    // being edited) is kept so it can be re-mounted.
    const availableComputers = useMemo(() => {
        return computers.filter((comp) => {
            const compId = Number(comp.id);
            const isEditing = compId !== Number(mountingTable?.computer_id);

            // Already mounted on a different workstation
            if (assignedComputerIds.has(compId) && isEditing) {
                return false;
            }

            // Already assigned to an employee in inventory
            const hasOwner = Boolean(comp.employee_id || comp.employee?.id);
            if (hasOwner && isEditing) {
                return false;
            }

            return true;
        });
    }, [computers, assignedComputerIds, mountingTable]);

    // Filter available unassigned employees for the assign modal.
    // An employee is "available" only if they are not seated at another
    // workstation AND do not already own a computer in inventory — they must be
    // unassigned first. The employee currently at this workstation (the one being
    // edited) is kept so the seat's assignment isn't hidden.
    const filteredAllocatableEmployees = useMemo(() => {
        return employees.filter((emp) => {
            const empId = Number(emp.id);
            const isCurrent = empId !== Number(assigningWorkstation?.employee_id);

            if (assignedEmployeeIds.has(empId) && isCurrent) {
                return false;
            }

            const hasComputer = Boolean(
                (emp.computers && emp.computers.length > 0) || emp.computer_id
            );
            if (hasComputer && isCurrent) {
                return false;
            }

            const matchesDept =
                selectedDeptFilter === 'All' || String(emp.department_id) === String(selectedDeptFilter);
            const q = empSearch.toLowerCase().trim();
            const matchesQuery =
                !q ||
                emp.name.toLowerCase().includes(q) ||
                (emp.department?.name && emp.department.name.toLowerCase().includes(q));
            return matchesDept && matchesQuery;
        });
    }, [employees, assignedEmployeeIds, assigningWorkstation, selectedDeptFilter, empSearch]);

    return {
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
        assignedComputerIds,
        assignedEmployeeIds,
        availableComputers,
        filteredModalEmployees: filteredAllocatableEmployees,
    };
}
