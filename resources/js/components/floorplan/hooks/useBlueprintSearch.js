import { useState, useMemo, useCallback } from 'react';

export default function useBlueprintSearch({ roomBoxes = [], allElements = [] }) {
    const [searchQuery, setSearchQuery] = useState('');

    // Compute computer count for any room box
    const getRoomComputerCount = useCallback(
        (box) => {
            if (!box) return 0;
            const boxZoneKey = (box.zoneId || box.name || '').toLowerCase().trim();
            const boxNameKey = (box.name || '').toLowerCase().trim();
            return allElements.filter((el) => {
                const elZone = (el.zone || '').toLowerCase().trim();
                const isMatch = elZone === boxZoneKey || elZone === boxNameKey;
                const hasComputer = Boolean(el.computer_id || (el.type === 'table' && el.computer));
                return isMatch && hasComputer;
            }).length;
        },
        [allElements]
    );

    // Deep Match: Check if room box matches search query (Room Name, Department, Employee Name, PC Name, IP)
    const checkRoomMatchesQuery = useCallback(
        (box, query) => {
            if (!query || !query.trim()) return false;
            const q = query.toLowerCase().trim();

            // 1. Direct match on Room Name or Department Category
            const nameMatch = (box.name || '').toLowerCase().includes(q);
            const deptMatch = (box.category || '').toLowerCase().includes(q);
            if (nameMatch || deptMatch) return true;

            // 2. Match against Workstation Items located inside this room
            const boxZoneKey = (box.zoneId || box.name || '').toLowerCase().trim();
            const boxNameKey = (box.name || '').toLowerCase().trim();

            return allElements.some((el) => {
                const elZone = (el.zone || '').toLowerCase().trim();
                const isInThisRoom = elZone === boxZoneKey || elZone === boxNameKey;
                if (!isInThisRoom) return false;

                const empName = el.employee?.name?.toLowerCase() || '';
                const empDept = el.employee?.department?.name?.toLowerCase() || '';
                const compName = el.computer?.name?.toLowerCase() || '';
                const compIp = el.computer?.ip_address?.toLowerCase() || '';

                return empName.includes(q) || empDept.includes(q) || compName.includes(q) || compIp.includes(q);
            });
        },
        [allElements]
    );

    // Get matching detail summary for search highlight pill
    const getRoomMatchedItemInfo = useCallback(
        (box, query) => {
            if (!query || !query.trim()) return null;
            const q = query.toLowerCase().trim();

            const boxZoneKey = (box.zoneId || box.name || '').toLowerCase().trim();
            const boxNameKey = (box.name || '').toLowerCase().trim();

            const matchedElem = allElements.find((el) => {
                const elZone = (el.zone || '').toLowerCase().trim();
                const isInThisRoom = elZone === boxZoneKey || elZone === boxNameKey;
                if (!isInThisRoom) return false;

                const empName = el.employee?.name?.toLowerCase() || '';
                const compName = el.computer?.name?.toLowerCase() || '';
                const compIp = el.computer?.ip_address?.toLowerCase() || '';

                return empName.includes(q) || compName.includes(q) || compIp.includes(q);
            });

            if (!matchedElem) return null;
            if (matchedElem.employee?.name?.toLowerCase().includes(q)) {
                return { label: `User: ${matchedElem.employee.name}`, type: 'employee' };
            }
            if (matchedElem.computer?.name?.toLowerCase().includes(q)) {
                return { label: `PC: ${matchedElem.computer.name}`, type: 'computer' };
            }
            if (matchedElem.computer?.ip_address?.toLowerCase().includes(q)) {
                return { label: `IP: ${matchedElem.computer.ip_address}`, type: 'ip' };
            }
            return null;
        },
        [allElements]
    );

    // Filter boxes by search query
    const filteredBoxes = useMemo(() => {
        if (!searchQuery.trim()) return roomBoxes;
        return roomBoxes.filter((b) => checkRoomMatchesQuery(b, searchQuery));
    }, [roomBoxes, searchQuery, checkRoomMatchesQuery]);

    return {
        searchQuery,
        setSearchQuery,
        getRoomComputerCount,
        checkRoomMatchesQuery,
        getRoomMatchedItemInfo,
        filteredBoxes,
    };
}
