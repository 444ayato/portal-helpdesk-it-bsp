<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

class EmployeeController extends Controller
{
    /**
     * GET /api/employees
     * Mengambil daftar pegawai.
     */
    public function index()
    {
        try {
            $employees = Employee::query()
    ->where('is_active', true)
    ->orderBy('name')
    ->get();

            return response()->json([
                'success' => true,
                'data' => $employees,
            ]);
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'success' => false,
                'message' => 'Gagal mengambil data pegawai dari database.',
            ], 500);
        }
    }

    /**
     * POST /api/employees
     * Menambahkan pegawai baru.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'badge' => ['nullable', 'string', 'max:100'],
            'ext' => ['nullable', 'string', 'max:50'],
            'hp' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'jabatan' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'area' => ['nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        try {
            $columns = Schema::getColumnListing('employees');

            foreach (['id', 'name', 'is_active'] as $requiredColumn) {
                if (!in_array($requiredColumn, $columns, true)) {
                    return response()->json([
                        'success' => false,
                        'message' => "Kolom {$requiredColumn} tidak ditemukan pada tabel employees.",
                    ], 500);
                }
            }

            // Periksa badge agar tidak duplikat.
            if (
                !empty($validated['badge'])
                && in_array('badge', $columns, true)
                && Employee::where('badge', $validated['badge'])->exists()
            ) {
                throw ValidationException::withMessages([
                    'badge' => ['Badge tersebut sudah digunakan pegawai lain.'],
                ]);
            }

            // Periksa email agar tidak duplikat.
            if (
                !empty($validated['email'])
                && in_array('email', $columns, true)
                && Employee::where('email', $validated['email'])->exists()
            ) {
                throw ValidationException::withMessages([
                    'email' => ['Email tersebut sudah digunakan pegawai lain.'],
                ]);
            }

            $data = [];

            $fields = [
                'name',
                'badge',
                'ext',
                'hp',
                'email',
                'jabatan',
                'department',
                'area',
            ];

            foreach ($fields as $field) {
                if (in_array($field, $columns, true)) {
                    $data[$field] = $validated[$field] ?? null;
                }
            }

            // Penting: tabel employees menggunakan ID string/UUID,
            // bukan auto-increment.
            $data['id'] = (string) Str::uuid();

            $data['is_active'] = $request->boolean('is_active', true);

            if (in_array('created_at', $columns, true)) {
                $data['created_at'] = now();
            }

            if (in_array('updated_at', $columns, true)) {
                $data['updated_at'] = now();
            }

            // Gunakan forceCreate agar UUID tetap dimasukkan,
            // tanpa bergantung pada daftar $fillable.
            $employee = Employee::query()->forceCreate($data);

            return response()->json([
                'success' => true,
                'message' => 'Pegawai berhasil ditambahkan.',
                'data' => $employee,
            ], 201);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'success' => false,
                'message' => 'Gagal menambahkan pegawai. Periksa log Laravel untuk detail error.',
            ], 500);
        }
    }

    /**
     * PUT /api/employees/{id}
     * Memperbarui data atau status pegawai.
     */
    public function update(Request $request, string $id)
    {
        try {
            $employee = Employee::find($id);

            if (!$employee) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data pegawai tidak ditemukan.',
                ], 404);
            }

            $columns = Schema::getColumnListing('employees');

            $rules = [
                'name' => ['sometimes', 'required', 'string', 'max:255'],
                'badge' => ['sometimes', 'nullable', 'string', 'max:100'],
                'ext' => ['sometimes', 'nullable', 'string', 'max:50'],
                'hp' => ['sometimes', 'nullable', 'string', 'max:50'],
                'email' => ['sometimes', 'nullable', 'email', 'max:255'],
                'jabatan' => ['sometimes', 'nullable', 'string', 'max:255'],
                'department' => ['sometimes', 'nullable', 'string', 'max:255'],
                'area' => ['sometimes', 'nullable', 'string', 'max:255'],
                'is_active' => ['sometimes', 'boolean'],
            ];

            // Terapkan aturan unik hanya jika kolom tersedia.
            if (in_array('badge', $columns, true)) {
                $rules['badge'][] = Rule::unique('employees', 'badge')
                    ->ignore($id, 'id');
            }

            if (in_array('email', $columns, true)) {
                $rules['email'][] = Rule::unique('employees', 'email')
                    ->ignore($id, 'id');
            }

            $validated = $request->validate($rules);

            if (empty($validated)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tidak ada perubahan data yang dikirim.',
                ], 422);
            }

            // Hanya perbarui kolom yang diizinkan.
            foreach ([
                'name',
                'badge',
                'ext',
                'hp',
                'email',
                'jabatan',
                'department',
                'area',
                'is_active',
            ] as $field) {
                if (
                    array_key_exists($field, $validated)
                    && in_array($field, $columns, true)
                ) {
                    $employee->{$field} = $validated[$field];
                }
            }

            $employee->save();

            return response()->json([
                'success' => true,
                'message' => 'Data pegawai berhasil diperbarui.',
                'data' => $employee->fresh(),
            ]);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'success' => false,
                'message' => 'Gagal memperbarui pegawai. Periksa log Laravel untuk detail error.',
            ], 500);
        }
    }
}