<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class EmergencyContactController
{
    public function index()
    {
        $contacts = DB::table('emergency_contacts')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $contacts,
        ]);
    }

    public function store(Request $request)
    {
        $payload = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'ext' => ['nullable', 'string', 'max:100'],
            'hp' => ['nullable', 'string', 'max:100'],
            'lokasi' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
        ]);

        $id = (string) Str::uuid();
        $now = now();

        $payload['id'] = $id;
        $payload['is_active'] = true;
        $payload['created_at'] = $now;
        $payload['updated_at'] = $now;

        DB::table('emergency_contacts')->insert($payload);

        $contact = DB::table('emergency_contacts')
            ->where('id', $id)
            ->first();

        return response()->json([
            'success' => true,
            'message' => 'Kontak emergency berhasil ditambahkan.',
            'data' => $contact,
        ], 201);
    }

    public function update(Request $request, string $id)
    {
        $payload = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'ext' => ['sometimes', 'nullable', 'string', 'max:100'],
            'hp' => ['sometimes', 'nullable', 'string', 'max:100'],
            'lokasi' => ['sometimes', 'nullable', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $query = DB::table('emergency_contacts')
            ->where('id', $id);

        if (!$query->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Kontak emergency tidak ditemukan.',
            ], 404);
        }

        $payload['updated_at'] = now();

        $query->update($payload);

        $contact = DB::table('emergency_contacts')
            ->where('id', $id)
            ->first();

        return response()->json([
            'success' => true,
            'message' => 'Kontak emergency berhasil diperbarui.',
            'data' => $contact,
        ]);
    }
}
