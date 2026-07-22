<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function user(Request $request){
        $userId = $request->session()->get('user_id');

        if (! $userId) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $user = User::find($userId);

        return response() ->json(['user' => [
            'id' => $user->id,
            'username' => $user->username,
        ]]);
    }
}
