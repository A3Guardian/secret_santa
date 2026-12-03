<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($validated, remember: true)) {
            return response()->json([
                'message' => 'Email sau parolă greșită.',
            ], 422);
        }

        $request->session()->regenerate();

        return response()->json([
            'message' => 'Autentificare reușită.',
            'authenticated' => true,
            'user' => [
                'name' => Auth::user()->name,
                'email' => Auth::user()->email,
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Te-ai deconectat.',
            'authenticated' => false,
        ]);
    }

    public function me(): JsonResponse
    {
        $user = Auth::user();

        return response()->json([
            'authenticated' => $user !== null,
            'user' => $user ? [
                'name' => $user->name,
                'email' => $user->email,
            ] : null,
        ]);
    }
}
