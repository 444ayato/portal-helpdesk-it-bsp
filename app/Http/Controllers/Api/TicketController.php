<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppUser;
use App\Models\Employee;
use App\Models\Profile;
use App\Models\Technician;
use App\Models\Ticket;
use App\Models\TicketLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class TicketController extends Controller
{
    private const STATUSES = [
        'Pending',
        'Open',
        'Assigned',
        'Progress',
        'Done',
        'Close',
    ];

    private const PRIORITIES = [
        'Low',
        'Medium',
        'High',
        'Critical',
    ];

    /**
     * Menentukan apakah pengguna adalah Admin.
     */
    private function isAdmin(AppUser $user): bool
    {
        return strtolower(trim((string) $user->role)) === 'admin';
    }

    /**
     * Mengambil pengguna yang sedang login.
     */
    private function currentUser(): AppUser
    {
        $user = Auth::guard('web')->user();

        if (!$user instanceof AppUser || !$user->is_active) {
            abort(401, 'Sesi login tidak ditemukan atau akun tidak aktif.');
        }

        return $user;
    }

    /**
     * Mendapatkan profile_id dari akun login.
     */
    private function getProfileIdForUser(AppUser $user): ?string
    {
        // Pastikan profile_id benar-benar menunjuk ke profil yang ada.
        if (!empty($user->profile_id)) {
            $profileId = Profile::query()
                ->whereKey($user->profile_id)
                ->value('id');

            if ($profileId !== null) {
                return (string) $profileId;
            }
        }

        $user->loadMissing(['profile', 'employee']);

        if ($user->profile) {
            return (string) $user->profile->id;
        }

        // Coba cocokkan email pegawai terlebih dahulu, lalu email akun.
        $emails = [
            $user->employee?->email,
            $user->email,
        ];

        foreach ($emails as $email) {
            if (!$email) {
                continue;
            }

            $profileId = Profile::query()
                ->whereRaw('LOWER(email) = ?', [
                    strtolower(trim($email)),
                ])
                ->value('id');

            if ($profileId !== null) {
                return (string) $profileId;
            }
        }

        return null;
    }

    /**
     * Query tiket sesuai hak akses pengguna.
     * Admin dapat melihat semua tiket.
     * User hanya dapat melihat tiket yang dibuat oleh profilnya.
     */
    private function accessibleTickets(AppUser $user)
    {
        $query = Ticket::query();

        if (!$this->isAdmin($user)) {
            $profileId = $this->getProfileIdForUser($user);

            if (!$profileId) {
                // Jangan menampilkan tiket pengguna lain jika profil tidak tersedia.
                $query->whereRaw('1 = 0');
            } else {
                $query->where('created_by', $profileId);
            }
        }

        return $query;
    }

    /**
     * Memastikan tiket boleh diakses pengguna.
     */
    private function findAccessibleTicket(AppUser $user, string $id): Ticket
    {
        return $this->accessibleTickets($user)
            ->with([
                'technician.employee',
                'reporterEmployee',
                'category',
                'logs',
            ])
            ->whereKey($id)
            ->firstOrFail();
    }

    /**
     * GET /api/tickets
     */
    public function index(Request $request)
    {
        $user = $this->currentUser();

        $query = $this->accessibleTickets($user)
            ->with([
                'technician.employee',
                'reporterEmployee',
                'category',
                'logs',
            ])
            ->orderByDesc('created_at');

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('priority')) {
            $query->where('priority', $request->input('priority'));
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->input('category_id'));
        }

        if ($request->filled('search')) {
            $search = trim($request->input('search'));

            $query->where(function ($q) use ($search) {
                $q->where('code', 'like', "%{$search}%")
                    ->orWhere('title', 'like', "%{$search}%")
                    ->orWhere('reporter', 'like', "%{$search}%")
                    ->orWhere('department', 'like', "%{$search}%")
                    ->orWhere('area', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'success' => true,
            'data' => $query->get(),
        ]);
    }

    /**
     * POST /api/tickets
     * User dan Admin yang login dapat membuat tiket.
     */
    public function store(Request $request)
    {
        $user = $this->currentUser();

        $data = $request->validate([
            'code' => [
                'required',
                'string',
                'max:100',
                'unique:tickets,code',
            ],
            'title' => ['required', 'string', 'max:255'],
            'reporter' => ['nullable', 'string', 'max:255'],
            'reporter_employee_id' => [
                'nullable',
                'uuid',
                'exists:employees,id',
            ],
            'department' => ['nullable', 'string', 'max:255'],
            'area' => ['nullable', 'string', 'max:255'],
            'category_id' => [
                'nullable',
                'uuid',
                'exists:problem_categories,id',
            ],
            'technician_id' => [
                'nullable',
                'uuid',
                'exists:technicians,id',
            ],
            'priority' => [
                'required',
                'in:Low,Medium,High,Critical',
            ],
            'status' => [
                'nullable',
                'in:Pending,Open,Assigned,Progress,Done,Close',
            ],
            'description' => ['nullable', 'string'],
        ]);

        $profileId = $this->getProfileIdForUser($user);

        if (!$profileId) {
            return response()->json([
                'success' => false,
                'message' => 'Profil pengguna belum terhubung. Hubungi administrator.',
            ], 422);
        }

        // User biasa hanya boleh membuat tiket berstatus awal,
        // tanpa menentukan teknisi sendiri.
        if (!$this->isAdmin($user)) {
            $data['status'] = 'Pending';
            $data['technician_id'] = null;
        }

        $status = $data['status'] ?? 'Pending';

        if (
            in_array($status, ['Assigned', 'Progress', 'Done', 'Close'], true)
            && empty($data['technician_id'])
        ) {
            throw ValidationException::withMessages([
                'technician_id' => [
                    'Teknisi harus dipilih untuk status tiket ini.',
                ],
            ]);
        }

        $ticket = DB::transaction(function () use ($data, $status, $profileId) {
            if (!empty($data['technician_id'])) {
                $this->ensureTechnicianCanReceiveTicket(
                    $data['technician_id']
                );
            }

            $employee = null;

            if (!empty($data['reporter_employee_id'])) {
                $employee = Employee::query()
                    ->find($data['reporter_employee_id']);
            }

            $ticket = new Ticket();

            $ticket->forceFill([
                'id' => (string) Str::uuid(),
                'code' => $data['code'],
                'title' => $data['title'],
                'reporter' => $data['reporter'] ?? $employee?->name,
                'reporter_employee_id' => $data['reporter_employee_id'] ?? null,
                'department' => $data['department'] ?? $employee?->department,
                'area' => $data['area'] ?? $employee?->area,
                'category_id' => $data['category_id'] ?? null,
                'technician_id' => $data['technician_id'] ?? null,
                'priority' => $data['priority'],
                'status' => $status,
                'description' => $data['description'] ?? null,
                'created_by' => $profileId,
                'closed_at' => $status === 'Close' ? now() : null,
            ]);

            $ticket->save();

            $this->writeLog(
                $ticket,
                'CREATE',
                null,
                $ticket->status,
                'Tiket dibuat.',
                $profileId
            );

            return $ticket;
        });

        return response()->json([
            'success' => true,
            'message' => 'Tiket berhasil dibuat.',
            'data' => $ticket->load([
                'technician.employee',
                'reporterEmployee',
                'category',
                'logs',
            ]),
        ], 201);
    }

    /**
     * GET /api/tickets/{id}
     */
    public function show(string $id)
    {
        $user = $this->currentUser();
        $ticket = $this->findAccessibleTicket($user, $id);

        return response()->json([
            'success' => true,
            'data' => $ticket,
        ]);
    }

    /**
     * PUT /api/tickets/{id}
     * Hanya Admin yang boleh mengubah tiket.
     */
    public function update(Request $request, string $id)
    {
        $user = $this->currentUser();

        if (!$this->isAdmin($user)) {
            return response()->json([
                'success' => false,
                'message' => 'User tidak memiliki izin untuk mengubah tiket. Hubungi administrator.',
            ], 403);
        }

        $data = $request->validate([
            'code' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                'unique:tickets,code,' . $id . ',id',
            ],
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'reporter' => ['sometimes', 'nullable', 'string', 'max:255'],
            'reporter_employee_id' => [
                'sometimes',
                'nullable',
                'uuid',
                'exists:employees,id',
            ],
            'department' => ['sometimes', 'nullable', 'string', 'max:255'],
            'area' => ['sometimes', 'nullable', 'string', 'max:255'],
            'category_id' => [
                'sometimes',
                'nullable',
                'uuid',
                'exists:problem_categories,id',
            ],
            'technician_id' => [
                'sometimes',
                'nullable',
                'uuid',
                'exists:technicians,id',
            ],
            'priority' => [
                'sometimes',
                'required',
                'in:Low,Medium,High,Critical',
            ],
            'status' => [
                'sometimes',
                'required',
                'in:Pending,Open,Assigned,Progress,Done,Close',
            ],
            'description' => ['sometimes', 'nullable', 'string'],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);

        $profileId = $this->getProfileIdForUser($user);

        $ticket = DB::transaction(function () use ($data, $id, $profileId) {
            $ticket = Ticket::query()
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($ticket->status, ['Done', 'Close'], true)) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Tiket yang sudah Done atau Close tidak dapat diubah.',
                    ],
                ]);
            }

            $oldStatus = $ticket->status;
            $newStatus = $data['status'] ?? $oldStatus;
            $oldTechnicianId = $ticket->technician_id;
            $oldCategoryId = $ticket->category_id;

            $newTechnicianId = array_key_exists('technician_id', $data)
                ? $data['technician_id']
                : $oldTechnicianId;

            if (
                in_array($newStatus, ['Assigned', 'Progress', 'Done', 'Close'], true)
                && empty($newTechnicianId)
            ) {
                throw ValidationException::withMessages([
                    'technician_id' => [
                        'Teknisi harus dipilih untuk status tiket ini.',
                    ],
                ]);
            }

            if ($newStatus !== $oldStatus) {
                $oldIndex = array_search($oldStatus, self::STATUSES, true);
                $newIndex = array_search($newStatus, self::STATUSES, true);

                if (
                    $oldIndex === false
                    || $newIndex === false
                    || $newIndex < $oldIndex
                    || $newIndex > $oldIndex + 1
                ) {
                    throw ValidationException::withMessages([
                        'status' => [
                            'Status tiket harus berpindah secara berurutan.',
                        ],
                    ]);
                }
            }

            if ($newTechnicianId) {
                $this->ensureTechnicianCanReceiveTicket(
                    $newTechnicianId,
                    $ticket->id,
                    $oldTechnicianId
                );
            }

            $reporterEmployeeId = array_key_exists(
                'reporter_employee_id',
                $data
            )
                ? $data['reporter_employee_id']
                : $ticket->reporter_employee_id;

            $employee = null;

            if ($reporterEmployeeId) {
                $employee = Employee::query()->find($reporterEmployeeId);
            }

            $fillableData = $data;

            // Notes dicatat di log, bukan kolom tiket.
            unset($fillableData['notes']);

            $ticket->fill($fillableData);

            if (array_key_exists('reporter_employee_id', $data)) {
                $ticket->reporter = $data['reporter'] ?? $employee?->name;
                $ticket->department = $data['department'] ?? $employee?->department;
                $ticket->area = $data['area'] ?? $employee?->area;
            }

            $ticket->status = $newStatus;
            $ticket->technician_id = $newTechnicianId;
            $ticket->closed_at = $newStatus === 'Close'
                ? ($ticket->closed_at ?? now())
                : null;

            $ticket->save();

            if ($oldStatus !== $newStatus) {
                $this->writeLog(
                    $ticket,
                    'STATUS_CHANGE',
                    $oldStatus,
                    $newStatus,
                    $data['notes'] ?? null,
                    $profileId
                );
            }

            if ($oldTechnicianId !== $newTechnicianId) {
                $this->writeLog(
                    $ticket,
                    'TECHNICIAN_CHANGE',
                    $oldStatus,
                    $newStatus,
                    'Penugasan teknisi diperbarui.',
                    $profileId
                );
            }

            if (
                array_key_exists('category_id', $data)
                && $oldCategoryId !== $ticket->category_id
            ) {
                $oldCategoryName = $oldCategoryId
                    ? \App\Models\ProblemCategory::query()->whereKey($oldCategoryId)->value('name')
                    : 'Tanpa kategori';

                $newCategoryName = $ticket->category_id
                    ? \App\Models\ProblemCategory::query()->whereKey($ticket->category_id)->value('name')
                    : 'Tanpa kategori';

                $this->writeLog(
                    $ticket,
                    'CATEGORY_CHANGE',
                    $oldStatus,
                    $newStatus,
                    "Kategori diubah dari {$oldCategoryName} menjadi {$newCategoryName}.",
                    $profileId
                );
            }

            if (
                $oldStatus === $newStatus
                && $oldTechnicianId === $newTechnicianId
                && $oldCategoryId === $ticket->category_id
            ) {
                $this->writeLog(
                    $ticket,
                    'UPDATE',
                    $oldStatus,
                    $newStatus,
                    $data['notes'] ?? 'Data tiket diperbarui.',
                    $profileId
                );
            }

            return $ticket;
        });

        return response()->json([
            'success' => true,
            'message' => 'Tiket berhasil diperbarui.',
            'data' => $ticket->load([
                'technician.employee',
                'reporterEmployee',
                'category',
                'logs',
            ]),
        ]);
    }

    /**
     * GET /api/tickets/{id}/logs
     */
    public function logs(string $id)
    {
        $user = $this->currentUser();

        $ticket = $this->accessibleTickets($user)
            ->whereKey($id)
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $ticket->logs()
                ->orderByDesc('created_at')
                ->get(),
        ]);
    }

    /**
     * Memastikan teknisi aktif dan kapasitasnya belum penuh.
     */
    private function ensureTechnicianCanReceiveTicket(
        string $technicianId,
        ?string $ticketId = null,
        ?string $oldTechnicianId = null
    ): void {
        $technician = Technician::query()
            ->with('employee')
            ->whereKey($technicianId)
            ->first();

        if (!$technician || !$technician->is_active) {
            throw ValidationException::withMessages([
                'technician_id' => [
                    'Teknisi tidak ditemukan atau sedang tidak aktif.',
                ],
            ]);
        }

        if (
            !$technician->employee
            || !$technician->employee->is_active
        ) {
            throw ValidationException::withMessages([
                'technician_id' => [
                    'Pegawai teknisi sedang tidak aktif.',
                ],
            ]);
        }

        $activeCount = Ticket::query()
            ->where('technician_id', $technicianId)
            ->whereIn('status', ['Assigned', 'Progress'])
            ->when($ticketId, function ($query) use ($ticketId) {
                $query->where('id', '<>', $ticketId);
            })
            ->count();

        if ($activeCount >= $technician->max_active_tickets) {
            throw ValidationException::withMessages([
                'technician_id' => [
                    'Kapasitas teknisi sudah penuh.',
                ],
            ]);
        }
    }

    /**
     * Menyimpan log dengan UUID eksplisit.
     */
    private function writeLog(
        Ticket $ticket,
        string $action,
        ?string $oldStatus,
        ?string $newStatus,
        ?string $notes,
        ?string $performedBy
    ): void {
        $log = new TicketLog();

        $log->forceFill([
            'id' => (string) Str::uuid(),
            'ticket_id' => $ticket->id,
            'action' => $action,
            'old_status' => $oldStatus,
            'new_status' => $newStatus,
            'notes' => $notes,
            'performed_by' => $performedBy,
            'created_at' => now(),
        ]);

        $log->save();
    }
}
