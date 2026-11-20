<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class TechnicianController extends Controller
{
    /**
     * GET /api/technicians
     * Menampilkan teknisi beserta informasi pegawai.
     */
    public function index()
    {
        try {
            $table = 'technicians';

            if (!Schema::hasTable($table)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tabel technicians tidak ditemukan.',
                ], 500);
            }

            if (!Schema::hasTable('employees')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tabel employees tidak ditemukan.',
                ], 500);
            }

            $columns = Schema::getColumnListing($table);
            $employeeColumns = Schema::getColumnListing('employees');

            foreach (
                ['id', 'employee_id', 'max_active_tickets', 'is_active']
                as $column
            ) {
                if (!in_array($column, $columns, true)) {
                    return response()->json([
                        'success' => false,
                        'message' => "Kolom {$column} tidak ditemukan pada tabel technicians.",
                    ], 500);
                }
            }

            $query = DB::table('technicians as t')
                ->leftJoin('employees as e', 'e.id', '=', 't.employee_id')
                ->select([
                    't.id',
                    't.employee_id',
                    't.max_active_tickets',
                    't.is_active',
                ]);

            if (in_array('created_at', $columns, true)) {
                $query->addSelect('t.created_at');
            }

            if (in_array('updated_at', $columns, true)) {
                $query->addSelect('t.updated_at');
            }

            foreach (
                [
                    'name',
                    'badge',
                    'jabatan',
                    'department',
                    'area',
                    'email',
                ] as $column
            ) {
                if (in_array($column, $employeeColumns, true)) {
                    $query->addSelect("e.{$column} as employee_{$column}");
                }
            }

            if (in_array('created_at', $columns, true)) {
                $query->orderByDesc('t.created_at');
            }

            $technicians = $query->get()->map(function ($technician) {
                $technician->is_active = (bool) $technician->is_active;

                $technician->max_active_tickets =
                    (int) $technician->max_active_tickets;

                return $technician;
            });

            return response()->json([
                'success' => true,
                'data' => $technicians,
            ]);
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'success' => false,
                'message' => 'Gagal mengambil data teknisi dari database.',
            ], 500);
        }
    }

    /**
     * POST /api/technicians
     * Mendaftarkan pegawai sebagai teknisi.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'employee_id' => [
                'required',
                'string',
                'exists:employees,id',
            ],
            'max_active_tickets' => [
                'required',
                'integer',
                'min:1',
                'max:100',
            ],
            'is_active' => [
                'sometimes',
                'boolean',
            ],
        ]);

        try {
            $table = 'technicians';

            if (!Schema::hasTable($table)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tabel technicians tidak ditemukan.',
                ], 500);
            }

            $columns = Schema::getColumnListing($table);

            foreach (
                ['id', 'employee_id', 'max_active_tickets', 'is_active']
                as $column
            ) {
                if (!in_array($column, $columns, true)) {
                    return response()->json([
                        'success' => false,
                        'message' => "Kolom {$column} tidak ditemukan pada tabel technicians.",
                    ], 500);
                }
            }

            $technician = DB::transaction(function () use (
                $validated,
                $request,
                $table,
                $columns
            ) {
                $employeeExists = DB::table('employees')
                    ->where('id', $validated['employee_id'])
                    ->exists();

                if (!$employeeExists) {
                    throw ValidationException::withMessages([
                        'employee_id' => [
                            'Pegawai tidak ditemukan.',
                        ],
                    ]);
                }

                $existing = DB::table($table)
                    ->where('employee_id', $validated['employee_id'])
                    ->lockForUpdate()
                    ->exists();

                if ($existing) {
                    throw ValidationException::withMessages([
                        'employee_id' => [
                            'Pegawai ini sudah terdaftar sebagai teknisi. Aktifkan kembali data yang sudah ada jika diperlukan.',
                        ],
                    ]);
                }

                $now = now();

                $data = [
                    'employee_id' => $validated['employee_id'],
                    'max_active_tickets' => (int) $validated['max_active_tickets'],
                    'is_active' => $request->boolean('is_active', true),
                ];

                if (in_array('id', $columns, true)) {
                    $idColumn = DB::selectOne(
                        "SHOW COLUMNS FROM `{$table}` LIKE 'id'"
                    );

                    $isAutoIncrement = $idColumn
                        && isset($idColumn->Extra)
                        && str_contains(
                            strtolower($idColumn->Extra),
                            'auto_increment'
                        );

                    if (!$isAutoIncrement) {
                        $data['id'] = (string) Str::uuid();
                    }
                }

                if (in_array('created_at', $columns, true)) {
                    $data['created_at'] = $now;
                }

                if (in_array('updated_at', $columns, true)) {
                    $data['updated_at'] = $now;
                }

                DB::table($table)->insert($data);

                return DB::table($table)
                    ->where('employee_id', $validated['employee_id'])
                    ->first();
            });

            $technician->is_active = (bool) $technician->is_active;
            $technician->max_active_tickets =
                (int) $technician->max_active_tickets;

            return response()->json([
                'success' => true,
                'message' => 'Teknisi berhasil ditambahkan.',
                'data' => $technician,
            ], 201);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'success' => false,
                'message' => 'Gagal menambahkan teknisi. Periksa log Laravel dan struktur tabel technicians.',
            ], 500);
        }
    }

    /**
     * PUT /api/technicians/{id}
     * Mengubah kapasitas dan/atau status aktif teknisi.
     */
    public function update(Request $request, string $id)
    {
        $validated = $request->validate([
            'max_active_tickets' => [
                'sometimes',
                'required',
                'integer',
                'min:1',
                'max:100',
            ],
            'is_active' => [
                'sometimes',
                'required',
                'boolean',
            ],
        ]);

        if (
            !array_key_exists('max_active_tickets', $validated) &&
            !array_key_exists('is_active', $validated)
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Tidak ada perubahan yang dikirim.',
            ], 422);
        }

        try {
            $table = 'technicians';

            if (!Schema::hasTable($table)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Tabel technicians tidak ditemukan.',
                ], 500);
            }

            $columns = Schema::getColumnListing($table);

            foreach (
                ['id', 'max_active_tickets', 'is_active']
                as $column
            ) {
                if (!in_array($column, $columns, true)) {
                    return response()->json([
                        'success' => false,
                        'message' => "Kolom {$column} tidak ditemukan pada tabel technicians.",
                    ], 500);
                }
            }

            $updatedTechnician = DB::transaction(function () use (
                $table,
                $id,
                $validated,
                $columns
            ) {
                $technician = DB::table($table)
                    ->where('id', $id)
                    ->lockForUpdate()
                    ->first();

                if (!$technician) {
                    return null;
                }

                $updates = [];

                if (array_key_exists('max_active_tickets', $validated)) {
                    $updates['max_active_tickets'] =
                        (int) $validated['max_active_tickets'];
                }

                if (array_key_exists('is_active', $validated)) {
                    $updates['is_active'] =
                        (bool) $validated['is_active'];
                }

                if (in_array('updated_at', $columns, true)) {
                    $updates['updated_at'] = now();
                }

                DB::table($table)
                    ->where('id', $id)
                    ->update($updates);

                return DB::table($table)
                    ->where('id', $id)
                    ->first();
            });

            if (!$updatedTechnician) {
                return response()->json([
                    'success' => false,
                    'message' => 'Data teknisi tidak ditemukan.',
                ], 404);
            }

            $updatedTechnician->is_active =
                (bool) $updatedTechnician->is_active;

            $updatedTechnician->max_active_tickets =
                (int) $updatedTechnician->max_active_tickets;

            return response()->json([
                'success' => true,
                'message' => 'Data teknisi berhasil diperbarui.',
                'data' => $updatedTechnician,
            ]);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'success' => false,
                'message' => 'Gagal memperbarui teknisi. Periksa log Laravel.',
            ], 500);
        }
    }
}
