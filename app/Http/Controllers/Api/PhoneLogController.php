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
     * Relasi ternormalisasi:
     * phone_logs.officer_id langsung merujuk ke employees.id (FK eksplisit).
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
            $employeeId = $this->employeeIdForCurrentUser($user);

            if (!$employeeId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data pegawai untuk akun ini tidak ditemukan.',
                ], 403);
            }

            $query->where('phone_logs.officer_id', $employeeId);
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

        $payload = $this->validatedPayload($request, $user);

        if ($payload instanceof \Illuminate\Http\JsonResponse) {
            return $payload;
        }

        $id = (string) Str::uuid();

        $payload['id'] = $id;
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
            $employeeId = $this->employeeIdForCurrentUser($user);

            if (!$employeeId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data pegawai untuk akun ini tidak ditemukan.',
                ], 403);
            }

            $query->where('officer_id', $employeeId);
        }

        if (!(clone $query)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Data log telepon tidak ditemukan atau Anda tidak memiliki akses.',
            ], 404);
        }

        $payload = $this->validatedPayload($request, $user);

        if ($payload instanceof \Illuminate\Http\JsonResponse) {
            return $payload;
        }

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
            $employeeId = $this->employeeIdForCurrentUser($user);

            if (!$employeeId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data pegawai untuk akun ini tidak ditemukan.',
                ], 403);
            }

            $query->where('officer_id', $employeeId);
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
     * Query data phone_logs langsung men-join tabel employees melalui foreign key officer_id.
     */
    private function phoneLogQuery()
    {
        $query = DB::table('phone_logs');

        if (Schema::hasTable('employees')) {
            $query->leftJoin('employees', 'phone_logs.officer_id', '=', 'employees.id')
                ->select('phone_logs.*')
                ->addSelect('employees.name as officer_name')
                ->addSelect('employees.id as employee_id');
        } else {
            $query->select('phone_logs.*')
                ->addSelect(DB::raw('NULL as officer_name'))
                ->addSelect(DB::raw('NULL as employee_id'));
        }

        return $query;
    }

    /**
     * Validasi dan normalisasi data form.
     * officer_id langsung menyimpan ID pegawai yang dipilih.
     */
    private function validatedPayload(Request $request, $user)
    {
        $isAdmin = $this->isAdmin($user);

        $rules = [
            'log_date' => ['required', 'date_format:Y-m-d'],
            'log_time' => ['required', 'date_format:H:i'],
            'caller' => ['nullable', 'string', 'max:255'],
            'caller_number' => ['nullable', 'string', 'max:100'],
            'destination' => ['nullable', 'string', 'max:255'],
            'destination_number' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
        ];

        if ($isAdmin) {
            $rules['officer_id'] = ['required', 'string', 'exists:employees,id'];
        } else {
            $rules['officer_id'] = ['nullable', 'string', 'exists:employees,id'];
        }

        $payload = $request->validate($rules);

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

        // Tentukan officer_id secara langsung ke employees.id
        if (!$isAdmin) {
            $employeeId = $this->employeeIdForCurrentUser($user);
            if ($employeeId) {
                $payload['officer_id'] = $employeeId;
            } elseif (empty($payload['officer_id'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Akun pengguna belum terhubung ke data pegawai.',
                ], 422);
            }
        }

        return $payload;
    }

    /**
     * Dapatkan employees.id untuk user yang sedang login.
     */
    private function employeeIdForCurrentUser($user): ?string
    {
        if (!empty($user->employee_id)) {
            return (string) $user->employee_id;
        }

        $email = trim((string) data_get($user, 'email'));

        if ($email !== '' && Schema::hasTable('employees')) {
            $employeeId = DB::table('employees')
                ->where('email', $email)
                ->value('id');

            if ($employeeId) {
                return (string) $employeeId;
            }
        }

        return null;
    }

    private function isAdmin($user): bool
    {
        return strtolower(trim((string) data_get($user, 'role'))) === 'admin';
    }
}
