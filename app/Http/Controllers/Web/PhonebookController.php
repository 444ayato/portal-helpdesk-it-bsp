<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmergencyContactRequest;
use App\Http\Requests\PhoneLogRequest;
use App\Models\EmergencyContact;
use App\Models\Employee;
use App\Models\PhoneLog;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PhonebookController extends Controller
{
    /**
     * Halaman Buku Telepon Masuk / Keluar
     */
    public function phoneInOut(): Response
    {
        $phoneLogs = PhoneLog::with('officer')
            ->orderByDesc('log_date')
            ->orderByDesc('log_time')
            ->get();

        $employees = Employee::where('is_active', true)->orderBy('name')->get();

        return Inertia::render('Phonebook/PhoneInOut', [
            'phoneLogs' => $phoneLogs,
            'employees' => $employees,
        ]);
    }

    /**
     * Halaman Riwayat / Log Telepon
     */
    public function logPhone(): Response
    {
        $phoneLogs = PhoneLog::with('officer')
            ->orderByDesc('log_date')
            ->orderByDesc('log_time')
            ->get();

        $employees = Employee::where('is_active', true)->orderBy('name')->get();

        return Inertia::render('Phonebook/LogPhone', [
            'phoneLogs' => $phoneLogs,
            'employees' => $employees,
        ]);
    }

    /**
     * Halaman Kontak Darurat
     */
    public function emergency(): Response
    {
        $emergencyContacts = EmergencyContact::orderBy('name')->get();

        return Inertia::render('Phonebook/Emergency', [
            'emergencyContacts' => $emergencyContacts,
        ]);
    }

    /**
     * Simpan Log Telepon Baru
     */
    public function storePhoneLog(PhoneLogRequest $request)
    {
        $validated = $request->validated();

        $log = new PhoneLog();
        $log->forceFill([
            'id' => (string) Str::uuid(),
            'log_date' => $validated['log_date'] ?? now()->toDateString(),
            'log_time' => $validated['log_time'] ?? now()->format('H:i:s'),
            'caller' => $validated['caller'] ?? null,
            'caller_number' => $validated['caller_number'] ?? null,
            'destination' => $validated['destination'] ?? null,
            'destination_number' => $validated['destination_number'] ?? null,
            'description' => $validated['description'] ?? null,
            'officer_id' => $validated['officer_id'] ?? null,
        ]);
        $log->save();

        return redirect()->back()->with('success', 'Catatan panggilan telepon berhasil disimpan.');
    }

    /**
     * Update Log Telepon
     */
    public function updatePhoneLog(PhoneLogRequest $request, string $id)
    {
        $log = PhoneLog::findOrFail($id);
        $log->update($request->validated());

        return redirect()->back()->with('success', 'Catatan panggilan telepon berhasil diperbarui.');
    }

    /**
     * Hapus Log Telepon
     */
    public function destroyPhoneLog(string $id)
    {
        $log = PhoneLog::findOrFail($id);
        $log->delete();

        return redirect()->back()->with('success', 'Catatan panggilan telepon berhasil dihapus.');
    }

    /**
     * Simpan Kontak Darurat Baru
     */
    public function storeEmergency(EmergencyContactRequest $request)
    {
        $validated = $request->validated();

        $contact = new EmergencyContact();
        $contact->forceFill([
            'id' => (string) Str::uuid(),
            'name' => $validated['name'],
            'ext' => $validated['ext'] ?? null,
            'hp' => $validated['hp'] ?? null,
            'lokasi' => $validated['lokasi'] ?? null,
            'description' => $validated['description'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
        ]);
        $contact->save();

        return redirect()->back()->with('success', "Kontak darurat {$contact->name} berhasil ditambahkan.");
    }

    /**
     * Update Kontak Darurat
     */
    public function updateEmergency(EmergencyContactRequest $request, string $id)
    {
        $contact = EmergencyContact::findOrFail($id);
        $contact->update($request->validated());

        return redirect()->back()->with('success', "Kontak darurat {$contact->name} berhasil diperbarui.");
    }

    /**
     * Hapus Kontak Darurat
     */
    public function destroyEmergency(string $id)
    {
        $contact = EmergencyContact::findOrFail($id);
        $name = $contact->name;
        $contact->delete();

        return redirect()->back()->with('success', "Kontak darurat {$name} berhasil dihapus.");
    }
}
