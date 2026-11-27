<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with initial master & demo data.
     */
    public function run(): void
    {
        $now = now();

        // ============================================================
        // 1. DATA PEGAWAI (EMPLOYEES)
        // ============================================================
        $adminEmployeeId = (string) Str::uuid();
        $techEmployeeId = (string) Str::uuid();
        $userEmployeeId = (string) Str::uuid();

        DB::table('employees')->insert([
            [
                'id' => $adminEmployeeId,
                'name' => 'Administrator IT',
                'badge' => 'IT-001',
                'ext' => '101',
                'hp' => '081200000001',
                'email' => 'admin@bsp.co.id',
                'jabatan' => 'IT Administrator',
                'department' => 'ICT',
                'area' => 'Pekanbaru',
                'is_active' => true,
                'auth_user_id' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => $techEmployeeId,
                'name' => 'Ahmad Teknisi',
                'badge' => 'TECH-001',
                'ext' => '102',
                'hp' => '081200000002',
                'email' => 'ahmad.teknisi@bsp.co.id',
                'jabatan' => 'Staff IT Support',
                'department' => 'ICT',
                'area' => 'Pekanbaru',
                'is_active' => true,
                'auth_user_id' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => $userEmployeeId,
                'name' => 'Budi Santoso',
                'badge' => 'EMP-001',
                'ext' => '201',
                'hp' => '081200000003',
                'email' => 'budi@bsp.co.id',
                'jabatan' => 'Staff Operasional',
                'department' => 'Production Operation',
                'area' => 'Zamrud',
                'is_active' => true,
                'auth_user_id' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        // ============================================================
        // 2. PROFIL PENGGUNA (PROFILES)
        // ============================================================
        $adminProfileId = (string) Str::uuid();
        $techProfileId = (string) Str::uuid();
        $userProfileId = (string) Str::uuid();

        DB::table('profiles')->insert([
            [
                'id' => $adminProfileId,
                'full_name' => 'Administrator IT',
                'email' => 'admin@bsp.co.id',
                'role' => 'admin',
                'is_active' => true,
                'avatar_url' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => $techProfileId,
                'full_name' => 'Ahmad Teknisi',
                'email' => 'ahmad.teknisi@bsp.co.id',
                'role' => 'user',
                'is_active' => true,
                'avatar_url' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => $userProfileId,
                'full_name' => 'Budi Santoso',
                'email' => 'budi@bsp.co.id',
                'role' => 'user',
                'is_active' => true,
                'avatar_url' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        // ============================================================
        // 3. AKUN LOGIN (APP_USERS)
        // ============================================================
        $defaultPassword = Hash::make('bsp2026');

        DB::table('app_users')->insert([
            [
                'id' => (string) Str::uuid(),
                'username' => 'admin@bsp.co.id',
                'password_hash' => $defaultPassword,
                'profile_id' => $adminProfileId,
                'employee_id' => $adminEmployeeId,
                'role' => 'admin',
                'is_active' => true,
                'last_login_at' => null,
                'remember_token' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'username' => 'admin',
                'password_hash' => $defaultPassword,
                'profile_id' => $adminProfileId,
                'employee_id' => $adminEmployeeId,
                'role' => 'admin',
                'is_active' => true,
                'last_login_at' => null,
                'remember_token' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'username' => 'user',
                'password_hash' => $defaultPassword,
                'profile_id' => $userProfileId,
                'employee_id' => $userEmployeeId,
                'role' => 'user',
                'is_active' => true,
                'last_login_at' => null,
                'remember_token' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'username' => 'budi@bsp.co.id',
                'password_hash' => $defaultPassword,
                'profile_id' => $userProfileId,
                'employee_id' => $userEmployeeId,
                'role' => 'user',
                'is_active' => true,
                'last_login_at' => null,
                'remember_token' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        // ============================================================
        // 4. MASTER TEKNISI IT (TECHNICIANS)
        // ============================================================
        DB::table('technicians')->insert([
            [
                'id' => (string) Str::uuid(),
                'employee_id' => $techEmployeeId,
                'specialty' => 'Hardware & Network',
                'max_active_tickets' => 5,
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'employee_id' => $adminEmployeeId,
                'specialty' => 'SAP & Sistem Informasi',
                'max_active_tickets' => 5,
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        // ============================================================
        // 5. MASTER KATEGORI PERMASALAHAN (PROBLEM_CATEGORIES)
        // ============================================================
        $categories = [
            [
                'id' => (string) Str::uuid(),
                'name' => 'Perangkat Keras (Hardware)',
                'description' => 'Kerusakan PC, Laptop, Monitor, Printer, Scanner, atau perangkat fisik kantor lainnya.',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'name' => 'Jaringan & Internet (Network)',
                'description' => 'Gangguan WiFi, kabel LAN, koneksi internet, akses VPN, atau konfigurasi IP.',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'name' => 'Perangkat Lunak (Software)',
                'description' => 'Masalah sistem operasi Windows, instalasi software kantor, lisensi Microsoft Office, atau antivirus.',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'name' => 'Sistem Informasi & SAP ERP',
                'description' => 'Kendala modul SAP ERP, error transaksi aplikasi internal BSP, atau hak akses modul bisnis.',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'name' => 'Email & Akun Pengguna',
                'description' => 'Reset password, kendala pengiriman email perusahaan, kuota mailbox, atau konfigurasi Outlook.',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'name' => 'Telekomunikasi & PABX',
                'description' => 'Gangguan nomor ekstensi telepon meja, PABX kantor, atau panggilan telepon antar-area.',
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        DB::table('problem_categories')->insert($categories);

        // ============================================================
        // 6. DIREKTORI KONTAK DARURAT (EMERGENCY_CONTACTS)
        // ============================================================
        DB::table('emergency_contacts')->insert([
            [
                'id' => (string) Str::uuid(),
                'name' => 'HSE & Keselamatan Kerja',
                'ext' => '112',
                'hp' => '08117500112',
                'lokasi' => 'Zamrud Field',
                'description' => 'Tanggap darurat kecelakaan kerja & keselamatan operasional lapangan.',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'name' => 'Security / Keamanan Pusat',
                'ext' => '110',
                'hp' => '08117500110',
                'lokasi' => 'Head Office Pekanbaru',
                'description' => 'Pos pengamanan utama kantor pusat PT Bumi Siak Pusako.',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'name' => 'IT Helpdesk Hotline',
                'ext' => '101',
                'hp' => '08117500101',
                'lokasi' => 'ICT Head Office',
                'description' => 'Layanan darurat infrastruktur IT, jaringan, dan server pusat.',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => (string) Str::uuid(),
                'name' => 'Klinik & Medis Lapangan',
                'ext' => '118',
                'hp' => '08117500118',
                'lokasi' => 'Zamrud & Pedada',
                'description' => 'Tim medis dan pertolongan pertama gawat darurat area operasional.',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);
    }
}
