# Portal Helpdesk IT — PT Bumi Siak Pusako

Frontend prototype / UI foundation untuk sistem IT Helpdesk BSP. Dibuat dengan React + Vite, tanpa backend sehingga dapat langsung dipakai untuk demo internal dan kemudian dihubungkan ke API/database perusahaan.

## 1. Lokasi project

Jika menggunakan Windows sesuai struktur yang Anda sebutkan:

`C:\\tiket-bsp\\tiket-app`

## 2. Pasang project

Buka PowerShell / CMD:

```bash
cd C:\\tiket-bsp\\tiket-app
npm install
npm run dev
```

Lalu buka URL Vite yang tampil, biasanya `http://localhost:5173`.

## 3. Logo

Salin logo asli perusahaan ke:

- `src/assets/logo bsp.png`
- `src/assets/logo migas.png`

Nama file harus persis sama. Jika file belum ada, aplikasi tetap tampil menggunakan fallback text `BSP` dan `MIGAS`.

## 4. Login demo

- Username: `admin`
- Password: `admin123`

Alternatif demo:

- Username: `ahmad.fauzi`
- Password: `bsp2026`

**Catatan penting:** login ini hanya untuk prototype frontend. Untuk produksi, autentikasi harus dipindahkan ke backend, password di-hash, session/token dikelola server, dan login log/IP diambil dari server.

## 5. Fitur yang sudah dibuat

- Login modern dengan demo authentication.
- Sidebar Dashboard, Phonebook, Ticketing dengan submenu.
- Dashboard KPI pegawai, sekretaris, emergency, tiket hari ini.
- Beban teknisi aktif dan indikator kapasitas maksimal 5 tiket.
- Grafik beban tiket teknisi.
- Login log dengan status warna.
- Phone In / Out dan log aktivitas telepon.
- Filter log telepon + export Excel-style CSV/XLS + print PDF.
- CRUD UI pegawai, sekretaris, emergency, petugas.
- Ticketing: KPI status, buat/edit/detail/hapus tiket.
- Umur tiket otomatis berdasarkan `createdAt`.
- Auto alert tiket aktif umur >= 3 hari.
- Ticket log dengan filter.
- Template email laporan tiket + copy + simulasi kirim.
- Inbox dengan read/unread dan auto alert overdue.
- Logout.
- Data demo disimpan ke `localStorage` supaya perubahan UI tidak langsung hilang ketika refresh.

## 6. Data perusahaan nanti

Data demo berada di `src/data.js`. Setelah perusahaan memberi data, Anda dapat mengganti:

- `initialUsers`
- `initialEmployees`
- `initialSecretaries`
- `initialEmergency`
- `initialTickets`
- `initialCalls`
- `initialLoginLogs`
- `initialInbox`

Untuk produksi, sebaiknya data tidak lagi ditaruh di frontend, tetapi disimpan di database melalui API.

## 7. Rekomendasi tahap produksi

1. Backend API: Laravel / Node.js.
2. Database: PostgreSQL atau MySQL.
3. Authentication: session/JWT + bcrypt/Argon2.
4. Role: Admin, Helpdesk, Teknisi, Viewer.
5. Ticket assignment: validasi kapasitas teknisi maksimal 5 tiket aktif.
6. Transfer tiket: Helpdesk/Teknisi dapat melakukan re-assign dengan audit trail.
7. SLA worker: cron/queue yang mengecek tiket >= 3 hari.
8. Email: SMTP/Microsoft 365 perusahaan.
9. Export: server-side XLSX/PDF.
10. Audit log: login, assignment, transfer, edit status, close, delete.

## 8. Catatan

Ini adalah frontend yang siap didemokan dan dijadikan fondasi. Untuk benar-benar digunakan oleh PT Bumi Siak Pusako, sambungkan semua operasi CRUD ke backend dan database perusahaan.
