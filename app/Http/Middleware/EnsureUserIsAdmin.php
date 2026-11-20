<?php

namespace App\Http\Middleware;

use App\Models\AppUser;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    /**
     * Hanya akun AppUser yang login, aktif, dan ber-role admin
     * yang boleh mengakses endpoint dengan middleware ini.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('web');

        if (!$user instanceof AppUser) {
            return response()->json([
                'success' => false,
                'message' => 'Silakan login terlebih dahulu.',
            ], 401);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun pengguna tidak aktif.',
            ], 403);
        }

        $user->loadMissing('profile');

        if ($user->profile && !$user->profile->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Profil pengguna tidak aktif.',
            ], 403);
        }

        if (strtolower(trim((string) $user->role)) !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Hanya administrator yang diizinkan.',
            ], 403);
        }

        return $next($request);
    }
}
