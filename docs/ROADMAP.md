# Roadmap Perbaikan & Migrasi Monolith Inertia.js

Gunakan dokumen ini untuk mengeksekusi perbaikan sistem secara bertahap. Centang (`[x]`) setiap item setelah diuji dan diverifikasi bebas error.

---

## Fase 1: Standarisasi Skema Database & Seeder (Prioritas Tertinggi)
Tujuan: Memastikan struktur database MySQL terdokumentasi 100% di dalam Laravel dan tidak lagi bergantung pada dump SQL manual.

- [x] **1.1 Buat File Migrasi Lengkap** di `database/migrations/` (dengan primary key `string(36)`) untuk tabel:
  - [x] `app_users` & `profiles`
  - [x] `employees`, `technicians`, & `secretaries`
  - [x] `tickets` (termasuk kolom `attachment_path`) & `ticket_logs`
  - [x] `notifications`
  - [x] `phone_logs` & `emergency_contacts`
- [x] **1.2 Normalisasi Relasi `phone_logs`**: Ubah `PhoneLogController.php` agar menyimpan dan memvalidasi `officer_id` langsung berdasarkan `employees.id` (hapus logic `LOWER(TRIM(name))` string matching ke `profiles`).
- [x] **1.3 Buat Database Seeder** di `database/seeders/DatabaseSeeder.php` untuk mengisi akun default Admin, akun contoh User, kategori masalah awal, dan kontak darurat.
- [x] **1.4 Uji Migrasi Bersih**: Backup database lokal saat ini, lalu pastikan perintah `php artisan migrate:fresh --seed` berjalan sukses tanpa error foreign key.

---

## Fase 2: Penguatan Jembatan Inertia & Persistent Layout
Tujuan: Menghilangkan error `useToast` saat akses URL langsung dan menyediakan data user/flash secara global.

- [x] **2.1 Lengkapi `HandleInertiaRequests.php`**: Bagikan `auth.user` (beserta data profil & role) dan `flash` (`success`, `error`) di method `share()`.
- [x] **2.2 Terapkan Persistent Layout di `resources/js/app.jsx`**: Bungkus halaman secara terpusat menggunakan `ToastProvider` dan `Layout` (kecuali halaman `Login.jsx`) sehingga seluruh halaman mandiri aman dari error konteks React.
- [x] **2.3 Sinkronkan Toast dengan Flash Message Laravel**: Pastikan setiap response `redirect()->back()->with('success', '...')` dari Laravel otomatis memunculkan notifikasi `Toast.jsx` di layar.

---

## Fase 3: Migrasi Navigasi ke URL-Driven Routing
Tujuan: Mengganti navigasi berbasis `useState` di `App.jsx` menjadi rute URL Inertia yang mendukung tombol Back/Forward browser dan bookmark.

- [x] **3.1 Daftarkan Rute Web Lengkap** di `routes/web.php` (dikelompokkan dengan middleware `auth` dan `EnsureUserIsAdmin`) untuk seluruh halaman:
  - `/dashboard`, `/tiket-saya`, `/inbox` (User)
  - `/admin/dashboard`, `/admin/semua-tiket`, `/admin/log-tiket`, `/admin/laporan`, `/admin/pegawai`, `/admin/teknisi`, `/admin/sekretaris`, `/admin/kategori`, `/admin/emergency`, `/admin/phone-in-out`, `/admin/log-phone` (Admin)
- [x] **3.2 Ubah Menu Sidebar & Header**: Ganti fungsi `onClick={() => setCurrentPage(...)}` pada `Sidebar.jsx`, `SidebarUser.jsx`, dan `Header.jsx` menjadi komponen `<Link href="...">` dari `@inertiajs/react`.
- [x] **3.3 Pensiunkan SPA Shell `App.jsx`**: Arahkan rute `/` langsung ke controller yang merender `Dashboard` (jika admin) atau `DashboardUser` (jika karyawan).

---

## Fase 4: Migrasi Data Fetching ke Controller Props & `useForm()`
Tujuan: Mengurangi ketergantungan pada `fetch` API manual dan memanfaatkan validasi form bawaan Inertia.js.

- [x] **4.1 Refactor Halaman Master Data & Tiket**: Kirim data daftar tiket, pegawai, kategori, dan log telepon langsung sebagai props dari Controller di `routes/web.php`.
- [x] **4.2 Refactor Form Modal ke `useForm()`**: Ubah form tambah/edit di `SemuaTiket.jsx`, `TiketSaya.jsx`, `Pegawai.jsx`, dan `KelolaKategori.jsx` agar menggunakan `useForm()` dari `@inertiajs/react` dan `FormRequest` di Laravel.

---

## Fase 5: Fitur Lampiran Bukti Tiket & Pembersihan Residu
Tujuan: Melengkapi kebutuhan operasional helpdesk dan membersihkan file sisa proyek lama.

- [x] **5.1 Aktifkan Upload Lampiran Tiket**: Jalankan `php artisan storage:link`, tambahkan input upload gambar/dokumen (maks. 2MB) pada form pembuatan tiket, dan tampilkan pratinjau lampiran di modal detail tiket.
- [x] **5.2 Bersihkan Residu Supabase**: Hapus file `resources/js/Services/supabaseClient.js`, `testSupabase.js`, paket `@supabase/supabase-js` dari `package.json`, serta variabel `VITE_SUPABASE_*` dari `.env` dan `.env.example`.
- [x] **5.3 Verifikasi Build Produksi**: Jalankan `npm run build` dan `php artisan test` untuk memastikan seluruh aplikasi siap deploy.