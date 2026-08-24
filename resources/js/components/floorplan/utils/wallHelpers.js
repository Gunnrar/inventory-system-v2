/**
 * Helper utilities for Floor Plan Wall Lines & Layout Geometry
 */

export const GRID_STEP = 24;
export const CANVAS_MIN_X = 20;
export const CANVAS_MIN_Y = 20;
export const POINT_SNAP_THRESHOLD = 16;
export const AXIS_SNAP_THRESHOLD = 12;
export const STRAIGHT_SNAP_THRESHOLD = 16;

export const DEFAULT_CANVAS_WIDTH = 1600;
export const DEFAULT_CANVAS_HEIGHT = 1000;

/**
 * Extract parsed coordinates, color, and thickness from a wall element.
 */
export function getWallCoords(wall, maxBounds = { width: DEFAULT_CANVAS_WIDTH, height: DEFAULT_CANVAS_HEIGHT }) {
    let x1 = wall.x ?? 0;
    let y1 = wall.y ?? 0;
    let x2 = (wall.x ?? 0) + (wall.width || 1);
    let y2 = (wall.y ?? 0) + (wall.height || 1);
    let color = '#0f172a';
    let thickness = 4;

    try {
        if (wall.label) {
            const parsed = typeof wall.label === 'string' ? JSON.parse(wall.label) : wall.label;
            if (parsed.x1 !== undefined) x1 = Number(parsed.x1);
            if (parsed.y1 !== undefined) y1 = Number(parsed.y1);
            if (parsed.x2 !== undefined) x2 = Number(parsed.x2);
            if (parsed.y2 !== undefined) y2 = Number(parsed.y2);
            if (parsed.color) color = parsed.color;
            if (parsed.thickness) thickness = Number(parsed.thickness);
        }
    } catch (e) {
        // Fallback to bounding box
    }

    const maxX = maxBounds?.width ? maxBounds.width - 20 : 1580;
    const maxY = maxBounds?.height ? maxBounds.height - 20 : 980;

    return {
        x1: Math.min(maxX, Math.max(CANVAS_MIN_X, x1)),
        y1: Math.min(maxY, Math.max(CANVAS_MIN_Y, y1)),
        x2: Math.min(maxX, Math.max(CANVAS_MIN_X, x2)),
        y2: Math.min(maxY, Math.max(CANVAS_MIN_Y, y2)),
        color,
        thickness,
    };
}

/**
 * Construct standard API payload for a wall element.
 */
export function buildWallPayload(
    x1,
    y1,
    x2,
    y2,
    color = '#0f172a',
    thickness = 4,
    zone = 'Main Office',
    maxBounds = { width: DEFAULT_CANVAS_WIDTH, height: DEFAULT_CANVAS_HEIGHT }
) {
    const maxX = maxBounds?.width ? maxBounds.width - 20 : 1580;
    const maxY = maxBounds?.height ? maxBounds.height - 20 : 980;

    const clampedX1 = Math.min(maxX, Math.max(CANVAS_MIN_X, x1));
    const clampedY1 = Math.min(maxY, Math.max(CANVAS_MIN_Y, y1));
    const clampedX2 = Math.min(maxX, Math.max(CANVAS_MIN_X, x2));
    const clampedY2 = Math.min(maxY, Math.max(CANVAS_MIN_Y, y2));

    const wallLabel = {
        x1: Number(clampedX1.toFixed(1)),
        y1: Number(clampedY1.toFixed(1)),
        x2: Number(clampedX2.toFixed(1)),
        y2: Number(clampedY2.toFixed(1)),
        color,
        thickness,
    };

    return {
        type: 'wall',
        label: JSON.stringify(wallLabel),
        x: Math.round(Math.min(clampedX1, clampedX2)),
        y: Math.round(Math.min(clampedY1, clampedY2)),
        width: Math.max(1, Math.round(Math.abs(clampedX2 - clampedX1))),
        height: Math.max(1, Math.round(Math.abs(clampedY2 - clampedY1))),
        rotation: 0,
        zone,
    };
}

/**
 * Snap single point to 24px grid, anchor straight angles, and adjacent walls.
 */
export function snapPoint({
    rawX,
    rawY,
    anchor = null,
    wallElements = [],
    excludeWallId = null,
    snapToGrid = true,
    maxBounds = { width: DEFAULT_CANVAS_WIDTH, height: DEFAULT_CANVAS_HEIGHT },
}) {
    let finalX = rawX;
    let finalY = rawY;
    let guideX = null;
    let guideY = null;
    let pointSnapped = false;

    // 1. Check vertex snapping to other walls
    for (const otherWall of wallElements) {
        if (otherWall.id === excludeWallId) continue;
        const other = getWallCoords(otherWall, maxBounds);

        const d1 = Math.hypot(rawX - other.x1, rawY - other.y1);
        if (d1 < POINT_SNAP_THRESHOLD) {
            finalX = other.x1;
            finalY = other.y1;
            pointSnapped = true;
            guideX = other.x1;
            guideY = other.y1;
            break;
        }

        const d2 = Math.hypot(rawX - other.x2, rawY - other.y2);
        if (d2 < POINT_SNAP_THRESHOLD) {
            finalX = other.x2;
            finalY = other.y2;
            pointSnapped = true;
            guideX = other.x2;
            guideY = other.y2;
            break;
        }
    }

    // 2. If not snapped to a point, check axis snapping with other walls
    if (!pointSnapped) {
        for (const otherWall of wallElements) {
            if (otherWall.id === excludeWallId) continue;
            const other = getWallCoords(otherWall, maxBounds);

            if (guideX === null) {
                if (Math.abs(rawX - other.x1) < AXIS_SNAP_THRESHOLD) {
                    finalX = other.x1;
                    guideX = other.x1;
                } else if (Math.abs(rawX - other.x2) < AXIS_SNAP_THRESHOLD) {
                    finalX = other.x2;
                    guideX = other.x2;
                }
            }

            if (guideY === null) {
                if (Math.abs(rawY - other.y1) < AXIS_SNAP_THRESHOLD) {
                    finalY = other.y1;
                    guideY = other.y1;
                } else if (Math.abs(rawY - other.y2) < AXIS_SNAP_THRESHOLD) {
                    finalY = other.y2;
                    guideY = other.y2;
                }
            }
        }
    }

    // 3. Check straight line snapping with anchor (horizontal / vertical lock)
    if (anchor) {
        if (guideX === null && Math.abs(rawX - anchor.x) < STRAIGHT_SNAP_THRESHOLD) {
            finalX = anchor.x;
            guideX = anchor.x;
        }
        if (guideY === null && Math.abs(rawY - anchor.y) < STRAIGHT_SNAP_THRESHOLD) {
            finalY = anchor.y;
            guideY = anchor.y;
        }
    }

    // 4. Default to 24px grid snap if not already snapped to another element or axis
    if (snapToGrid) {
        if (guideX === null) {
            finalX = Math.round(rawX / GRID_STEP) * GRID_STEP;
        }
        if (guideY === null) {
            finalY = Math.round(rawY / GRID_STEP) * GRID_STEP;
        }
    }

    const maxX = maxBounds?.width ? maxBounds.width - 20 : 1580;
    const maxY = maxBounds?.height ? maxBounds.height - 20 : 980;

    // Clamp to canvas bounds
    finalX = Math.min(maxX, Math.max(CANVAS_MIN_X, finalX));
    finalY = Math.min(maxY, Math.max(CANVAS_MIN_Y, finalY));

    return {
        x: Math.round(finalX),
        y: Math.round(finalY),
        guideX,
        guideY,
    };
}
