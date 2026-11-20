<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SecretaryController
{
    public function index()
    {
        $secretaries = DB::table('secretaries')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $secretaries,
        ]);
    }

    public function store(Request $request)
    {
        $payload = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'badge' => ['nullable', 'string', 'max:100'],
            'ext' => ['nullable', 'string', 'max:100'],
            'hp' => ['nullable', 'string', 'max:100'],
            'jabatan' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'area' => ['nullable', 'string', 'max:255'],
        ]);

        $id = (string) Str::uuid();
        $now = now();

        $payload['id'] = $id;
        $payload['is_active'] = true;
        $payload['created_at'] = $now;
        $payload['updated_at'] = $now;

        DB::table('secretaries')->insert($payload);

        $secretary = DB::table('secretaries')
            ->where('id', $id)
            ->first();

        return response()->json([
            'success' => true,
            'message' => 'Data sekretaris berhasil ditambahkan.',
            'data' => $secretary,
        ], 201);
    }

    public function update(Request $request, string $id)
    {
        $payload = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'badge' => ['sometimes', 'nullable', 'string', 'max:100'],
            'ext' => ['sometimes', 'nullable', 'string', 'max:100'],
            'hp' => ['sometimes', 'nullable', 'string', 'max:100'],
            'jabatan' => ['sometimes', 'nullable', 'string', 'max:255'],
            'department' => ['sometimes', 'nullable', 'string', 'max:255'],
            'area' => ['sometimes', 'nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $query = DB::table('secretaries')
            ->where('id', $id);

        if (!$query->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Data sekretaris tidak ditemukan.',
            ], 404);
        }

        $payload['updated_at'] = now();

        $query->update($payload);

        $secretary = DB::table('secretaries')
            ->where('id', $id)
            ->first();

        return response()->json([
            'success' => true,
            'message' => 'Data sekretaris berhasil diperbarui.',
            'data' => $secretary,
        ]);
    }
}
