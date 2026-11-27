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
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Silakan login terlebih dahulu.',
                ], 401);
            }

            return redirect()->route('login');
        }

        if (!$user->is_active) {
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Akun pengguna tidak aktif.',
                ], 403);
            }

            auth('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->with('error', 'Akun pengguna tidak aktif.');
        }

        $user->loadMissing('profile');

        if ($user->profile && !$user->profile->is_active) {
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Profil pengguna tidak aktif.',
                ], 403);
            }

            auth('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->with('error', 'Profil pengguna tidak aktif.');
        }

        if (strtolower(trim((string) $user->role)) !== 'admin') {
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Akses ditolak. Hanya administrator yang diizinkan.',
                ], 403);
            }

            return redirect()->route('user.dashboard')->with('error', 'Akses ditolak. Hanya administrator yang diizinkan.');
        }

        return $next($request);
    }
}
