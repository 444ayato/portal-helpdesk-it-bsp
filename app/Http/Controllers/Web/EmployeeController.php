<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmployeeRequest;
use App\Http\Requests\TechnicianRequest;
use App\Models\Employee;
use App\Models\Secretary;
use App\Models\Technician;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeController extends Controller
{
    /**
     * Halaman Master Data Pegawai (Admin)
     */
    public function employees(): Response
    {
        $employees = Employee::orderBy('name')->get();
        $technicianEmployeeIds = Technician::pluck('employee_id')->filter()->toArray();

        return Inertia::render('DataPegawai/Pegawai', [
            'employees' => $employees,
            'technicians' => $technicianEmployeeIds,
        ]);
    }

    /**
     * Halaman Master Data Teknisi IT (Admin)
     */
    public function technicians(): Response
    {
        $technicians = Technician::with('employee')
            ->withCount(['tickets' => fn ($q) => $q->whereIn('status', ['Assigned', 'Progress'])])
            ->get();

        $employees = Employee::where('is_active', true)->orderBy('name')->get();

        return Inertia::render('Admin/Technicians', [
            'technicians' => $technicians,
            'employees' => $employees,
        ]);
    }

    /**
     * Halaman Master Data Sekretaris (Admin)
     */
    public function secretaries(): Response
    {
        $secretaries = Secretary::orderBy('name')->get();
        $employees = Employee::where('is_active', true)->orderBy('name')->get();

        return Inertia::render('DataPegawai/Sekretaris', [
            'secretaries' => $secretaries,
            'employees' => $employees,
        ]);
    }

    /**
     * Halaman Petugas / Phone Officers (Admin)
     */
    public function officers(): Response
    {
        $officers = Employee::where('is_active', true)->orderBy('name')->get();

        return Inertia::render('DataPegawai/Petugas', [
            'officers' => $officers,
        ]);
    }

    /**
     * Simpan Pegawai Baru
     */
    public function storeEmployee(EmployeeRequest $request)
    {
        $validated = $request->validated();

        $employee = new Employee();
        $employee->forceFill([
            'id' => (string) Str::uuid(),
            'name' => $validated['name'],
            'badge' => $validated['badge'] ?? null,
            'ext' => $validated['ext'] ?? null,
            'hp' => $validated['hp'] ?? null,
            'email' => $validated['email'] ?? null,
            'jabatan' => $validated['jabatan'] ?? null,
            'department' => $validated['department'] ?? null,
            'area' => $validated['area'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
        ]);
        $employee->save();

        return redirect()->back()->with('success', "Pegawai {$employee->name} berhasil ditambahkan.");
    }

    /**
     * Update Pegawai
     */
    public function updateEmployee(EmployeeRequest $request, string $id)
    {
        $employee = Employee::findOrFail($id);
        $employee->update($request->validated());

        return redirect()->back()->with('success', "Data pegawai {$employee->name} berhasil diperbarui.");
    }

    /**
     * Hapus Pegawai
     */
    public function destroyEmployee(string $id)
    {
        $employee = Employee::findOrFail($id);
        $name = $employee->name;
        $employee->delete();

        return redirect()->back()->with('success', "Pegawai {$name} berhasil dihapus.");
    }

    /**
     * Simpan Teknisi IT Baru
     */
    public function storeTechnician(TechnicianRequest $request)
    {
        $validated = $request->validated();

        $existing = Technician::where('employee_id', $validated['employee_id'])->first();
        if ($existing) {
            return redirect()->back()->with('error', 'Pegawai ini sudah terdaftar sebagai teknisi.');
        }

        $technician = new Technician();
        $technician->forceFill([
            'id' => (string) Str::uuid(),
            'employee_id' => $validated['employee_id'],
            'max_active_tickets' => $validated['max_active_tickets'] ?? 5,
            'is_active' => $validated['is_active'] ?? true,
        ]);
        $technician->save();

        return redirect()->back()->with('success', 'Teknisi IT berhasil ditambahkan.');
    }

    /**
     * Update Teknisi IT
     */
    public function updateTechnician(TechnicianRequest $request, string $id)
    {
        $technician = Technician::findOrFail($id);
        $technician->update($request->validated());

        return redirect()->back()->with('success', 'Data teknisi IT berhasil diperbarui.');
    }

    /**
     * Hapus Teknisi IT
     */
    public function destroyTechnician(string $id)
    {
        $technician = Technician::findOrFail($id);
        $technician->delete();

        return redirect()->back()->with('success', 'Teknisi IT berhasil dihapus.');
    }

    /**
     * Simpan Sekretaris Baru
     */
    public function storeSecretary(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'badge' => ['nullable', 'string', 'max:50'],
            'ext' => ['nullable', 'string', 'max:50'],
            'hp' => ['nullable', 'string', 'max:50'],
            'jabatan' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'area' => ['nullable', 'string', 'max:255'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $secretary = new Secretary();
        $secretary->forceFill([
            'id' => (string) Str::uuid(),
            'name' => $validated['name'],
            'badge' => $validated['badge'] ?? null,
            'ext' => $validated['ext'] ?? null,
            'hp' => $validated['hp'] ?? null,
            'jabatan' => $validated['jabatan'] ?? null,
            'department' => $validated['department'] ?? null,
            'area' => $validated['area'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
        ]);
        $secretary->save();

        return redirect()->back()->with('success', "Sekretaris {$secretary->name} berhasil ditambahkan.");
    }

    /**
     * Update Sekretaris
     */
    public function updateSecretary(Request $request, string $id)
    {
        $secretary = Secretary::findOrFail($id);
        $secretary->update($request->all());

        return redirect()->back()->with('success', "Data sekretaris {$secretary->name} berhasil diperbarui.");
    }

    /**
     * Hapus Sekretaris
     */
    public function destroySecretary(string $id)
    {
        $secretary = Secretary::findOrFail($id);
        $secretary->delete();

        return redirect()->back()->with('success', 'Sekretaris berhasil dihapus.');
    }
}
