<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ProblemCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProblemCategoryController extends Controller
{
    /**
     * GET /api/problem-categories
     * Menampilkan seluruh kategori beserta jumlah tiket.
     */
    public function index()
    {
        $categories = ProblemCategory::query()
            ->withCount('tickets')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    /**
     * POST /api/problem-categories
     * Menambahkan kategori baru.
     */
    public function store(Request $request)
    {
        // Hilangkan spasi di awal dan akhir sebelum validasi.
        $request->merge([
            'name' => trim((string) $request->input('name')),
        ]);

        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:100',
                'unique:problem_categories,name',
            ],
            'description' => [
                'nullable',
                'string',
            ],
        ]);

        $category = ProblemCategory::create([
            'id' => (string) Str::uuid(),
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil ditambahkan.',
            'data' => $category,
        ], 201);
    }

    /**
     * PUT /api/problem-categories/{id}
     * Mengubah kategori.
     */
    public function update(Request $request, string $id)
    {
        $category = ProblemCategory::query()->findOrFail($id);

        // Hilangkan spasi sebelum validasi.
        $request->merge([
            'name' => trim((string) $request->input('name')),
        ]);

        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique('problem_categories', 'name')
                    ->ignore($category->id, 'id'),
            ],
            'description' => [
                'nullable',
                'string',
            ],
        ]);

        $category->update([
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil diperbarui.',
            'data' => $category->fresh(),
        ]);
    }

    /**
     * DELETE /api/problem-categories/{id}
     * Menghapus kategori.
     *
     * Tiket yang menggunakan kategori ini akan tetap tersimpan.
     * category_id menjadi NULL sesuai aturan foreign key.
     */
    public function destroy(string $id)
    {
        $category = ProblemCategory::query()->findOrFail($id);

        $category->delete();

        return response()->json([
            'success' => true,
            'message' => 'Kategori berhasil dihapus.',
        ]);
    }
}
