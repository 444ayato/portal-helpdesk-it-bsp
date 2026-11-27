<<<<<<< HEAD
# Sistem Ticketing & Helpdesk IT — PT Bumi Siak Pusako

Aplikasi manajemen layanan bantuan IT (*IT Helpdesk Ticketing*), pemantauan SLA, buku telepon operator, dan direktori kontak darurat internal berbasis web untuk **PT Bumi Siak Pusako (BSP)**.

## Teknologi yang Digunakan
- **Backend:** Laravel 13 (PHP 8.3+)
- **Frontend:** React 19 & Tailwind CSS v4
- **Full-Stack Bridge:** Inertia.js v2
- **Database:** MySQL
- **Pelaporan:** jsPDF, jsPDF-AutoTable, SheetJS (`xlsx`)

## Fitur Utama
1. **Autentikasi Multi-Identitas & Role:** Login menggunakan username, email profil, atau email pegawai dengan pemisahan hak akses **Administrator IT** dan **Karyawan (Pemohon)**.
2. **Manajemen Siklus Hidup Tiket:** Pembuatan tiket gangguan, validasi alur status berurutan (`Pending` → `Open` → `Assigned` → `Progress` → `Done` → `Close`), penugasan teknisi berbasis kuota beban kerja aktif, serta penguncian tiket selesai.
3. **Monitoring SLA & Notifikasi Otomatis:** Dashboard statistik real-time per area/departemen serta peringatan otomatis untuk tiket yang melewati batas waktu penyelesaian ($\ge 3$ hari).
4. **Audit Trail & Pelaporan:** Pencatatan otomatis setiap riwayat perubahan status tiket dan ekspor laporan ke format **PDF** maupun **Excel (`.xlsx`)**.
5. **Buku Telepon & Kontak Darurat:** Pencatatan log panggilan masuk/keluar operator helpdesk serta daftar kontak darurat operasional perusahaan.

## Panduan Instalasi Lokal (Laragon)

1. **Clone atau salin proyek** ke direktori `C:\laragon\www\helpdesk-laravel`.
2. **Instal dependensi PHP dan JavaScript:**
   ```bash
   composer install
   npm install
   ```
3. **Konfigurasi file `.env`:**
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```
   Sesuaikan pengaturan koneksi database MySQL pada file `.env` (`DB_DATABASE=helpdesk_bsp`).
4. **Jalankan migrasi database, seeder, dan link storage:**
   ```bash
   php artisan migrate --seed
   php artisan storage:link
   ```
5. **Jalankan server pengembangan (2 terminal):**
   ```bash
   # Terminal 1
   php artisan serve

   # Terminal 2
   npm run dev
   ```
   Akses aplikasi melalui browser di `http://127.0.0.1:8000`.
=======
# Portal Helpdesk IT — PT Bumi Siak Pusako

Sistem IT Helpdesk untuk pengelolaan tiket, teknisi, phonebook, log aktivitas, laporan tiket, dan administrasi helpdesk PT Bumi Siak Pusako.

Aplikasi dibangun menggunakan React + Vite dan terhubung ke Supabase sebagai backend/database.

---

## 1. Informasi Project

Nama aplikasi:

Portal Helpdesk IT — PT Bumi Siak Pusako

Lokasi project Windows:

C:\tiket-bsp\tiket-app

Teknologi utama:

- React
- Vite
- JavaScript
- Supabase
- PostgreSQL
- Supabase Authentication
- Supabase Row Level Security (RLS)

---

## 2. Menjalankan Project

Buka terminal VS Code.

Pastikan berada di folder:

```text
C:\tiket-bsp\tiket-app
>>>>>>> 0f8bc38e690d9089a8d3886ee2431c90d3c986ac
