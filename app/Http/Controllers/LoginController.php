<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\LoginRequest;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;


class LoginController extends Controller
{
    public function login(LoginRequest $request){

        $user = User::where('username', $request->username)->first();

        if (! $user || ! Hash::check($request->password, $user->password)){
            return response()->json([
                'message'=> 'Invalid username or password.',
            ], 401);
        }

        return response()->json([
            'user' => [
                'id' => $user->id,
                'username' => $user->username,
            ],
        ]);

    }
}