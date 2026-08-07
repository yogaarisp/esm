<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Admin login
     */
    public function adminLogin(Request $request)
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Email atau password salah.'],
            ]);
        }

        if (!$user->isActive()) {
            return response()->json([
                'success' => false,
                'message' => 'Akun Anda tidak aktif.',
            ], 403);
        }

        $token = $user->createToken('admin-token', ['role:admin'])->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil.',
            'data'    => [
                'user'  => $user->only(['id', 'name', 'email', 'role']),
                'token' => $token,
            ],
        ]);
    }

    /**
     * Customer login
     */
    public function customerLogin(Request $request)
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        $customer = Customer::where('email', $request->email)->first();

        if (!$customer || !Hash::check($request->password, $customer->password)) {
            throw ValidationException::withMessages([
                'email' => ['Email atau password salah.'],
            ]);
        }

        if (!$customer->isActive()) {
            return response()->json([
                'success' => false,
                'message' => 'Akun Anda tidak aktif.',
            ], 403);
        }

        $token = $customer->createToken('customer-token', ['role:customer'])->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil.',
            'data'    => [
                'customer' => $customer->only(['id', 'customer_code', 'name', 'email', 'phone']),
                'token'    => $token,
            ],
        ]);
    }

    /**
     * Logout (both admin and customer)
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logout berhasil.',
        ]);
    }

    /**
     * Get current authenticated user/customer
     */
    public function me(Request $request)
    {
        $user = $request->user();

        if ($user instanceof Customer) {
            return response()->json([
                'success' => true,
                'data'    => [
                    'type'     => 'customer',
                    'customer' => $user->only(['id', 'customer_code', 'name', 'email', 'phone', 'whatsapp']),
                ],
            ]);
        }

        return response()->json([
            'success' => true,
            'data'    => [
                'type' => 'admin',
                'user' => $user->only(['id', 'name', 'email', 'role']),
            ],
        ]);
    }
}
