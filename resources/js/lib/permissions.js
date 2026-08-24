export const ROLE_TEMPLATES = {
    'IT Administrator': {
        label: 'IT Administrator',
        description: 'Full administrative superuser access across all modules and user management.',
        permissions: {
            specs: { view: true, create: true, edit: true, delete: true },
            floorplan: { view: true, create: true, edit: true, delete: true },
            reports: { view: true, create: true, edit: true, delete: true },
            computers: { view: true, create: true, edit: true, delete: true },
            products: { view: true, create: true, edit: true, delete: true },
            employees: { view: true, create: true, edit: true, delete: true },
            departments: { view: true, create: true, edit: true, delete: true },
            users: { view: true, create: true, edit: true, delete: true },
            audit: { view: true, create: true, edit: true, delete: true },
        }
    },
    'Department Manager': {
        label: 'Department Manager',
        description: 'Management access for inventory, workstations, products, employees, and reports.',
        permissions: {
            specs: { view: true, create: true, edit: true, delete: false },
            floorplan: { view: true, create: true, edit: true, delete: false },
            reports: { view: true, create: true, edit: true, delete: false },
            computers: { view: true, create: true, edit: true, delete: false },
            products: { view: true, create: true, edit: true, delete: false },
            employees: { view: true, create: true, edit: true, delete: false },
            departments: { view: true, create: true, edit: true, delete: false },
            users: { view: false, create: false, edit: false, delete: false },
            audit: { view: true, create: false, edit: false, delete: false },
        }
    },
    'Inventory Auditor': {
        label: 'Inventory Auditor',
        description: 'Read-only audit & reporting access across hardware and inventory records.',
        permissions: {
            specs: { view: true, create: false, edit: false, delete: false },
            floorplan: { view: true, create: false, edit: false, delete: false },
            reports: { view: true, create: false, edit: false, delete: false },
            computers: { view: true, create: false, edit: false, delete: false },
            products: { view: true, create: false, edit: false, delete: false },
            employees: { view: true, create: false, edit: false, delete: false },
            departments: { view: true, create: false, edit: false, delete: false },
            users: { view: false, create: false, edit: false, delete: false },
            audit: { view: false, create: false, edit: false, delete: false },
        }
    },
    'Support Staff': {
        label: 'Support Staff',
        description: 'Standard operational access for computer specs and product assignments.',
        permissions: {
            specs: { view: true, create: true, edit: true, delete: false },
            floorplan: { view: true, create: true, edit: true, delete: false },
            reports: { view: true, create: false, edit: false, delete: false },
            computers: { view: true, create: true, edit: true, delete: false },
            products: { view: true, create: true, edit: false, delete: false },
            employees: { view: true, create: false, edit: false, delete: false },
            departments: { view: true, create: false, edit: false, delete: false },
            users: { view: false, create: false, edit: false, delete: false },
            audit: { view: false, create: false, edit: false, delete: false },
        }
    }
};

const CUSTOM_ROLES_KEY = 'ga_custom_role_templates';

export function getCustomRoles() {
    try {
        const stored = localStorage.getItem(CUSTOM_ROLES_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch {
        return {};
    }
}

export function getAllRoleTemplates() {
    const custom = getCustomRoles();
    return {
        ...ROLE_TEMPLATES,
        ...custom,
    };
}

export function saveRoleTemplate(roleName, description, permissions) {
    if (!roleName || !roleName.trim()) return;
    const custom = getCustomRoles();
    custom[roleName.trim()] = {
        label: roleName.trim(),
        description: description || 'Custom created role template.',
        permissions,
        isCustom: true,
    };
    localStorage.setItem(CUSTOM_ROLES_KEY, JSON.stringify(custom));
    window.dispatchEvent(new Event('role_templates_updated'));
}

export function deleteRoleTemplate(roleName) {
    const custom = getCustomRoles();
    if (custom[roleName]) {
        delete custom[roleName];
        localStorage.setItem(CUSTOM_ROLES_KEY, JSON.stringify(custom));
        window.dispatchEvent(new Event('role_templates_updated'));
    }
}

export function getRoleTemplatePermissions(roleName) {
    const templates = getAllRoleTemplates();
    if (templates[roleName]) {
        return templates[roleName].permissions;
    }
    return ROLE_TEMPLATES['Support Staff'].permissions;
}

/**
 * Helper function to check if a user has access to a specific module & action.
 *
 * @param {Object|null} currentUser
 * @param {string} moduleKey - 'specs' | 'floorplan' | 'reports' | 'computers' | 'products' | 'employees' | 'departments' | 'users' | 'audit'
 * @param {string} actionKey - 'view' | 'create' | 'edit' | 'delete'
 * @returns {boolean}
 */
export function hasPermission(currentUser, moduleKey, actionKey = 'view') {
    if (!currentUser) return true;

    // IT Administrator role has full access across all modules
    if (currentUser.role === 'IT Administrator') return true;

    // Check custom granted permissions matrix
    const permissions = currentUser.permissions;
    if (permissions) {
        if (permissions[moduleKey] !== undefined) {
            return Boolean(permissions[moduleKey]?.[actionKey]);
        }
        // Aliasing map <-> floorplan for legacy user records
        if (moduleKey === 'floorplan' && permissions['map'] !== undefined) {
            return Boolean(permissions['map']?.[actionKey]);
        }
        if (moduleKey === 'map' && permissions['floorplan'] !== undefined) {
            return Boolean(permissions['floorplan']?.[actionKey]);
        }
    }

    // Role Template Inheritance fallback
    const templates = getAllRoleTemplates();
    const inheritedTemplate = templates[currentUser.role]?.permissions;
    if (inheritedTemplate) {
        if (inheritedTemplate[moduleKey] !== undefined) {
            return Boolean(inheritedTemplate[moduleKey]?.[actionKey]);
        }
        if (moduleKey === 'floorplan' && inheritedTemplate['map'] !== undefined) {
            return Boolean(inheritedTemplate['map']?.[actionKey]);
        }
    }

    // Default support staff fallback rules
    if (moduleKey === 'users' || moduleKey === 'audit') return false;
    if (actionKey === 'delete') return false;
    return true;
}
