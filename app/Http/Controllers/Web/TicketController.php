<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProblemCategoryRequest;
use App\Http\Requests\TicketStoreRequest;
use App\Http\Requests\TicketUpdateRequest;
use App\Models\Employee;
use App\Models\ProblemCategory;
use App\Models\Technician;
use App\Models\Ticket;
use App\Models\TicketLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class TicketController extends Controller
{
    private const STATUS_FLOW = [
        'Pending',
        'Open',
        'Assigned',
        'Progress',
        'Done',
        'Close',
    ];

    /**
     * Halaman Tiket Saya (Karyawan / User)
     */
    public function myTickets(): Response
    {
        $user = Auth::guard('web')->user();
        $user->loadMissing('profile');
        $profileId = $user->profile?->id;

        $tickets = Ticket::with([
            'technician.employee',
            'reporterEmployee',
            'category',
            'logs',
        ])
            ->when($profileId, fn ($q) => $q->where('created_by', $profileId))
            ->orderByDesc('created_at')
            ->get();

        $categories = ProblemCategory::where('is_active', true)->orderBy('name')->get();

        return Inertia::render('User/TiketSaya', [
            'tickets' => $tickets,
            'categories' => $categories,
        ]);
    }

    /**
     * Halaman Inbox Notifikasi User
     */
    public function userInbox(): Response
    {
        return Inertia::render('User/InboxUser');
    }

    /**
     * Halaman Semua Tiket (Admin) dengan seluruh data dropdown & tiket
     */
    public function allTickets(): Response
    {
        $tickets = Ticket::with([
            'technician.employee',
            'reporterEmployee',
            'category',
            'logs',
        ])->orderByDesc('created_at')->get();

        $categories = ProblemCategory::where('is_active', true)->orderBy('name')->get();
        $employees = Employee::where('is_active', true)->orderBy('name')->get();
        $technicians = Technician::with('employee')->where('is_active', true)->get();

        return Inertia::render('Ticketing/SemuaTiket', [
            'tickets' => $tickets,
            'categories' => $categories,
            'employees' => $employees,
            'technicians' => $technicians,
        ]);
    }

    /**
     * Halaman Audit Trail / Log Tiket (Admin)
     */
    public function logs(): Response
    {
        $logs = TicketLog::with('ticket')->orderByDesc('created_at')->get();

        return Inertia::render('Ticketing/LogTicket', [
            'logs' => $logs,
        ]);
    }

    /**
     * Halaman Laporan & Ekspor Tiket (Admin)
     */
    public function reports(): Response
    {
        $tickets = Ticket::with([
            'technician.employee',
            'reporterEmployee',
            'category',
        ])->orderByDesc('created_at')->get();

        $categories = ProblemCategory::where('is_active', true)->orderBy('name')->get();

        return Inertia::render('Ticketing/LaporanTiket', [
            'tickets' => $tickets,
            'categories' => $categories,
        ]);
    }

    /**
     * Halaman Inbox & Notifikasi Admin
     */
    public function adminInbox(): Response
    {
        return Inertia::render('Ticketing/Inbox');
    }

    /**
     * Halaman Kelola Kategori Masalah (Admin)
     */
    public function categories(): Response
    {
        $categories = ProblemCategory::withCount('tickets')->orderBy('name')->get();

        return Inertia::render('Ticketing/KelolaKategori', [
            'categories' => $categories,
        ]);
    }

    /**
     * Simpan Tiket Baru (Admin & User)
     */
    public function store(TicketStoreRequest $request)
    {
        $user = Auth::guard('web')->user();
        $user->loadMissing(['profile', 'employee']);
        $profileId = $user->profile?->id;

        if (!$profileId) {
            return redirect()->back()->with('error', 'Profil pengguna belum terhubung. Hubungi administrator.');
        }

        $validated = $request->validated();
        $isAdmin = strtolower(trim((string) $user->role)) === 'admin';

        if (!$isAdmin) {
            $validated['status'] = 'Pending';
            $validated['technician_id'] = null;
            $validated['reporter_employee_id'] = $user->employee_id;
            $validated['reporter'] = $user->profile?->full_name ?? $user->employee?->name;
            $validated['department'] = $user->employee?->department;
            $validated['area'] = $user->employee?->area;
        }

        $status = $validated['status'] ?? 'Pending';

        // Validasi kuota teknisi jika tiket langsung ditugaskan
        if (!empty($validated['technician_id'])) {
            $tech = Technician::with('employee')->find($validated['technician_id']);
            if ($tech) {
                $activeCount = Ticket::where('technician_id', $tech->id)
                    ->whereIn('status', ['Assigned', 'Progress'])
                    ->count();

                if ($activeCount >= $tech->max_active_tickets) {
                    return redirect()->back()->with('error', "Teknisi {$tech->employee?->name} telah mencapai batas kuota ({$tech->max_active_tickets}) tiket aktif.");
                }
            }
        }

        // Generate code jika belum ada
        $code = $validated['code'] ?? ('TKT-' . now()->format('Ymd-His') . '-' . strtoupper(Str::random(4)));

        // Simpan lampiran jika ada
        $attachmentPath = null;
        if ($request->hasFile('attachment')) {
            $attachmentPath = $request->file('attachment')->store('tickets', 'public');
        }

        $ticket = DB::transaction(function () use ($validated, $code, $status, $profileId, $attachmentPath) {
            $ticket = new Ticket();
            $ticket->forceFill([
                'id' => (string) Str::uuid(),
                'code' => $code,
                'title' => $validated['title'],
                'reporter' => $validated['reporter'] ?? null,
                'reporter_employee_id' => $validated['reporter_employee_id'] ?? null,
                'department' => $validated['department'] ?? null,
                'area' => $validated['area'] ?? null,
                'category_id' => $validated['category_id'] ?? null,
                'technician_id' => $validated['technician_id'] ?? null,
                'priority' => $validated['priority'],
                'status' => $status,
                'description' => $validated['description'] ?? null,
                'attachment_path' => $attachmentPath,
                'created_by' => $profileId,
                'closed_at' => $status === 'Close' ? now() : null,
            ]);
            $ticket->save();

            TicketLog::create([
                'id' => (string) Str::uuid(),
                'ticket_id' => $ticket->id,
                'actor_id' => $profileId,
                'old_status' => null,
                'new_status' => $status,
                'note' => 'Tiket dibuat.',
            ]);

            return $ticket;
        });

        return redirect()->back()->with('success', "Tiket {$ticket->code} berhasil dibuat.");
    }

    /**
     * Update Tiket (Admin)
     */
    public function update(TicketUpdateRequest $request, string $id)
    {
        $user = Auth::guard('web')->user();
        $user->loadMissing('profile');
        $profileId = $user->profile?->id;

        $ticket = Ticket::findOrFail($id);

        // FR-06 Penguncian Tiket Selesai
        if (in_array($ticket->status, ['Done', 'Close'], true)) {
            return redirect()->back()->with('error', 'Tiket yang sudah Done atau Close telah terkunci dan tidak dapat diubah.');
        }

        $validated = $request->validated();
        $oldStatus = $ticket->status;
        $newStatus = $validated['status'] ?? $oldStatus;

        // FR-04 Transisi Status Berurutan
        if ($newStatus !== $oldStatus) {
            $oldIdx = array_search($oldStatus, self::STATUS_FLOW, true);
            $newIdx = array_search($newStatus, self::STATUS_FLOW, true);

            if ($oldIdx === false || $newIdx === false || $newIdx < $oldIdx || $newIdx > $oldIdx + 1) {
                return redirect()->back()->with('error', "Perubahan status harus berurutan (alur: Pending -> Open -> Assigned -> Progress -> Done -> Close).");
            }
        }

        // FR-05 Validasi Kuota Teknisi
        $newTechId = array_key_exists('technician_id', $validated) ? $validated['technician_id'] : $ticket->technician_id;

        if (in_array($newStatus, ['Assigned', 'Progress', 'Done', 'Close'], true) && empty($newTechId)) {
            return redirect()->back()->with('error', 'Teknisi IT harus dipilih untuk status ' . $newStatus . '.');
        }

        if ($newTechId && $newTechId !== $ticket->technician_id) {
            $tech = Technician::with('employee')->find($newTechId);
            if ($tech) {
                $activeCount = Ticket::where('technician_id', $tech->id)
                    ->whereIn('status', ['Assigned', 'Progress'])
                    ->where('id', '!=', $ticket->id)
                    ->count();

                if ($activeCount >= $tech->max_active_tickets) {
                    return redirect()->back()->with('error', "Teknisi {$tech->employee?->name} telah mencapai batas kuota ({$tech->max_active_tickets}) tiket aktif.");
                }
            }
        }

        $attachmentPath = null;
        if ($request->hasFile('attachment')) {
            $attachmentPath = $request->file('attachment')->store('tickets', 'public');
        }

        DB::transaction(function () use ($ticket, $validated, $oldStatus, $newStatus, $profileId, $attachmentPath) {
            $notes = $validated['notes'] ?? null;
            unset($validated['notes'], $validated['attachment']);

            $ticket->fill($validated);
            if ($attachmentPath) {
                $ticket->attachment_path = $attachmentPath;
            }
            if ($newStatus === 'Close' && !$ticket->closed_at) {
                $ticket->closed_at = now();
            }
            $ticket->save();

            // FR-07 Audit Trail Otomatis
            if ($oldStatus !== $newStatus || $notes) {
                TicketLog::create([
                    'id' => (string) Str::uuid(),
                    'ticket_id' => $ticket->id,
                    'actor_id' => $profileId,
                    'old_status' => $oldStatus,
                    'new_status' => $newStatus,
                    'note' => $notes ?: "Status tiket diubah dari {$oldStatus} ke {$newStatus}.",
                ]);
            }
        });

        return redirect()->back()->with('success', "Tiket {$ticket->code} berhasil diperbarui.");
    }

    /**
     * Hapus Tiket (Admin)
     */
    public function destroy(string $id)
    {
        $ticket = Ticket::findOrFail($id);
        $code = $ticket->code;

        DB::transaction(function () use ($ticket) {
            $ticket->logs()->delete();
            $ticket->delete();
        });

        return redirect()->back()->with('success', "Tiket {$code} berhasil dihapus.");
    }

    /**
     * Simpan Kategori Masalah Baru
     */
    public function storeCategory(ProblemCategoryRequest $request)
    {
        $validated = $request->validated();

        ProblemCategory::create([
            'id' => (string) Str::uuid(),
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'sla_hours' => $validated['sla_hours'],
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return redirect()->back()->with('success', 'Kategori masalah berhasil ditambahkan.');
    }

    /**
     * Update Kategori Masalah
     */
    public function updateCategory(ProblemCategoryRequest $request, string $id)
    {
        $category = ProblemCategory::findOrFail($id);
        $category->update($request->validated());

        return redirect()->back()->with('success', 'Kategori masalah berhasil diperbarui.');
    }

    /**
     * Hapus Kategori Masalah
     */
    public function destroyCategory(string $id)
    {
        $category = ProblemCategory::findOrFail($id);

        if ($category->tickets()->exists()) {
            return redirect()->back()->with('error', 'Kategori tidak dapat dihapus karena masih digunakan oleh tiket.');
        }

        $category->delete();

        return redirect()->back()->with('success', 'Kategori masalah berhasil dihapus.');
    }
}
