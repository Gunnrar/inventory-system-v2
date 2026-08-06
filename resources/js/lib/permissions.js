/**
 * Helper function to check if a user has access to a specific module & action.
 *
 * @param {Object|null} currentUser
 * @param {string} moduleKey - 'specs' | 'reports' | 'computers' | 'products' | 'employees' | 'departments' | 'users'
 * @param {string} actionKey - 'view' | 'create' | 'edit' | 'delete'
 * @returns {boolean}
 */
export function hasPermission(currentUser, moduleKey, actionKey = 'view') {
    if (!currentUser) return false;

    // IT Administrator role has full access across all modules
    if (currentUser.role === 'IT Administrator') return true;

    // Check custom granted permissions matrix
    const permissions = currentUser.permissions;
    if (permissions && permissions[moduleKey] !== undefined) {
        return Boolean(permissions[moduleKey]?.[actionKey]);
    }

    // Default support staff fallback rules
    if (moduleKey === 'users') return false;
    if (actionKey === 'delete') return false;
    return true;
}
