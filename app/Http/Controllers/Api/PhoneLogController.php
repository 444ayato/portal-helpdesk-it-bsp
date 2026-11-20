<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class PhoneLogController extends Controller
{
    /**
     * GET /api/phone-logs
     *
     * Catatan struktur database:
     * phone_logs.officer_id adalah foreign key ke profiles.id,
     * sedangkan dropdown frontend mengirim employees.id.
     * Karena itu ID employee harus dipetakan ke profiles.id sebelum disimpan.
     */
    public function index(Request $request)
    {
        $user = $request->user('web');

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Sesi login tidak valid.',
            ], 401);
        }

        $query = $this->phoneLogQuery();

        if (!$this->isAdmin($user)) {
            $profileId = $this->profileIdForCurrentUser($request);

            if (!$profileId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data profil petugas untuk akun ini tidak ditemukan.',
                ], 403);
            }

            $query->where('phone_logs.officer_id', $profileId);
        }

        return response()->json([
            'success' => true,
            'data' => $query
                ->orderByDesc('phone_logs.log_date')
                ->orderByDesc('phone_logs.log_time')
                ->get(),
        ]);
    }

    /**
     * POST /api/phone-logs
     */
    public function store(Request $request)
    {
        $user = $request->user('web');

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Sesi login tidak valid.',
            ], 401);
        }

        $payload = $this->validatedPayload($request);

        if ($payload instanceof \Illuminate\Http\JsonResponse) {
            return $payload;
        }

        $profileId = $this->resolveOfficerProfileId($request, $user);

        if (!$profileId) {
            return response()->json([
                'success' => false,
                'message' => 'Petugas yang dipilih belum memiliki pasangan data pada tabel profiles. Pastikan nama employees.name sama dengan profiles.full_name.',
            ], 422);
        }

        $id = (string) Str::uuid();

        $payload['id'] = $id;
        $payload['officer_id'] = $profileId;
        $payload['created_at'] = now();

        if (Schema::hasColumn('phone_logs', 'updated_at')) {
            $payload['updated_at'] = now();
        }

        DB::table('phone_logs')->insert($payload);

        return response()->json([
            'success' => true,
            'message' => 'Log telepon berhasil disimpan.',
            'data' => $this->phoneLogQuery()
                ->where('phone_logs.id', $id)
                ->first(),
        ], 201);
    }

    /**
     * PUT /api/phone-logs/{id}
     */
    public function update(Request $request, string $id)
    {
        $user = $request->user('web');

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Sesi login tidak valid.',
            ], 401);
        }

        $query = DB::table('phone_logs')->where('id', $id);

        if (!$this->isAdmin($user)) {
            $profileId = $this->profileIdForCurrentUser($request);

            if (!$profileId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data profil petugas untuk akun ini tidak ditemukan.',
                ], 403);
            }

            $query->where('officer_id', $profileId);
        }

        if (!(clone $query)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Data log telepon tidak ditemukan atau Anda tidak memiliki akses.',
            ], 404);
        }

        $payload = $this->validatedPayload($request);

        if ($payload instanceof \Illuminate\Http\JsonResponse) {
            return $payload;
        }

        $profileId = $this->resolveOfficerProfileId($request, $user);

        if (!$profileId) {
            return response()->json([
                'success' => false,
                'message' => 'Petugas yang dipilih belum memiliki pasangan data pada tabel profiles. Pastikan nama employees.name sama dengan profiles.full_name.',
            ], 422);
        }

        // phone_logs.officer_id wajib berisi profiles.id, bukan employees.id.
        $payload['officer_id'] = $profileId;

        if (Schema::hasColumn('phone_logs', 'updated_at')) {
            $payload['updated_at'] = now();
        }

        $query->update($payload);

        return response()->json([
            'success' => true,
            'message' => 'Log telepon berhasil diperbarui.',
            'data' => $this->phoneLogQuery()
                ->where('phone_logs.id', $id)
                ->first(),
        ]);
    }

    /**
     * POST /api/phone-logs/{id}/delete
     */
    public function destroy(Request $request, string $id)
    {
        $user = $request->user('web');

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Sesi login tidak valid.',
            ], 401);
        }

        $query = DB::table('phone_logs')->where('id', $id);

        if (!$this->isAdmin($user)) {
            $profileId = $this->profileIdForCurrentUser($request);

            if (!$profileId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data profil petugas untuk akun ini tidak ditemukan.',
                ], 403);
            }

            $query->where('officer_id', $profileId);
        }

        if (!$query->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Data log telepon tidak ditemukan atau Anda tidak memiliki akses.',
            ], 404);
        }

        $query->delete();

        return response()->json([
            'success' => true,
            'message' => 'Log telepon berhasil dihapus.',
        ]);
    }

    /**
     * Ambil log beserta nama petugas.
     * Relasi phone_logs -> profiles melalui officer_id.
     * Nama employee dicocokkan ke profiles.full_name untuk memperoleh employee_id
     * yang dibutuhkan dropdown frontend ketika membuka form edit.
     */
    private function phoneLogQuery()
    {
        $query = DB::table('phone_logs');

        if (
            Schema::hasTable('profiles') &&
            Schema::hasColumn('profiles', 'full_name')
        ) {
            $query->leftJoin('profiles', 'phone_logs.officer_id', '=', 'profiles.id')
                ->select('phone_logs.*')
                ->addSelect('profiles.full_name as officer_name');

            if (
                Schema::hasTable('employees') &&
                Schema::hasColumn('employees', 'name') &&
                Schema::hasColumn('employees', 'id')
            ) {
                $query->leftJoin('employees', function ($join) {
                    $join->on(
                        DB::raw('LOWER(TRIM(employees.name))'),
                        '=',
                        DB::raw('LOWER(TRIM(profiles.full_name))')
                    );
                })->addSelect('employees.id as employee_id');
            } else {
                $query->addSelect(DB::raw('NULL as employee_id'));
            }
        } else {
            // Fallback aman: jangan menganggap officer_id sebagai employees.id.
            $query->select('phone_logs.*')
                ->addSelect(DB::raw('NULL as officer_name'))
                ->addSelect(DB::raw('NULL as employee_id'));
        }

        return $query;
    }

    /**
     * Validasi dan normalisasi data form.
     * officer_id yang dikirim frontend adalah employees.id.
     */
    private function validatedPayload(Request $request)
    {
        $payload = $request->validate([
            'log_date' => ['required', 'date_format:Y-m-d'],
            'log_time' => ['required', 'date_format:H:i'],
            'caller' => ['nullable', 'string', 'max:255'],
            'caller_number' => ['nullable', 'string', 'max:100'],
            'destination' => ['nullable', 'string', 'max:255'],
            'destination_number' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'officer_id' => ['required', 'string', 'exists:employees,id'],
        ]);

        $payload['caller'] = $payload['caller'] ?? null;
        $payload['caller_number'] = $payload['caller_number'] ?? null;
        $payload['destination'] = $payload['destination'] ?? null;
        $payload['destination_number'] = $payload['destination_number'] ?? null;
        $payload['description'] = $payload['description'] ?? null;

        if (empty($payload['caller']) && empty($payload['destination'])) {
            return response()->json([
                'success' => false,
                'message' => 'Nama penelepon atau nama tujuan wajib diisi.',
            ], 422);
        }

        if (!empty($payload['caller'])) {
            $payload['destination'] = null;
            $payload['destination_number'] = null;
        } else {
            $payload['caller'] = null;
            $payload['caller_number'] = null;
        }

        // ID employee hanya untuk pemetaan, bukan kolom phone_logs.
        unset($payload['officer_id']);

        return $payload;
    }

    /**
     * Admin memilih employee melalui dropdown.
     * Employee tersebut dipetakan ke profiles.id berdasarkan nama.
     * Non-admin selalu menggunakan profile milik akun yang sedang login.
     */
    private function resolveOfficerProfileId(Request $request, $user): ?string
    {
        if ($this->isAdmin($user)) {
            $selectedEmployeeId = $request->input('officer_id');

            if (!$selectedEmployeeId || !Schema::hasTable('employees')) {
                return null;
            }

            $employeeQuery = DB::table('employees')
                ->where('id', $selectedEmployeeId);

            if (Schema::hasColumn('employees', 'is_active')) {
                $employeeQuery->where('is_active', 1);
            }

            $employee = $employeeQuery->first(['id', 'name']);

            if (!$employee || !trim((string) $employee->name)) {
                return null;
            }

            return $this->profileIdForEmployeeName($employee->name);
        }

        return $this->profileIdForCurrentUser($request);
    }

    /**
     * Cari profiles.id dari employees.name dengan pencocokan nama normal.
     */
    private function profileIdForEmployeeName(string $employeeName): ?string
    {
        if (
            !Schema::hasTable('profiles') ||
            !Schema::hasColumn('profiles', 'full_name')
        ) {
            return null;
        }

        $profileQuery = DB::table('profiles')
            ->whereRaw('LOWER(TRIM(full_name)) = ?', [
                mb_strtolower(trim($employeeName)),
            ]);

        if (Schema::hasColumn('profiles', 'is_active')) {
            $profileQuery->where('is_active', 1);
        }

        $profileId = $profileQuery->value('id');

        return $profileId ? (string) $profileId : null;
    }

    /**
     * Temukan profiles.id untuk akun login.
     * Prioritas:
     * 1. user.id jika memang merupakan profiles.id;
     * 2. profiles.email yang sama dengan email akun;
     * 3. employee yang terhubung melalui auth_user_id/email, lalu cocokkan nama.
     */
    private function profileIdForCurrentUser(Request $request): ?string
    {
        $user = $request->user('web') ?? $request->user();

        if (
            !$user ||
            !Schema::hasTable('profiles') ||
            !Schema::hasColumn('profiles', 'id')
        ) {
            return null;
        }

        $userId = data_get($user, 'id');

        if ($userId) {
            $profileQuery = DB::table('profiles')->where('id', $userId);

            if (Schema::hasColumn('profiles', 'is_active')) {
                $profileQuery->where('is_active', 1);
            }

            $directProfileId = $profileQuery->value('id');

            if ($directProfileId) {
                return (string) $directProfileId;
            }
        }

        $email = trim((string) data_get($user, 'email'));

        if ($email !== '' && Schema::hasColumn('profiles', 'email')) {
            $profileQuery = DB::table('profiles')
                ->whereRaw('LOWER(TRIM(email)) = ?', [mb_strtolower($email)]);

            if (Schema::hasColumn('profiles', 'is_active')) {
                $profileQuery->where('is_active', 1);
            }

            $profileId = $profileQuery->value('id');

            if ($profileId) {
                return (string) $profileId;
            }
        }

        if (!Schema::hasTable('employees')) {
            return null;
        }

        $employeeQuery = DB::table('employees');

        if ($userId && Schema::hasColumn('employees', 'auth_user_id')) {
            $employeeQuery->where('auth_user_id', $userId);
        } elseif ($email !== '' && Schema::hasColumn('employees', 'email')) {
            $employeeQuery->whereRaw('LOWER(TRIM(email)) = ?', [
                mb_strtolower($email),
            ]);
        } else {
            return null;
        }

        if (Schema::hasColumn('employees', 'is_active')) {
            $employeeQuery->where('is_active', 1);
        }

        $employeeName = $employeeQuery->value('name');

        if (!$employeeName) {
            return null;
        }

        return $this->profileIdForEmployeeName((string) $employeeName);
    }

    private function isAdmin($user): bool
    {
        return strtolower(trim((string) data_get($user, 'role'))) === 'admin';
    }
}
