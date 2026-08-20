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
            'email' => ['nullable', 'email', 'unique:users,email'],
            'role' => ['nullable', 'string'],
            'status' => ['nullable', 'string'],
            'permissions' => ['nullable', 'array'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        if (empty($validated['email'])) {
            $validated['email'] = strtolower($validated['username']).'@system.local';
        }

        $validated['password'] = Hash::make($validated['password']);
        $user = User::create($validated);
        AuditLogger::log($request, 'create', 'user', $user->id, $user->name);

        return response()->json(User::create($validated), 201);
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
            'email' => ['sometimes', 'nullable', 'email', 'unique:users,email,'.$user->id],
            'role' => ['nullable', 'string'],
            'status' => ['nullable', 'string'],
            'permissions' => ['nullable', 'array'],
            'password' => ['nullable', 'string', 'min:8'],
        ]);

        if (array_key_exists('email', $validated) && empty($validated['email'])) {
            unset($validated['email']);
        }

        if (isset($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $before = $user->getAttributes();
        $permissionsChanged = array_key_exists('permissions', $validated);
        $user->update($validated);

        $changes = AuditLogger::diff($user, $before);
        if ($permissionsChanged) {
            $changes['permissions'] = ['old' => '[redacted]', 'new' => '[redacted]'];
        }

        AuditLogger::log($request, 'update', 'user', $user->id, $user->name, changes: $changes);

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
