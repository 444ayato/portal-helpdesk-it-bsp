# UI Design System — Sistem Helpdesk & Ticketing PT Bumi Siak Pusako

## 1. Filosofi Desain & Aturan Anti-"AI Slop"
Antarmuka aplikasi ini mengadopsi gaya **Clean Operational Enterprise**: datar, ringkas, kontras tinggi, berbasis garis batas tipis (*hairline borders*), dan berfokus pada kecepatan pemindaian data (*scannability*).

### Larangan Keras (Anti-AI Slop Blacklist)
1. **DILARANG Kotak Singkatan Pengganti Ikon:** Hapus seluruh kotak teks seperti `TEK`, `UN`, `SLA`, atau inisial acak pada kartu statistik. Gunakan **100% ikon vektor `lucide-react`**.
2. **DILARANG Label Kicker Berulang & Teks Basa-Basi:** Hapus teks kecil huruf kapital di atas judul kartu (seperti `MONITORING`, `SERVICE LEVEL AGREEMENT`, `TEKNISI`) dan hapus subjudul deskriptif yang tidak memberi informasi baru (seperti *"Distribusi pencapaian SLA berdasarkan perhitungan dari Laravel"*). Judul bagian cukup ditulis sekali secara lugas.
3. **DILARANG Kartu Pastel Raksasa:** Jangan gunakan blok warna pastel lebar (`bg-green-100`, `bg-red-100`, `rounded-2xl`) untuk menampilkan angka ringkasan SLA. Gunakan baris metrik ringkas dengan indikator titik warna (*status dot*) atau angka bersih.
4. **DILARANG Shadow Tebal & Gradien:** Hindari `shadow-md`, `shadow-lg`, dan latar gradien biru tua mengilap. Gunakan permukaan datar (`bg-white`) dengan garis tepi `1px solid #E2E8F0` (`border-slate-200`).
5. **DILARANG Nested Scrollbar:** Tidak boleh ada scrollbar terpisah di dalam sidebar maupun di dalam kartu daftar (*Beban Teknisi*). Halaman hanya memiliki **satu scrollbar utama** pada area konten.

---

## 2. Sistem Tipografi (Fonts & Hierarchy)

### Jenis Font
- **Primary UI Font:** `Inter` (dimuat melalui Google Fonts / Bunny Fonts pada `resources/views/app.blade.php` dan ditetapkan sebagai `--font-sans` di `resources/css/app.css`).
- **Monospace Font:** `JetBrains Mono` (khusus untuk nomor tiket `TKT-202611-0001`, NIP pegawai, ekstensi telepon, dan stempel waktu).
- **Angka Sejajar (`tabular-nums`):** Wajib menambahkan class `tabular-nums` pada seluruh angka KPI, rasio beban teknisi (`1/5`), dan kolom tanggal/angka tabel agar sejajar vertikal.

### Skala Ukuran & Ketebalan
| Elemen UI | Ukuran & Line Height | Weight | Warna |
| :--- | :--- | :--- | :--- |
| **Judul Halaman (*Page Title*)** | `text-lg` (`18px`) | `font-semibold` (`600`) | `text-slate-900` |
| **Judul Kartu / Bagian (*Section Title*)** | `text-sm` (`14px`) | `font-semibold` (`600`) | `text-slate-900` |
| **Angka KPI Utama** | `text-2xl` (`24px`) `tabular-nums` | `font-semibold` (`600`) | `text-slate-900` |
| **Teks Isi & Tabel (*Body / Cell*)** | `text-[13px]` (`13px`) | `font-normal` (`400`) | `text-slate-700` |
| **Header Kolom Tabel** | `text-[11px]` (`11px`) `uppercase tracking-wider` | `font-medium` (`500`) | `text-slate-500` |
| **Teks Sekunder / Keterangan** | `text-xs` (`12px`) | `font-normal` (`400`) | `text-slate-500` |

---

## 3. Sistem Warna (Restrained Corporate Palette)

Menggunakan palet netral `Slate` sebagai fondasi utama agar mata tidak cepat lelah saat memantau ratusan tiket, dipadukan dengan aksen **Navy Korporat PT Bumi Siak Pusako (`#0F294A`)**.

### Token Permukaan & Garis Batas
- **Canvas Latar Halaman:** `#F8FAFC` (`bg-slate-50`)
- **Permukaan Kartu, Tabel & Modal:** `#FFFFFF` (`bg-white`)
- **Garis Batas Utama (*Hairline Border*):** `#E2E8F0` (`border-slate-200`)
- **Garis Pemisah Dalam (*Subtle Divider*):** `#F1F5F9` (`divide-slate-100`)
- **Warna Aksi Utama (*Primary Button*):** `#0F294A` (`bg-[#0F294A] hover:bg-[#173B69] text-white`)

### Warna Status & Prioritas (Compact Semantic Badges)
Status tiket dan prioritas ditampilkan dalam bentuk **badge kecil (`px-2 py-0.5 text-xs font-medium rounded-md border`)**, bukan blok besar:
- **`Pending` / `Low`:** `bg-slate-100 text-slate-700 border-slate-200`
- **`Open` / `Medium`:** `bg-sky-50 text-sky-700 border-sky-200`
- **`Assigned` / `Progress`:** `bg-amber-50 text-amber-700 border-amber-200`
- **`Done` / `Aman`:** `bg-emerald-50 text-emerald-700 border-emerald-200`
- **`Close`:** `bg-zinc-100 text-zinc-600 border-zinc-200`
- **`Overdue` / `Terlambat` / `Critical`:** `bg-rose-50 text-rose-700 border-rose-200`

---

## 4. Standar Ikonografi (`lucide-react`)

Gunakan pustaka **`lucide-react`** secara konsisten di seluruh komponen dengan aturan berikut:
- **Ketebalan Garis (`strokeWidth`):** `1.75` (terlihat tajam dan modern, tidak terlalu tipis maupun terlalu tebal).
- **Ukuran Standar:**
  - Menu Sidebar & Tombol Aksi: `size={16}` (`w-4 h-4`)
  - Header Topbar & Notifikasi: `size={18}` (`w-[18px] h-[18px]`)
  - Ikon Indikator Kartu KPI: `size={18}` di dalam wadah kecil `w-8 h-8 rounded-lg bg-slate-100 text-slate-600` (tanpa warna-warni mencolok).

---

## 5. Arsitektur Layout, Kontainer & Spacing

### Struktur Kerangka Aplikasi (`Layout.jsx`)
1. **Viewport Flex Tanpa Overflow Terpotong:**
   - Kontainer terluar menggunakan `min-h-screen flex bg-slate-50 text-slate-800 antialiased`.
   - **Sidebar Kiri:** Lebar tetap `w-60` (`240px`) dengan `shrink-0 sticky top-0 h-screen bg-white border-r border-slate-200 flex flex-col`. Desain sidebar terang (*light sidebar*) menyatu bersih dengan workspace dan menampilkan logo PT BSP + SKK Migas secara proporsional di bagian atas tanpa terpotong.
   - **Menu Aktif Sidebar:** Menggunakan latar halus `bg-slate-100 text-slate-900 font-medium rounded-md` dengan ikon gelap, bukan kotak gradasi besar.
2. **Topbar Ringkas (`Header.jsx`):**
   - Tinggi tetap `h-14` (`56px`), `sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-6 flex items-center justify-between`.
   - Sisi kiri menampilkan judul halaman aktif / breadcrumb; sisi kanan menampilkan tombol lonceng notifikasi dan dropdown profil singkat.
3. **Area Konten Utama (`main`):**
   - Menggunakan kontainer terpusat `max-w-[1400px] w-full mx-auto px-6 py-6 space-y-5`.

### Standar Kontainer & Radius
- **Radius Sudut (*Border Radius*):**
  - Kartu utama & Tabel: `rounded-lg` (`8px`)
  - Input form, Tombol & Item menu: `rounded-md` (`6px`)
  - Badge status: `rounded-md` (`6px`) atau `rounded-full` khusus untuk titik indikator (*dot*).
- **Padding Internal Kartu:** `p-4` (`16px`) untuk kartu metrik ringkas dan `p-5` (`20px`) untuk kontainer form atau panel utama.

---

## 6. Arsitektur Reusable Components (React 19)

Seluruh halaman di `resources/js/Pages/` **wajib menyusun antarmuka menggunakan komponen reusable** di bawah ini (*DRY / Don't Repeat Yourself*) dan dilarang menulis ulang markup tombol, badge status, input form, maupun tabel mentah secara berulang di setiap file halaman.

### 6.1 Struktur Folder Komponen (`resources/js/Components/`)
```text
resources/js/Components/
├── ui/                     # Komponen dasar (Primitives) lintas seluruh halaman
│   ├── PageHeader.jsx      # Header judul halaman + deskripsi singkat + slot tombol aksi
│   ├── Card.jsx            # Kontainer kartu standar (Card, CardHeader, CardBody)
│   ├── Button.jsx          # Tombol seragam (primary, secondary, ghost, danger + loading)
│   ├── StatusBadge.jsx     # Badge otomatis untuk status tiket, prioritas, & SLA
│   ├── DataTable.jsx       # Tabel data generik + header + empty state otomatis
│   ├── FormField.jsx       # Pembungkus label, input (Input, Select, Textarea), & error Inertia
│   ├── EmptyState.jsx      # Tampilan saat data tabel/pencarian kosong
│   └── ConfirmDialog.jsx   # Modal konfirmasi pengganti window.confirm()
├── Layout.jsx              # Kerangka persistent layout utama
├── Sidebar.jsx             # Navigasi samping Administrator
├── SidebarUser.jsx         # Navigasi samping Karyawan
├── Header.jsx              # Topbar notifikasi & profil pengguna
├── Modal.jsx               # Modal form standar
├── Toast.jsx               # Notifikasi umpan balik aksi
└── StatCard.jsx            # Kartu metrik KPI ringkas
```

### 6.2 Kontrak Props & Spesifikasi Tiap Komponen Dasar (`ui/`)

1. **`<PageHeader />` (`ui/PageHeader.jsx`)**
   - **Props:** `title` (string, wajib), `description` (string, opsional), `actions` (ReactNode, opsional untuk tombol seperti `+ Buat Tiket` atau `Export`).
   - **Tampilan:** Flex horizontal `flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3` dengan judul `text-lg font-semibold text-slate-900` dan deskripsi `text-xs text-slate-500`.

2. **`<Card />` (`ui/Card.jsx`)**
   - **Komponen:** `Card` (`bg-white border border-slate-200 rounded-lg`), `CardHeader` (`px-5 py-3.5 border-b border-slate-100 flex items-center justify-between`), dan `CardBody` (`p-5`).
   - **Props:** `className` (opsional untuk penyesuaian padding seperti `p-4` pada kartu KPI).

3. **`<Button />` (`ui/Button.jsx`)**
   - **Props:**
     - `variant`: `'primary'` (`bg-[#0F294A] hover:bg-[#173B69] text-white`), `'secondary'` (`bg-white hover:bg-slate-50 text-slate-700 border border-slate-300`), `'ghost'` (`hover:bg-slate-100 text-slate-600`), `'danger'` (`bg-rose-600 hover:bg-rose-700 text-white`).
     - `size`: `'sm'` (`h-8 px-3 text-xs`), `'md'` (`h-9 px-4 text-[13px]`).
     - `icon`: Komponen ikon `lucide-react` (opsional, dirender otomatis dengan `size={16} strokeWidth={1.75}`).
     - `loading`: Boolean (otomatis menonaktifkan tombol dan menampilkan spinner `Loader2` berputar saat `useForm().processing === true`).

4. **`<StatusBadge />` (`ui/StatusBadge.jsx`)**
   - **Props:** `type` (`'status' | 'priority' | 'sla'`), `value` (string, misal `'Pending'`, `'Progress'`, `'high'`, `'Terlambat'`).
   - **Aturan:** Menjadi *Single Source of Truth* pemetaan warna badge di seluruh sistem sehingga badge status di `Dashboard`, `SemuaTiket`, `TiketSaya`, dan `LogTicket` selalu identik.

5. **`<DataTable />` (`ui/DataTable.jsx`)**
   - **Props:**
     - `columns`: Array konfigurasi `{ key, label, align?: 'left'|'right'|'center', mono?: boolean, render?: (row) => ReactNode }`.
     - `data`: Array record dari props Inertia.
     - `keyField`: String (default `'id'`).
     - `emptyTitle` & `emptyDescription`: Teks yang diteruskan ke `<EmptyState />` bila `data.length === 0`.
   - **Tampilan:** Dibungkus `bg-white border border-slate-200 rounded-lg overflow-x-auto`, header `bg-slate-50/80 border-b border-slate-200`, baris `hover:bg-slate-50/70 transition-colors`, dan otomatis memakai font `JetBrains Mono` (`font-mono text-xs`) jika `mono: true`.

6. **`<FormField />`, `<Input />`, `<Select />`, `<Textarea />` (`ui/FormField.jsx`)**
   - **Props `FormField`:** `label`, `htmlFor`, `error` (langsung menerima `errors.nama_field` dari `useForm()` Inertia), `required` (opsional), `hint` (opsional).
   - **Standar Kontrol:** Tinggi input & select seragam `h-9 px-3 text-[13px] rounded-md border border-slate-300 bg-white focus:border-[#0F294A] focus:ring-2 focus:ring-[#0F294A]/10`. Bila prop `error` terisi, border otomatis berubah menjadi `border-rose-400` dan menampilkan pesan error `text-xs text-rose-600 mt-1`.

7. **`<EmptyState />` (`ui/EmptyState.jsx`)**
   - **Props:** `icon` (komponen `lucide-react`, default `Inbox`), `title`, `description`, `action` (ReactNode opsional).
   - **Tampilan:** Terpusat (`py-12 px-4 text-center`) dengan wadah ikon `w-10 h-10 rounded-lg bg-slate-100 text-slate-500 mx-auto mb-3`.

8. **`<ConfirmDialog />` (`ui/ConfirmDialog.jsx`)**
   - **Props:** `open`, `onClose`, `onConfirm`, `title`, `description`, `confirmText` (default `'Ya, Lanjutkan'`), `variant` (`'danger' | 'primary'`), `loading`.
   - **Aturan:** Wajib menggantikan seluruh pemanggilan `window.confirm()` bawaan browser saat menghapus data master atau menutup tiket.

---

## 7. Spesifikasi Komponen Halaman Utama

### A. Ringkasan KPI & SLA (Compact Unified Grid)
- Gabungkan ringkasan operasional dan status SLA ke dalam **baris grid horizontal yang padat** (`grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3`) agar seluruh metrik langsung terlihat di layar pertama (*above the fold*) tanpa menggulir halaman.
- Gunakan `<StatCard />` yang hanya memuat: Label metrik di atas (`text-xs text-slate-500`), ikon `lucide-react` kecil di sudut kanan atas, dan angka besar (`text-2xl font-semibold tabular-nums`) di bawahnya.

### B. Daftar Beban Teknisi (`Dashboard.jsx`)
- Tampilkan seluruh daftar teknisi secara penuh di dalam `<Card>` tanpa `max-h` yang memicu scrollbar internal.
- Gunakan tata letak baris horizontal ringkas (`py-2.5 flex items-center justify-between border-b border-slate-100 last:border-0`): avatar inisial kecil `w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-xs font-medium`, nama & spesialisasi di kiri, serta progress bar tipis `h-1.5 w-28 rounded-full bg-slate-100` dengan label rasio `1/5` (`tabular-nums`) di kanan.

### C. Form & Modal (`Modal.jsx`)
- Latar belakang overlay modal menggunakan `bg-slate-900/40 backdrop-blur-[1px]`.
- Kotak modal menggunakan `bg-white border border-slate-200 rounded-lg shadow-lg max-w-lg w-full`, dengan input di dalamnya wajib memakai komponen `<FormField />`, `<Input />`, dan `<Button />` dari `Components/ui/`.