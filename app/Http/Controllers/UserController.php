<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\AuditLogger;
use App\Traits\AuthorizesPermissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    use AuthorizesPermissions;

    public function index(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'users', 'view');

        return response()->json(User::orderBy('name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $this->checkPermission($request, 'users', 'create');

        $validated = $request->validate([
            'username' => ['required', 'string', 'unique:users,username'],
            'name' => ['required', 'string'],
            'role' => ['nullable', 'string'],
            'permissions' => ['nullable', 'array'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        if (empty($validated['email'])) {
            $validated['email'] = strtolower($validated['username']).'@system.local';
        }

        $validated['password'] = Hash::make($validated['password']);

        $user = User::create($validated);

        AuditLogger::log(
            $request,
            'create',
            'user',
            $user->id,
            $user->name
        );

        return response()->json($user, 201);
    }

    public function show(Request $request, User $user): JsonResponse
    {
        $this->checkPermission($request, 'users', 'view');

        return response()->json($user);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        if ($request->has('permissions')) {
            $this->checkPermission($request, 'users', 'manage_permissions');
        } else {
            $this->checkPermission($request, 'users', 'edit');
        }

        $validated = $request->validate([
            'username' => ['sometimes', 'required', 'string', 'unique:users,username,'.$user->id],
            'name' => ['sometimes', 'required', 'string'],
            'role' => ['nullable', 'string'],
            'permissions' => ['nullable', 'array'],
            'password' => ['nullable', 'string', 'min:8'],
        ]);

        if (empty($validated['password'])) {
            unset($validated['password']);
        }

        $before = $user->getAttributes();
        $permissionsChanged = array_key_exists('permissions', $validated);
        $user->update($validated);

        $changes = AuditLogger::diff($user, $before);

        if ($permissionsChanged) {
            $changes['permissions'] = [
                'old' => '[redacted]',
                'new' => '[redacted]',
            ];
        }

        AuditLogger::log(
            $request,
            'update',
            'user',
            $user->id,
            $user->name,
            changes: $changes
        );

        return response()->json($user);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        $this->checkPermission($request, 'users', 'delete');

        $id = $user->id;
        $name = $user->name;

        $user->delete();

        AuditLogger::log($request, 'delete', 'user', $id, $name);

        return response()->json(null, 204);
    }
}
