<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\Technician;
use App\Models\Ticket;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * GET /api/dashboard
     *
     * Admin: ringkasan seluruh data.
     * User: ringkasan tiket milik sendiri.
     */
    public function index(Request $request)
    {
        $user = $request->user('web');

        if (!$user) {
            return response()->json([
                'success' => false,
                'authenticated' => false,
                'user' => null,
                'message' => 'Sesi login tidak valid atau sudah berakhir.',
            ], 401);
        }

        $role = strtolower(trim((string) $user->role));
        $isAdmin = $role === 'admin';

        $user->loadMissing('profile');

        $employee = null;

        if (!empty($user->employee_id)) {
            $employee = Employee::query()
                ->whereKey($user->employee_id)
                ->first();
        }

        $profileId = $user->profile_id
            ?: $user->profile?->id;

        $userData = [
            'id' => $user->id,
            'username' => $user->username,
            'role' => $role,
            'profile_id' => $profileId,
            'employee_id' => $user->employee_id,
            'full_name' => $user->profile?->full_name
                ?: $employee?->name
                ?: $user->username,
            'email' => $user->profile?->email
                ?: $employee?->email,
            'badge' => $employee?->badge,
            'jabatan' => $employee?->jabatan,
            'department' => $employee?->department,
            'area' => $employee?->area,
        ];

        /*
         * Query tiket dibatasi berdasarkan pembuat tiket
         * untuk pengguna non-Admin.
         */
        $ticketQuery = Ticket::query();

        if (!$isAdmin) {
            if ($profileId) {
                $ticketQuery->where('created_by', $profileId);
            } else {
                // Jika profil tidak ditemukan, jangan tampilkan tiket siapa pun.
                $ticketQuery->whereRaw('1 = 0');
            }
        }

        $tickets = (clone $ticketQuery)
            ->orderByDesc('created_at')
            ->get([
                'id',
                'code',
                'title',
                'reporter',
                'reporter_employee_id',
                'department',
                'area',
                'technician_id',
                'priority',
                'status',
                'description',
                'created_by',
                'created_at',
                'updated_at',
                'closed_at',
            ]);

        /*
         * Data pegawai dan teknisi dipertahankan agar
         * komponen frontend yang sudah ada tetap mendapat data.
         */
        $employees = Employee::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get([
                'id',
                'name',
                'badge',
                'department',
                'jabatan',
                'area',
                'is_active',
            ])
            ->map(function ($item) {
                return [
                    'id' => $item->id,
                    'name' => $item->name,
                    'badge' => $item->badge,
                    'department' => $item->department,
                    'jabatan' => $item->jabatan,
                    'area' => $item->area,
                    'is_active' => (bool) $item->is_active,
                ];
            })
            ->values();

        $technicians = Technician::query()
            ->with([
                'employee:id,name,badge,jabatan,department,area,is_active',
            ])
            ->where('is_active', true)
            ->whereHas('employee', function ($query) {
                $query->where('is_active', true);
            })
            ->get([
                'id',
                'employee_id',
                'max_active_tickets',
                'is_active',
                'created_at',
            ])
            ->sortBy(function ($technician) {
                return $technician->employee?->name ?? '';
            })
            ->values()
            ->map(function ($technician) {
                $item = $technician->employee;

                return [
                    'id' => $technician->id,
                    'employee_id' => $technician->employee_id,
                    'max_active_tickets' =>
                        (int) $technician->max_active_tickets,
                    'is_active' => (bool) $technician->is_active,
                    'created_at' => $technician->created_at,
                    'employees' => [
                        'id' => $item?->id,
                        'name' => $item?->name,
                        'badge' => $item?->badge,
                        'jabatan' => $item?->jabatan,
                        'department' => $item?->department,
                        'area' => $item?->area,
                        'is_active' => (bool) ($item?->is_active ?? false),
                    ],
                ];
            });

        return response()->json([
            'success' => true,
            'authenticated' => true,
            'user' => $userData,
            'employees' => $employees,
            'tickets' => $tickets,
            'technicians' => $technicians,
            'summary' => [
                'employee_count' => $employees->count(),
                'ticket_count' => $tickets->count(),
                'technician_count' => $technicians->count(),
            ],
        ]);
    }
}
