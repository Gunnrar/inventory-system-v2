<?php

namespace App\Traits;

use App\Models\User;
use Illuminate\Http\Request;

trait AuthorizesPermissions
{
    protected function checkPermission(Request $request, string $module, string $action): void
    {
        $userId = $request->session()->get('user_id');
        $user = null;

        if ($userId) {
            $user = User::find($userId);
        } elseif ($request->user()) {
            $user = $request->user();
        }

        // Fallback in local or testing environment if session user is unassigned
        if (! $user && app()->environment(['local', 'testing'])) {
            $user = User::where('role', 'IT Administrator')->first() ?? User::first();
        }

        if (! $user) {
            abort(401, 'Unauthenticated.');
        }

        // IT Administrator role bypasses all checks (Full Access across all modules)
        if ($user->role === 'IT Administrator') {
            return;
        }

        // Special security restriction: Managing user permissions matrix requires IT Administrator role
        if ($module === 'users' && $action === 'manage_permissions') {
            abort(403, 'Unauthorized. Only IT Administrators can manage user access permissions.');
        }

        // For non-admin users, check custom granted permissions matrix
        /** @var array<string, array<string, bool>>|null $permissions */
        $permissions = $user->permissions;

        if (is_array($permissions) && isset($permissions[$module])) {
            $hasAction = ! empty($permissions[$module][$action]);
            if (! $hasAction) {
                abort(403, "Unauthorized. You do not have '{$action}' permission for the {$module} module.");
            }

            return;
        }

        // Default fallback rules for support staff if custom matrix is null/unset:
        // System Users module is view:false by default
        if ($module === 'users') {
            abort(403, 'Unauthorized. Only IT Administrators can access system users by default.');
        }

        // Audit logs are sensitive — view:false by default
        if ($module === 'audit') {
            abort(403, 'Unauthorized. Only IT Administrators can access audit logs by default.');
        }

        // Other operational inventory modules allow 'view', but block write actions ('create', 'edit', 'delete')
        if ($action !== 'view') {
            abort(403, "Unauthorized. You do not have '{$action}' permission for the {$module} module.");
        }
    }
}
