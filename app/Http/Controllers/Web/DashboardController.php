<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\Technician;
use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Mengarahkan route root (/) sesuai status login dan role pengguna.
     */
    public function index(Request $request)
    {
        $user = Auth::guard('web')->user();

        if (!$user) {
            return redirect()->route('login');
        }

        if (strtolower(trim((string) $user->role)) === 'admin') {
            return redirect()->route('admin.dashboard');
        }

        return redirect()->route('user.dashboard');
    }

    /**
     * Dashboard untuk Administrator dengan data awal terisi langsung.
     */
    public function admin(): Response
    {
        $tickets = Ticket::with([
            'technician.employee',
            'reporterEmployee',
            'category',
        ])->orderByDesc('created_at')->get();

        $employees = Employee::where('is_active', true)->orderBy('name')->get();

        $technicians = Technician::with('employee')
            ->where('is_active', true)
            ->get();

        return Inertia::render('Dashboard/Dashboard', [
            'tickets' => $tickets,
            'employees' => $employees,
            'technicians' => $technicians,
        ]);
    }

    /**
     * Dashboard untuk Karyawan / User dengan data tiket milik pelapor.
     */
    public function user(): Response
    {
        $user = Auth::guard('web')->user();
        $user->loadMissing(['profile', 'employee']);

        $profileId = $user->profile?->id;

        $tickets = Ticket::with([
            'technician.employee',
            'reporterEmployee',
            'category',
        ])
            ->when($profileId, fn ($q) => $q->where('created_by', $profileId))
            ->orderByDesc('created_at')
            ->get();

        $technicians = Technician::with('employee')->where('is_active', true)->get();

        return Inertia::render('User/DashboardUser', [
            'tickets' => $tickets,
            'technicians' => $technicians,
        ]);
    }
}
