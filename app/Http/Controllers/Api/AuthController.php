<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * POST /api/login
     * Field "username" menerima username atau email.
     */
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'username' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string', 'max:255'],
        ]);

        $identifier = trim($credentials['username']);

        $user = AppUser::query()
            ->with(['profile', 'employee'])
            ->where(function ($query) use ($identifier) {
                $query->where('username', $identifier)
                    ->orWhereHas('profile', function ($profileQuery) use ($identifier) {
                        $profileQuery->where('email', $identifier);
                    })
                    ->orWhereHas('employee', function ($employeeQuery) use ($identifier) {
                        $employeeQuery->where('email', $identifier);
                    });
            })
            ->first();

        if (
            !$user ||
            !$user->is_active ||
            !$user->password_hash ||
            !Hash::check($credentials['password'], $user->password_hash)
        ) {
            throw ValidationException::withMessages([
                'username' => ['Username/email atau password salah.'],
            ]);
        }

        if ($user->profile && !$user->profile->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Akun pengguna sedang tidak aktif.',
            ], 403);
        }

        // Login ini mengubah sesi browser yang mengirim permintaan saja.
        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        $user->last_login_at = now();
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil.',
            'user' => $this->formatUser($user),
        ]);
    }

    /**
     * GET /api/me
     */
    public function me(Request $request)
    {
        $user = Auth::guard('web')->user();

        if (!$user instanceof AppUser) {
            return response()->json([
                'success' => true,
                'authenticated' => false,
                'user' => null,
            ]);
        }

        $user->loadMissing(['profile', 'employee']);

        // Akun yang dinonaktifkan tidak boleh meneruskan sesi.
        if (
            !$user->is_active ||
            ($user->profile && !$user->profile->is_active)
        ) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return response()->json([
                'success' => true,
                'authenticated' => false,
                'user' => null,
            ]);
        }

        return response()->json([
            'success' => true,
            'authenticated' => true,
            'user' => $this->formatUser($user),
        ]);
    }

    /**
     * POST /api/logout
     * Mengakhiri sesi browser yang mengirim permintaan ini.
     */
    public function logout(Request $request)
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'success' => true,
            'message' => 'Logout berhasil.',
        ]);
    }

    /**
     * Format informasi user untuk frontend.
     * Password/hash tidak pernah dikirim ke frontend.
     */
    private function formatUser(AppUser $user): array
    {
        $profile = $user->profile;
        $employee = $user->employee;

        $fullName =
            ($profile?->full_name ?: null)
            ?: ($employee?->name ?: null)
            ?: $user->username;

        $email =
            ($profile?->email ?: null)
            ?: ($employee?->email ?: null);

        return [
            'id' => $user->id,
            'username' => $user->username,
            'role' => strtolower(trim((string) $user->role)),
            'profile_id' => $user->profile_id,
            'employee_id' => $user->employee_id,
            'full_name' => $fullName,
            'email' => $email,
            'badge' => $employee?->badge,
            'jabatan' => $employee?->jabatan,
            'department' => $employee?->department,
            'area' => $employee?->area,
        ];
    }
}
