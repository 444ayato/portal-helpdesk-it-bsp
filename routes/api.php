<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\EmergencyContactController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PhoneLogController;
use App\Http\Controllers\Api\ProblemCategoryController;
use App\Http\Controllers\Api\SecretaryController;
use App\Http\Controllers\Api\TechnicianController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\Api\UserManagementController;
use Illuminate\Support\Facades\Route;

Route::middleware('web')->group(function () {

    // AUTENTIKASI
    Route::post('/login', [AuthController::class, 'login']);
    Route::get('/me', [AuthController::class, 'me']);

    Route::middleware('auth:web')->group(function () {

        Route::post('/logout', [AuthController::class, 'logout']);

        // DASHBOARD
        Route::get('/dashboard', [
            DashboardController::class,
            'index',
        ]);

        // NOTIFIKASI
        Route::get('/notifications', [
            NotificationController::class,
            'index',
        ]);

        Route::patch('/notifications/read', [
            NotificationController::class,
            'markRead',
        ]);

        Route::patch('/notifications', [
            NotificationController::class,
            'update',
        ]);

        // DATA MASTER: BACA
        Route::get('/employees', [
            EmployeeController::class,
            'index',
        ]);

        Route::get('/technicians', [
            TechnicianController::class,
            'index',
        ]);

        Route::get('/emergency-contacts', [
            EmergencyContactController::class,
            'index',
        ]);

        Route::get('/secretaries', [
            SecretaryController::class,
            'index',
        ]);

        // KATEGORI PERMASALAHAN: BACA
        Route::get('/problem-categories', [
            ProblemCategoryController::class,
            'index',
        ]);

        // TIKET
        Route::get('/tickets', [
            TicketController::class,
            'index',
        ]);

        Route::post('/tickets', [
            TicketController::class,
            'store',
        ]);

        Route::get('/tickets/{id}', [
            TicketController::class,
            'show',
        ]);

        Route::get('/tickets/{id}/logs', [
            TicketController::class,
            'logs',
        ]);

        // LOG TELEPON
        Route::get('/phone-logs', [
            PhoneLogController::class,
            'index',
        ]);

        Route::post('/phone-logs', [
            PhoneLogController::class,
            'store',
        ]);

        Route::put('/phone-logs/{id}', [
            PhoneLogController::class,
            'update',
        ]);

        Route::post('/phone-logs/{id}/delete', [
            PhoneLogController::class,
            'destroy',
        ]);

        // KHUSUS ADMIN
        Route::middleware('admin')->group(function () {

            Route::get('/users', [
                UserManagementController::class,
                'index',
            ]);

            // KELOLA EMPLOYEE
            Route::post('/employees', [
                EmployeeController::class,
                'store',
            ]);

            Route::put('/employees/{id}', [
                EmployeeController::class,
                'update',
            ]);

            // KELOLA TEKNISI
            Route::post('/technicians', [
                TechnicianController::class,
                'store',
            ]);

            Route::put('/technicians/{id}', [
                TechnicianController::class,
                'update',
            ]);

            // KELOLA KONTAK DARURAT
            Route::post('/emergency-contacts', [
                EmergencyContactController::class,
                'store',
            ]);

            Route::put('/emergency-contacts/{id}', [
                EmergencyContactController::class,
                'update',
            ]);

            // KELOLA SEKRETARIS
            Route::post('/secretaries', [
                SecretaryController::class,
                'store',
            ]);

            Route::put('/secretaries/{id}', [
                SecretaryController::class,
                'update',
            ]);

            // KELOLA TIKET
            Route::put('/tickets/{id}', [
                TicketController::class,
                'update',
            ]);

            // KELOLA KATEGORI PERMASALAHAN
            Route::post('/problem-categories', [
                ProblemCategoryController::class,
                'store',
            ]);

            Route::put('/problem-categories/{id}', [
                ProblemCategoryController::class,
                'update',
            ]);

            Route::delete('/problem-categories/{id}', [
                ProblemCategoryController::class,
                'destroy',
            ]);

        });

    });

});
