<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    private function isITAdmin(Request $request): bool
    {
        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return false;
        }

        $user = User::find($userId);

        return $user && $user->role === 'IT Administrator';
    }

    public function index(): JsonResponse
    {
        return response()->json(User::orderBy('name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        if (! $this->isITAdmin($request)) {
            return response()->json(['message' => 'Unauthorized. Only IT Administrators can manage system users.'], 403);
        }

        $validated = $request->validate([
            'username' => ['required', 'string', 'unique:users,username'],
            'name' => ['required', 'string'],
            'email' => ['required', 'email', 'unique:users,email'],
            'role' => ['nullable', 'string'],
            'status' => ['nullable', 'string'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $validated['password'] = Hash::make($validated['password']);

        return response()->json(User::create($validated), 201);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json($user);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        if (! $this->isITAdmin($request)) {
            return response()->json(['message' => 'Unauthorized. Only IT Administrators can manage system users.'], 403);
        }

        $validated = $request->validate([
            'username' => ['sometimes', 'required', 'string', 'unique:users,username,'.$user->id],
            'name' => ['sometimes', 'required', 'string'],
            'email' => ['sometimes', 'required', 'email', 'unique:users,email,'.$user->id],
            'role' => ['nullable', 'string'],
            'status' => ['nullable', 'string'],
            'password' => ['nullable', 'string', 'min:8'],
        ]);

        if (isset($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $user->update($validated);

        return response()->json($user);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if (! $this->isITAdmin($request)) {
            return response()->json(['message' => 'Unauthorized. Only IT Administrators can manage system users.'], 403);
        }

        $user->delete();

        return response()->json(null, 204);
    }
}
