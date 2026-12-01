# AGENTS.md — Panduan Pengembangan Sistem Ticketing PT Bumi Siak Pusako

## 1. Identitas & Stack Teknologi
Proyek ini adalah **Sistem Informasi Helpdesk & Ticketing Internal PT Bumi Siak Pusako (BSP)** dengan arsitektur **Full-Stack Monolith**:
- **Backend:** Laravel 13 (PHP 8.3+), Eloquent ORM, Laravel Sanctum (`auth:web` session).
- **Bridge / Routing:** Inertia.js v2 (`inertiajs/inertia-laravel` & `@inertiajs/react`).
- **Frontend:** React 19, Tailwind CSS v4 (`@tailwindcss/vite`), Vite 7.
- **Database:** MySQL (`helpdesk_bsp`).
- **Library Pendukung:** `jspdf`, `jspdf-autotable` (export PDF), `xlsx` (export Excel).

---

## 2. Aturan Arsitektur Wajib (Strict Conventions)

### A. Aturan Inertia.js & Navigasi (Anti-SPA Shell)
- **DILARANG** menambah menu baru menggunakan state internal (`useState('dashboard')`) di dalam `App.jsx`. Semua perpindahan halaman wajib menggunakan URL berbasis rute Laravel di `routes/web.php` dan komponen `<Link>` atau `router.visit()` dari `@inertiajs/react`.
- **Persistent Layout:** Semua halaman terautentikasi wajib dibungkus menggunakan Inertia Persistent Layout (`Layout.jsx` + `ToastProvider`) yang dikonfigurasi terpusat di `resources/js/app.jsx` agar halaman tidak mengalami error `useToast harus digunakan di dalam ToastProvider` saat diakses langsung lewat URL atau di-refresh.
- **Shared Props Global:** Data `auth.user` (termasuk role admin/user) dan `flash` (`success`, `error`) wajib dibagikan melalui `App\Http\Middleware\HandleInertiaRequests::share()`, bukan diambil berulang-ulang lewat `GET /api/me`.

### B. Pengambilan Data & Pengiriman Form
- **Server-Driven Props:** Untuk halaman baru atau halaman yang direfaktor ke web route, kirim data awal langsung dari Controller Laravel melalui `Inertia::render('Folder/NamaHalaman', [...])`.
- **Form Submission:** Gunakan hook `useForm()` dari `@inertiajs/react` untuk pengiriman form dan tampilkan error validasi per-field dari objek `errors`.
- **Validasi Backend:** Semua request `POST` dan `PUT/PATCH` wajib divalidasi menggunakan Laravel `FormRequest` di `app/Http/Requests/`.

### C. Aturan Database & Model Eloquent
- **Primary Key:** Seluruh model bisnis menggunakan primary key bertipe `string` / UUID (`public $incrementing = false; protected $keyType = 'string';`). Pastikan setiap file migrasi baru mendefinisikan `$table->string('id', 36)->primary();` secara konsisten.
- **DILARANG String Matching Relasi:** Jangan pernah mencocokkan relasi antar-tabel menggunakan `LOWER(TRIM(name))`. Gunakan relasi foreign key ID yang eksplisit (`employees.id`, `profiles.id`, `problem_categories.id`).
- **Skema Migrasi:** Setiap perubahan struktur tabel wajib dibuatkan file migrasi di `database/migrations/` agar proyek bisa dijalankan ulang kapan saja dengan `php artisan migrate:fresh --seed`.

### D. Larangan Residu Kode Lama
- **JANGAN** gunakan atau impor `@supabase/supabase-js`, `supabaseClient.js`, maupun `dummyData.js` pada fitur baru. Seluruh sumber data harus berasal dari database MySQL melalui Eloquent Laravel.

### E. Standar UI Design System & Reusable Components
- **Wajib Patuh `docs/UI_DESIGN.md`:** Seluruh antarmuka harus mengikuti pedoman UI Clean Operational Enterprise: bebas "AI slop" (tanpa kotak inisial teks pengganti ikon, tanpa label kicker kapital berulang, tanpa kartu pastel raksasa, tanpa nested scrollbar).
- **Gunakan Komponen Reusable:** Setiap halaman wajib memanfaatkan komponen dasar dari `resources/js/Components/ui/` (`PageHeader`, `Card`, `Button`, `StatusBadge`, `DataTable`, `FormField`, `EmptyState`, `ConfirmDialog`).
- **Ikonografi & Tipografi:** Seluruh ikon wajib menggunakan `lucide-react` (strokeWidth 1.75). Tipografi menggunakan font `Inter`, monospace `JetBrains Mono` untuk nomor tiket & NIP, serta utilitas `tabular-nums` untuk angka sejajar.

---

## 3. Struktur Direktori Standar
- `app/Http/Controllers/` — Web Controller untuk merender halaman Inertia (`Inertia::render`).
- `app/Http/Controllers/Api/` — Endpoint JSON internal (untuk polling notifikasi & transisi bertahap).
- `app/Http/Requests/` — Kelas validasi input form.
- `app/Models/` — 13 Eloquent Model bisnis.
- `resources/js/Pages/` — Halaman Inertia (`Dashboard/`, `Ticketing/`, `DataPegawai/`, `Phonebook/`, `User/`, `Admin/`).
- `resources/js/Components/` — Komponen UI reusable (`Layout.jsx`, `Header.jsx`, `Sidebar.jsx`, `SidebarUser.jsx`, `Modal.jsx`, `Toast.jsx`, `StatCard.jsx`).
- `resources/js/Services/` — Helper frontend (`api.js`, `userRole.js`).
- `public/images/` — Seluruh aset logo dan gambar statis perusahaan.

---

## 4. Aturan Bisnis Inti Domain Ticketing BSP
1. **Alur Status Tiket (Sequential Flow):** Perubahan status tiket hanya boleh berjalan berurutan:
   `Pending` -> `Open` -> `Assigned` -> `Progress` -> `Done` -> `Close`.
2. **Penguncian Tiket:** Tiket yang sudah berstatus `Done` atau `Close` terkunci dan tidak boleh diubah datanya kecuali dibuka kembali oleh Administrator.
3. **Kuota Teknisi:** Penugasan tiket ke teknisi IT wajib memeriksa batas `max_active_tickets` pada tabel `technicians`.
4. **Audit Trail Otomatis:** Setiap pembuatan tiket, perubahan status, atau pergantian teknisi wajib mencatat baris riwayat baru ke tabel `ticket_logs`.
5. **Deteksi Overdue SLA:** Tiket yang belum berstatus `Done`/`Close` selama $\ge 3$ hari otomatis memicu peringatan notifikasi overdue.