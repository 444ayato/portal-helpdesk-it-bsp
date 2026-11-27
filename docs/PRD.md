# Product Requirements Document (PRD)
## Sistem Informasi Helpdesk & Ticketing IT — PT Bumi Siak Pusako (BSP)

### 1. Latar Belakang & Tujuan Produk
- **Latar Belakang:** Penanganan gangguan perangkat keras, jaringan, perangkat lunak, dan aplikasi operasional (seperti SAP) di lingkungan PT Bumi Siak Pusako membutuhkan pencatatan yang terpusat, terukur secara *Service Level Agreement* (SLA), serta memiliki jejak audit (*audit trail*) yang jelas.
- **Tujuan Utama:**
  1. Menyediakan kanal pengajuan tiket gangguan IT yang mudah diakses oleh seluruh karyawan.
  2. Memudahkan Administrator IT dalam memantau antrean tiket, membagi beban kerja teknisi secara adil, dan mendeteksi tiket yang melewati batas waktu penyelesaian (*overdue*).
  3. Mendigitalisasi pencatatan buku telepon operator (*Phone In/Out*), direktori kontak darurat perusahaan, serta pelaporan bulanan ke format PDF dan Excel.

---

### 2. Peran Pengguna (*User Personas & Roles*)

| Peran (`role`) | Deskripsi | Hak Akses & Tanggung Jawab Utama |
| :--- | :--- | :--- |
| **Karyawan / Pemohon (`user`)** | Pegawai PT BSP dari berbagai area/departemen yang membutuhkan bantuan IT. | Mengajukan tiket baru, melampirkan bukti kendala, memantau status tiket miliknya sendiri, melihat notifikasi pembaruan tiket, dan melihat kontak darurat. |
| **Administrator IT (`admin`)** | Staf pengelola Helpdesk IT PT BSP. | Memantau seluruh tiket masuk, memvalidasi dan mengubah status tiket, menugaskan teknisi IT sesuai kuota beban kerja, mengelola master data (pegawai, teknisi, sekretaris, kategori, kontak darurat), mencatat log telepon operator, serta mengunduh laporan PDF/Excel. |

---

### 3. Kebutuhan Fungsional & Kriteria Penerimaan (*Acceptance Criteria*)

#### Modul 1: Autentikasi & Manajemen Sesi
- **FR-01 Login Multi-Identitas:** Pengguna dapat masuk menggunakan salah satu dari tiga identitas: `username` akun, `email` profil, atau `email` induk pegawai.
- **FR-02 Pengalihan Berbasis Role:** Setelah login berhasil, sistem otomatis mengarahkan `admin` ke Dashboard Administrator dan `user` ke Dashboard Karyawan.

#### Modul 2: Manajemen Siklus Hidup Tiket (*Core Ticketing*)
- **FR-03 Pembuatan Tiket:**
  - Karyawan membuat tiket dengan mengisi judul, kategori permasalahan, tingkat prioritas (`low`, `medium`, `high`, `critical`), deskripsi kendala, dan lampiran gambar/dokumen opsional (maks. 2MB).
  - Tiket buatan karyawan otomatis berstatus awal **`Pending`** dan belum memiliki teknisi (`assigned_to = null`).
- **FR-04 Transisi Status Berurutan (*Sequential Flow*):**
  - Status tiket wajib mengikuti urutan:
    `Pending` $\rightarrow$ `Open` $\rightarrow$ `Assigned` $\rightarrow$ `Progress` $\rightarrow$ `Done` $\rightarrow$ `Close`.
  - Sistem menolak perubahan status yang melompati tahapan (kecuali pembatalan/penyesuaian khusus oleh Administrator).
- **FR-05 Penugasan Teknisi & Validasi Kuota:**
  - Administrator hanya dapat menugaskan teknisi yang berstatus aktif/tersedia (`is_available = true`).
  - Sistem memvalidasi jumlah tiket aktif milik teknisi tersebut agar tidak melebihi batas `max_active_tickets`.
- **FR-06 Penguncian Tiket Selesai:**
  - Tiket yang telah berstatus `Done` atau `Close` otomatis terkunci dari penyuntingan data oleh pengguna biasa guna menjaga integritas riwayat kerja.
- **FR-07 Audit Trail Otomatis:**
  - Setiap pembuatan tiket, perubahan status, penugasan teknisi, maupun penambahan catatan tindak lanjut wajib tersimpan otomatis ke dalam riwayat `ticket_logs` beserta identitas aktor dan waktu kejadian.

#### Modul 3: Dashboard Statistik, SLA & Notifikasi
- **FR-08 Dashboard KPI:** Menampilkan ringkasan jumlah tiket per status, distribusi tiket per area/departemen, serta filter berdasarkan rentang tanggal.
- **FR-09 Peringatan Tiket Kedaluwarsa (*Overdue Alert*):** Sistem mendeteksi tiket yang belum berstatus `Done`/`Close` dengan usia $\ge 3$ hari dan menampilkan peringatan notifikasi kepada Administrator.
- **FR-10 Pusat Notifikasi:** Menampilkan indikator jumlah notifikasi belum dibaca di header dan mendukung fitur tandai sudah dibaca (*mark as read*).

#### Modul 4: Master Data & Buku Telepon Operasional
- **FR-11 Pengelolaan Master Data:** Administrator dapat melakukan operasi CRUD pada data Pegawai, Teknisi IT, Sekretaris Departemen, Kategori Masalah, dan Kontak Darurat.
- **FR-12 Buku Telepon (`Phone In/Out`):** Operator dapat mencatat panggilan telepon masuk dan keluar beserta petugas pencatatnya (`officer_id`).

#### Modul 5: Pelaporan & Ekspor Dokumen
- **FR-13 Ekspor Laporan:** Administrator dapat mengekspor data rekap tiket dan log panggilan telepon berdasarkan filter periode ke dalam format **Excel (`.xlsx`)** dan **PDF (`.pdf`)**.

---

### 4. Kebutuhan Non-Fungsional (*Non-Functional Requirements*)
- **Keamanan & Otorisasi:** Seluruh endpoint dan halaman web dilindungi middleware autentikasi sesi Laravel (`auth:web`). Pengguna dengan role `user` dilarang keras mengakses rute `/admin/*` maupun melihat tiket milik karyawan lain.
- **Integritas Data:** Seluruh relasi antar-tabel menggunakan kunci referensi ID (`UUID` 36 karakter) dan dilindungi validasi `FormRequest` di sisi server.
- **Performa & Pengalaman Pengguna:** Navigasi antar-halaman menggunakan Inertia.js tanpa *full page reload*, dilengkapi umpan balik visual (*toast notification*) pada setiap aksi simpan, ubah, dan hapus.