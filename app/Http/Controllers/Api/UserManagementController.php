<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppUser;

class UserManagementController extends Controller
{
    /**
     * Menampilkan daftar akun pengguna.
     */
    public function index()
    {
        $users = AppUser::query()
            ->select([
                'id',
                'username',
                'profile_id',
                'employee_id',
                'role',
                'is_active',
                'last_login_at',
                'created_at',
                'updated_at',
            ])
            ->with('profile:id,full_name,email,role,is_active')
            ->orderBy('username')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $users,
        ]);
    }
}