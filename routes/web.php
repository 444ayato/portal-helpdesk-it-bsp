<?php

use App\Http\Controllers\Web\AuthController;
use App\Http\Controllers\Web\DashboardController;
use App\Http\Controllers\Web\EmployeeController;
use App\Http\Controllers\Web\PhonebookController;
use App\Http\Controllers\Web\TicketController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes (Inertia.js Monolith)
|--------------------------------------------------------------------------
|
| Rute frontend aplikasi Helpdesk IT PT Bumi Siak Pusako.
| Terstruktur dengan middleware autentikasi dan otorisasi role berbasis URL.
|
*/

// Root redirector: mengarahkan ke /admin/dashboard, /dashboard, atau /login
Route::get('/', [DashboardController::class, 'index'])->name('home');

// Autentikasi Publik
Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

// Rute Terautentikasi (User & Admin)
Route::middleware('auth:web')->group(function () {
    // ----------------------------------------------------
    // Rute Portal Karyawan / User
    // ----------------------------------------------------
    Route::get('/dashboard', [DashboardController::class, 'user'])->name('user.dashboard');
    Route::get('/tiket-saya', [TicketController::class, 'myTickets'])->name('user.tickets');
    Route::post('/tiket-saya', [TicketController::class, 'store'])->name('user.tickets.store');
    Route::get('/inbox', [TicketController::class, 'userInbox'])->name('user.inbox');

    // Phonebook (Bisa diakses oleh Karyawan & Admin)
    Route::get('/phone-in-out', [PhonebookController::class, 'phoneInOut'])->name('user.phone-in-out');
    Route::get('/log-phone', [PhonebookController::class, 'logPhone'])->name('user.phone-logs');
    Route::get('/emergency', [PhonebookController::class, 'emergency'])->name('user.emergency');

    // ----------------------------------------------------
    // Rute Portal Administrator (Hanya role admin)
    // ----------------------------------------------------
    Route::prefix('admin')->middleware('admin')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'admin'])->name('admin.dashboard');

        // Ticketing
        Route::get('/semua-tiket', [TicketController::class, 'allTickets'])->name('admin.tickets');
        Route::post('/semua-tiket', [TicketController::class, 'store'])->name('admin.tickets.store');
        Route::put('/semua-tiket/{id}', [TicketController::class, 'update'])->name('admin.tickets.update');
        Route::delete('/semua-tiket/{id}', [TicketController::class, 'destroy'])->name('admin.tickets.destroy');

        Route::get('/log-tiket', [TicketController::class, 'logs'])->name('admin.ticket-logs');
        Route::get('/log-ticket', [TicketController::class, 'logs']);
        Route::get('/laporan', [TicketController::class, 'reports'])->name('admin.ticket-reports');
        Route::get('/laporan-tiket', [TicketController::class, 'reports']);
        Route::get('/inbox', [TicketController::class, 'adminInbox'])->name('admin.inbox');

        // Kategori Masalah
        Route::get('/kategori', [TicketController::class, 'categories'])->name('admin.categories');
        Route::get('/kelola-kategori', [TicketController::class, 'categories']);
        Route::post('/kategori', [TicketController::class, 'storeCategory'])->name('admin.categories.store');
        Route::put('/kategori/{id}', [TicketController::class, 'updateCategory'])->name('admin.categories.update');
        Route::delete('/kategori/{id}', [TicketController::class, 'destroyCategory'])->name('admin.categories.destroy');

        // Master Data Pegawai
        Route::get('/pegawai', [EmployeeController::class, 'employees'])->name('admin.employees');
        Route::post('/pegawai', [EmployeeController::class, 'storeEmployee'])->name('admin.employees.store');
        Route::put('/pegawai/{id}', [EmployeeController::class, 'updateEmployee'])->name('admin.employees.update');
        Route::delete('/pegawai/{id}', [EmployeeController::class, 'destroyEmployee'])->name('admin.employees.destroy');

        // Master Data Teknisi IT
        Route::get('/teknisi', [EmployeeController::class, 'technicians'])->name('admin.technicians');
        Route::get('/technicians', [EmployeeController::class, 'technicians']);
        Route::post('/teknisi', [EmployeeController::class, 'storeTechnician'])->name('admin.technicians.store');
        Route::put('/teknisi/{id}', [EmployeeController::class, 'updateTechnician'])->name('admin.technicians.update');
        Route::delete('/teknisi/{id}', [EmployeeController::class, 'destroyTechnician'])->name('admin.technicians.destroy');

        // Master Data Sekretaris
        Route::get('/sekretaris', [EmployeeController::class, 'secretaries'])->name('admin.secretaries');
        Route::post('/sekretaris', [EmployeeController::class, 'storeSecretary'])->name('admin.secretaries.store');
        Route::put('/sekretaris/{id}', [EmployeeController::class, 'updateSecretary'])->name('admin.secretaries.update');
        Route::delete('/sekretaris/{id}', [EmployeeController::class, 'destroySecretary'])->name('admin.secretaries.destroy');

        // Master Data Petugas
        Route::get('/petugas', [EmployeeController::class, 'officers'])->name('admin.officers');

        // Phonebook Admin (CRUD)
        Route::get('/phone-in-out', [PhonebookController::class, 'phoneInOut'])->name('admin.phone-in-out');
        Route::post('/phone-in-out', [PhonebookController::class, 'storePhoneLog'])->name('admin.phone-in-out.store');
        Route::put('/phone-in-out/{id}', [PhonebookController::class, 'updatePhoneLog'])->name('admin.phone-in-out.update');
        Route::delete('/phone-in-out/{id}', [PhonebookController::class, 'destroyPhoneLog'])->name('admin.phone-in-out.destroy');

        Route::get('/log-phone', [PhonebookController::class, 'logPhone'])->name('admin.phone-logs');

        Route::get('/emergency', [PhonebookController::class, 'emergency'])->name('admin.emergency');
        Route::post('/emergency', [PhonebookController::class, 'storeEmergency'])->name('admin.emergency.store');
        Route::put('/emergency/{id}', [PhonebookController::class, 'updateEmergency'])->name('admin.emergency.update');
        Route::delete('/emergency/{id}', [PhonebookController::class, 'destroyEmergency'])->name('admin.emergency.destroy');
    });
});
