# Arsitektur Teknis & Desain Database — Sistem Ticketing PT Bumi Siak Pusako

## 1. Gambaran Umum Alur Sistem
Sistem berjalan dalam satu aplikasi monolitik Laravel 13 + Inertia.js v2:
1. Pengguna mengakses URL rute web (`routes/web.php`).
2. Middleware `HandleInertiaRequests` menyisipkan data global (`auth.user`, `flash`) ke dalam payload Inertia.
3. Controller memanggil Eloquent Model dari MySQL (`helpdesk_bsp`) dan merender komponen React di `resources/js/Pages/`.
4. `app.jsx` membungkus komponen halaman ke dalam `ToastProvider` dan `Layout` secara persisten sehingga perpindahan antar-menu berlangsung instan tanpa memuat ulang seluruh halaman browser.

---

## 2. Desain Entitas & Relasi Database (MySQL)

Seluruh tabel bisnis menggunakan Primary Key bertipe `VARCHAR(36)` (UUID/String non-incrementing):

### A. Manajemen Pengguna & SDM
1. **`app_users`**: Akun autentikasi login (`id`, `username`, `password`, `role` [`admin` | `user`], `is_active`, `remember_token`, `timestamps`).
2. **`profiles`**: Profil pengguna terautentikasi (`id`, `app_user_id` FK, `employee_id` FK nullable, `full_name`, `email`, `avatar_url`, `timestamps`).
3. **`employees`**: Data induk pegawai PT BSP (`id`, `nip`, `name`, `email`, `department`, `position`, `area`, `phone`, `timestamps`).
4. **`technicians`**: Pegawai yang ditunjuk sebagai teknisi IT (`id`, `employee_id` FK -> `employees.id`, `specialty`, `max_active_tickets`, `is_available`, `timestamps`).
5. **`secretaries`**: Data sekretaris per departemen/area (`id`, `employee_id` FK -> `employees.id`, `department`, `extension`, `timestamps`).

### B. Modul Operasional Ticketing
6. **`problem_categories`**: Kategori masalah IT (`id`, `name`, `description`, `sla_hours`, `is_active`, `timestamps`).
7. **`tickets`**: Data tiket utama (`id`, `ticket_number`, `title`, `description`, `priority` [`low` | `medium` | `high` | `critical`], `status` [`Pending` | `Open` | `Assigned` | `Progress` | `Done` | `Close`], `category_id` FK -> `problem_categories.id`, `created_by` FK -> `profiles.id`, `assigned_to` FK -> `technicians.id` nullable, `attachment_path` nullable, `resolved_at` nullable, `closed_at` nullable, `timestamps`).
8. **`ticket_logs`**: Riwayat audit perubahan tiket (`id`, `ticket_id` FK -> `tickets.id`, `actor_id` FK -> `profiles.id`, `old_status`, `new_status`, `note`, `timestamps`).
9. **`notifications`**: Notifikasi in-app (`id`, `user_id` FK -> `profiles.id`, `ticket_id` FK nullable, `title`, `message`, `type`, `is_read`, `timestamps`).

### C. Modul Buku Telepon & Kontak Darurat
10. **`phone_logs`**: Log panggilan masuk & keluar helpdesk (`id`, `call_type` [`in` | `out`], `caller_name`, `department`, `phone_number`, `subject`, `notes`, `officer_id` FK -> `employees.id`, `call_time`, `timestamps`).
11. **`emergency_contacts`**: Daftar kontak darurat operasional PT BSP (`id`, `unit_name`, `contact_person`, `phone_number`, `category`, `location`, `timestamps`).

---

## 3. Matriks Hak Akses (Role-Based Access Control)

| Fitur / Modul | Karyawan (`user`) | Administrator (`admin`) |
| :--- | :---: | :---: |
| Dashboard Statistik Pribadi (`DashboardUser`) | Ya | - |
| Dashboard Statistik Global & SLA (`Dashboard`) | - | Ya |
| Buat Tiket Baru (`TiketSaya`) | Ya (Status awal: `Pending`) | Ya |
| Lihat Tiket Milik Sendiri | Ya | Ya |
| Lihat & Kelola Semua Tiket (`SemuaTiket`) | - | Ya |
| Ubah Status & Tugaskan Teknisi | - | Ya (Validasi kuota teknisi) |
| Lihat Riwayat Audit (`LogTicket`) | Tiket sendiri | Semua tiket |
| Export Laporan Tiket PDF / Excel | - | Ya |
| Kelola Master Data (Pegawai, Teknisi, Kategori, Sekretaris, Emergency) | - | Ya |
| Buku Telepon (`PhoneInOut` & `LogPhone`) | Baca / Terbatas | Kelola penuh |