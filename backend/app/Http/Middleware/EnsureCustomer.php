<?php

namespace App\Http\Middleware;

use App\Models\Customer;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCustomer
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user instanceof Customer) {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Diperlukan login sebagai customer.',
            ], 403);
        }

        return $next($request);
    }
}
