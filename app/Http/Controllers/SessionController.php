<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class SessionController extends Controller
{
    public function login(LoginRequest $request)
    {

        $user = User::where('username', $request->username)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Invalid username or password.',
            ], 401);
        }

        $request->session()->put('user_id', $user->id);
        AuditLogger::log($request, 'login', 'user', $user->id, $user->name);
        $request->session()->regenerate();

        return response()->json([

            'user' => [
                'id' => $user->id,
                'username' => $user->username,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status,
                'permissions' => $user->permissions,
            ],
        ]);

    }

    public function logout(Request $request)
    {
        $userId = $request->session()->get('user_id');
        if ($userId) {
            $user = User::find($userId);
            AuditLogger::log($request, 'logout', 'user', $user?->id, $user?->name);
        }

        $request->session()->forget('user_id');
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Logged out.']);
    }

    public function user(Request $request)
    {
        $userId = $request->session()->get('user_id');

        if (! $userId) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $user = User::find($userId);

        return response()->json([

            'user' => [

                'id' => $user->id,
                'username' => $user->username,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status,
                'permissions' => $user->permissions,
            ],
        ]);
    }
}
