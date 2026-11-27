# Spesifikasi Skema Database — Sistem Ticketing PT Bumi Siak Pusako

- **DBMS:** MySQL 8.0+ (Database: `helpdesk_bsp`)
- **Konvensi Primary Key:** Seluruh tabel bisnis menggunakan Primary Key bertipe `VARCHAR(36)` (UUID non-incrementing) agar kompatibel penuh dengan konfigurasi Eloquent Model (`public $incrementing = false; protected $keyType = 'string';`).
- **Konvensi Timestamp:** Seluruh tabel menyertakan kolom `created_at` dan `updated_at` (`TIMESTAMP NULL`) kecuali tabel event log yang hanya menggunakan `created_at`.

---

## 1. Diagram Relasi Entitas (*Entity Relationship*)

```mermaid
erDiagram
    app_users ||--o| profiles : "memiliki profile_id"
    app_users ||--o| employees : "memiliki employee_id"
    employees ||--o| technicians : "ditugaskan sebagai"
    employees ||--o| secretaries : "referensi pegawai"
    employees ||--o{ phone_logs : "mencatat (officer_id)"

    profiles ||--o{ tickets : "membuat (created_by)"
    problem_categories ||--o{ tickets : "mengategorikan (category_id)"
    technicians ||--o{ tickets : "menangani (technician_id)"
    employees ||--o{ tickets : "pemohon (reporter_employee_id)"

    tickets ||--o{ ticket_logs : "memiliki riwayat"
    profiles ||--o{ ticket_logs : "dilakukan oleh (performed_by)"

    profiles ||--o{ notifications : "menerima (user_id)"
    tickets ||--o{ notifications : "memicu (ticket_id)"
```

---

## 2. Kamus Data (*Data Dictionary*) Per Tabel

### A. Kelompok Autentikasi & Sumber Daya Manusia

#### 1. `profiles` (Profil Pengguna Aplikasi)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID profil pengguna |
| `full_name` | `VARCHAR(150)` | `NOT NULL` | Nama lengkap pengguna |
| `email` | `VARCHAR(150)` | `UNIQUE, NULLABLE` | Email profil |
| `role` | `VARCHAR(20)` | `DEFAULT 'user'` | Peran pengguna (`admin` / `user`) |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Status aktif profil |
| `avatar_url` | `VARCHAR(255)` | `NULLABLE` | Path foto profil |
| `created_at` | `TIMESTAMP` | `NULLABLE` | Waktu dibuat |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | Waktu diperbarui |

#### 2. `employees` (Data Induk Pegawai PT BSP)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID pegawai |
| `name` | `VARCHAR(150)` | `NOT NULL` | Nama lengkap pegawai |
| `badge` | `VARCHAR(50)` | `UNIQUE, NULLABLE` | Nomor Badge / NIP pegawai |
| `ext` | `VARCHAR(50)` | `NULLABLE` | Ekstensi telepon meja |
| `hp` | `VARCHAR(50)` | `NULLABLE` | Nomor ponsel / WhatsApp |
| `email` | `VARCHAR(150)` | `UNIQUE, NULLABLE` | Email resmi perusahaan |
| `jabatan` | `VARCHAR(100)` | `NULLABLE` | Posisi / jabatan |
| `department` | `VARCHAR(100)` | `NULLABLE` | Departemen / divisi |
| `area` | `VARCHAR(100)` | `NULLABLE` | Area kerja (Zamrud, Pekanbaru, Pedada, dll.) |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Status aktif pegawai |
| `auth_user_id` | `VARCHAR(36)` | `NULLABLE` | ID user login tertaut |
| `created_at` | `TIMESTAMP` | `NULLABLE` | Waktu dibuat |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | Waktu diperbarui |

#### 3. `app_users` (Akun Login Aplikasi)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID akun |
| `username` | `VARCHAR(100)` | `UNIQUE, NOT NULL` | Username unik login |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Password hash Bcrypt (Eloquent auth key) |
| `profile_id` | `VARCHAR(36)` | `FK -> profiles.id (SET NULL), NULLABLE` | Relasi profil pengguna |
| `employee_id` | `VARCHAR(36)` | `FK -> employees.id (SET NULL), NULLABLE` | Relasi pegawai terkait |
| `role` | `VARCHAR(20)` | `DEFAULT 'user'` | Hak akses (`admin` / `user`) |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Status aktif akun login |
| `last_login_at` | `TIMESTAMP` | `NULLABLE` | Catatan waktu login terakhir |
| `remember_token` | `VARCHAR(100)` | `NULLABLE` | Token sesi remember me |
| `created_at` | `TIMESTAMP` | `NULLABLE` | Waktu dibuat |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | Waktu diperbarui |

#### 4. `technicians` (Master Teknisi IT)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID teknisi |
| `employee_id` | `VARCHAR(36)` | `FK -> employees.id (CASCADE), UNIQUE` | Referensi pegawai yang ditugaskan teknisi |
| `specialty` | `VARCHAR(100)` | `NULLABLE` | Spesialisasi (Hardware, Network, SAP, dll.) |
| `max_active_tickets` | `INT UNSIGNED` | `DEFAULT 5` | Batas kapasitas tiket aktif bersamaan |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Ketersediaan/status aktif teknisi |
| `created_at` | `TIMESTAMP` | `NULLABLE` | Waktu dibuat |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | Waktu diperbarui |

#### 5. `secretaries` (Master Data Sekretaris)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID sekretaris |
| `name` | `VARCHAR(150)` | `NOT NULL` | Nama sekretaris |
| `badge` | `VARCHAR(50)` | `NULLABLE` | Nomor badge |
| `ext` | `VARCHAR(50)` | `NULLABLE` | Ekstensi telepon |
| `hp` | `VARCHAR(50)` | `NULLABLE` | Nomor handphone |
| `jabatan` | `VARCHAR(100)` | `NULLABLE` | Jabatan |
| `department` | `VARCHAR(100)` | `NULLABLE` | Departemen |
| `area` | `VARCHAR(100)` | `NULLABLE` | Area kerja |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Status aktif |
| `employee_id` | `VARCHAR(36)` | `FK -> employees.id (SET NULL), NULLABLE` | Relasi data pegawai (opsional) |
| `created_at` | `TIMESTAMP` | `NULLABLE` | Waktu dibuat |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | Waktu diperbarui |

---

### B. Kelompok Operasional Ticketing & Notifikasi

#### 6. `problem_categories` (Kategori Permasalahan)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID kategori |
| `name` | `VARCHAR(100)` | `UNIQUE, NOT NULL` | Nama kategori kendala |
| `description` | `TEXT` | `NULLABLE` | Deskripsi kategori |
| `created_at` | `TIMESTAMP` | `NULLABLE` | Waktu dibuat |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | Waktu diperbarui |

#### 7. `tickets` (Data Utama Tiket Helpdesk)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID tiket |
| `code` | `VARCHAR(100)` | `UNIQUE, NOT NULL` | Nomor/kode tiket (misal: `TKT-202611-0001`) |
| `title` | `VARCHAR(255)` | `NOT NULL` | Judul permasalahan |
| `reporter` | `VARCHAR(150)` | `NULLABLE` | Nama pelapor (teks snapshot) |
| `reporter_employee_id` | `VARCHAR(36)` | `FK -> employees.id (SET NULL), NULLABLE` | Referensi pegawai pelapor |
| `department` | `VARCHAR(100)` | `NULLABLE` | Departemen pelapor |
| `area` | `VARCHAR(100)` | `NULLABLE` | Area lokasi kendala |
| `category_id` | `VARCHAR(36)` | `FK -> problem_categories.id (SET NULL), NULLABLE` | Kategori kendala |
| `technician_id` | `VARCHAR(36)` | `FK -> technicians.id (SET NULL), NULLABLE` | Teknisi IT yang ditugaskan |
| `priority` | `VARCHAR(20)` | `DEFAULT 'Medium'` | `'Low'`, `'Medium'`, `'High'`, `'Critical'` |
| `status` | `VARCHAR(20)` | `DEFAULT 'Pending'` | `'Pending'`, `'Open'`, `'Assigned'`, `'Progress'`, `'Done'`, `'Close'` |
| `description` | `TEXT` | `NULLABLE` | Uraian lengkap kendala |
| `attachment_path` | `VARCHAR(255)` | `NULLABLE` | Path file bukti/lampiran di storage publik |
| `created_by` | `VARCHAR(36)` | `FK -> profiles.id (SET NULL), NULLABLE` | Profil pembuat tiket |
| `closed_at` | `TIMESTAMP` | `NULLABLE` | Waktu tiket berstatus `Close` |
| `created_at` | `TIMESTAMP` | `NULLABLE` | Waktu tiket dibuat |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | Waktu tiket diperbarui |

#### 8. `ticket_logs` (Riwayat Audit Perubahan Tiket)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID riwayat |
| `ticket_id` | `VARCHAR(36)` | `FK -> tickets.id (CASCADE)` | Tiket yang diubah |
| `action` | `VARCHAR(50)` | `NOT NULL` | Aksi (`CREATE`, `STATUS_CHANGE`, `TECHNICIAN_CHANGE`, dll.) |
| `old_status` | `VARCHAR(30)` | `NULLABLE` | Status sebelum diubah |
| `new_status` | `VARCHAR(30)` | `NOT NULL` | Status setelah diubah |
| `notes` | `TEXT` | `NULLABLE` | Catatan penanganan / alasan perubahan |
| `performed_by` | `VARCHAR(36)` | `FK -> profiles.id (SET NULL), NULLABLE` | Profil yang mengeksekusi aksi |
| `created_at` | `TIMESTAMP` | `NOT NULL` | Waktu pencatatan log |

#### 9. `notifications` (Pusat Notifikasi Aplikasi)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID notifikasi |
| `user_id` | `VARCHAR(36)` | `FK -> profiles.id (CASCADE)` | Profil penerima notifikasi |
| `ticket_id` | `VARCHAR(36)` | `FK -> tickets.id (CASCADE), NULLABLE` | Tiket terkait |
| `type` | `VARCHAR(50)` | `DEFAULT 'system'` | Jenis notifikasi (`assigned`, `reminder`, `done`, dll.) |
| `title` | `VARCHAR(150)` | `NOT NULL` | Judul notifikasi |
| `message` | `TEXT` | `NOT NULL` | Pesan notifikasi |
| `is_read` | `BOOLEAN` | `DEFAULT FALSE` | Status sudah dibaca |
| `created_at` | `TIMESTAMP` | `NOT NULL` | Waktu dibuat |
| `read_at` | `TIMESTAMP` | `NULLABLE` | Waktu dibaca |

---

### C. Kelompok Buku Telepon & Kontak Darurat

#### 10. `phone_logs` (Log Panggilan Masuk & Keluar)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID log panggilan |
| `log_date` | `DATE` | `NOT NULL` | Tanggal panggilan |
| `log_time` | `VARCHAR(10)` | `NOT NULL` | Waktu panggilan (format `HH:MM`) |
| `caller` | `VARCHAR(150)` | `NULLABLE` | Nama penelepon |
| `caller_number` | `VARCHAR(50)` | `NULLABLE` | Nomor telepon penelepon |
| `destination` | `VARCHAR(150)` | `NULLABLE` | Nama tujuan panggilan |
| `destination_number` | `VARCHAR(50)` | `NULLABLE` | Nomor telepon tujuan |
| `description` | `TEXT` | `NULLABLE` | Keterangan pembicaraan |
| `officer_id` | `VARCHAR(36)` | `FK -> employees.id (CASCADE)` | **Normalisasi:** Langsung merujuk ke ID pegawai pencatat |
| `created_at` | `TIMESTAMP` | `NULLABLE` | Waktu dibuat |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | Waktu diperbarui |

#### 11. `emergency_contacts` (Direktori Kontak Darurat Operasional)
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(36)` | `PRIMARY KEY` | UUID kontak darurat |
| `name` | `VARCHAR(150)` | `NOT NULL` | Nama kontak / unit darurat |
| `ext` | `VARCHAR(50)` | `NULLABLE` | Ekstensi telepon |
| `hp` | `VARCHAR(50)` | `NULLABLE` | Nomor HP darurat |
| `lokasi` | `VARCHAR(150)` | `NULLABLE` | Lokasi / area kerja |
| `description` | `TEXT` | `NULLABLE` | Deskripsi / catatan darurat |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Status aktif kontak |
| `created_at` | `TIMESTAMP` | `NULLABLE` | Waktu dibuat |
| `updated_at` | `TIMESTAMP` | `NULLABLE` | Waktu diperbarui |
