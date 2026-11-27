import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet } from "@/Services/api";

function unwrapList(response, label) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (response?.success === false) throw new Error(response?.message || `Gagal mengambil ${label}.`);
  return [];
}

function LaporanTiket() {
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [sendError, setSendError] = useState("");
  const [sendSuccess, setSendSuccess] = useState("");
  const [activeView, setActiveView] = useState("report");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("Semua Status");
  const [technician, setTechnician] = useState("Semua Teknisi");
  const [priority, setPriority] = useState("Semua Prioritas");
  const [department, setDepartment] = useState("Semua Department");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [copied, setCopied] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const MAX_GMAIL_URL_LENGTH = 12000;
  const GMAIL_COMPOSE_URL = "https://mail.google.com/mail/?view=cm&fs=1";
  const normalize = useCallback((value) => value === null || value === undefined ? "" : String(value).trim(), []);

  const formatDate = useCallback((value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }, []);

  const formatDateOnly = useCallback((value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" });
  }, []);

  const getDateOnly = useCallback((value) => {
    if (!value) return "";
    // String ISO dari backend paling aman dipotong langsung; tanggal
    // disimpan dibandingkan dalam format YYYY-MM-DD agar tidak bergeser zona waktu.
    const text = String(value);
    if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, []);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    setSendError("");
    setSendSuccess("");
    try {
      const [ticketResponse, technicianResponse] = await Promise.all([
        apiGet("tickets"),
        apiGet("technicians"),
      ]);
      setTickets(unwrapList(ticketResponse, "laporan tiket"));
      setTechnicians(unwrapList(technicianResponse, "teknisi"));
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Gagal mengambil data laporan tiket dari Laravel:", error);
      setTickets([]);
      setTechnicians([]);
      setErrorMessage(error instanceof Error ? error.message : "Gagal mengambil data laporan tiket dari Laravel. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const technicianName = useCallback((technicianId) => {
    if (!technicianId) return "Belum ditugaskan";
    const tech = technicians.find((item) => String(item.id) === String(technicianId));
    return tech?.employee_name || tech?.employees?.name || tech?.employee?.name || tech?.name || "Teknisi";
  }, [technicians]);

  const statusOptions = useMemo(() => [...new Set(tickets.map((item) => normalize(item.status)).filter(Boolean))].sort(), [tickets, normalize]);
  const technicianOptions = useMemo(() => [...new Set(tickets.map((item) => normalize(item.technician_id)).filter(Boolean))], [tickets, normalize]);
  const priorityOptions = useMemo(() => [...new Set(tickets.map((item) => normalize(item.priority)).filter(Boolean))].sort(), [tickets, normalize]);
  const departmentOptions = useMemo(() => [...new Set(tickets.map((item) => normalize(item.department)).filter(Boolean))].sort(), [tickets, normalize]);

  const invalidDateRange = useMemo(() => Boolean(startDate && endDate && startDate > endDate), [startDate, endDate]);

  const filteredTickets = useMemo(() => {
    if (invalidDateRange) return [];
    return tickets.filter((ticket) => {
      const ticketDate = getDateOnly(ticket.created_at);
      if (startDate && (!ticketDate || ticketDate < startDate)) return false;
      if (endDate && (!ticketDate || ticketDate > endDate)) return false;
      if (status !== "Semua Status" && normalize(ticket.status) !== status) return false;
      if (technician !== "Semua Teknisi" && normalize(ticket.technician_id) !== technician) return false;
      if (priority !== "Semua Prioritas" && normalize(ticket.priority) !== priority) return false;
      if (department !== "Semua Department" && normalize(ticket.department) !== department) return false;
      return true;
    });
  }, [tickets, startDate, endDate, status, technician, priority, department, invalidDateRange, getDateOnly, normalize]);

  const summary = useMemo(() => {
    const count = (name) => filteredTickets.filter((ticket) => normalize(ticket.status).toLowerCase() === name.toLowerCase()).length;
    return { total: filteredTickets.length, pending: count("Pending"), open: count("Open"), assigned: count("Assigned"), progress: count("Progress"), done: count("Done"), close: count("Close") };
  }, [filteredTickets, normalize]);

  const reportPeriod = useMemo(() => {
    if (startDate && endDate) return `${formatDateOnly(`${startDate}T00:00:00`)} s/d ${formatDateOnly(`${endDate}T00:00:00`)}`;
    if (startDate) return `Mulai ${formatDateOnly(`${startDate}T00:00:00`)}`;
    if (endDate) return `Sampai ${formatDateOnly(`${endDate}T00:00:00`)}`;
    return "Semua Periode";
  }, [startDate, endDate, formatDateOnly]);

  const emailSubject = useMemo(() => `Laporan Tiket Helpdesk IT BSP | ${reportPeriod}`, [reportPeriod]);

  const emailBody = useMemo(() => {
    const lines = [
      "Yth. Bapak/Ibu,", "", "Dengan hormat,", "",
      "Berikut kami sampaikan laporan tiket IT Helpdesk PT Bumi Siak Pusako berdasarkan periode dan filter laporan yang dipilih pada sistem.", "",
      "INFORMASI LAPORAN", "========================================",
      `Periode      : ${reportPeriod}`, `Status       : ${status}`, `Teknisi      : ${technician === "Semua Teknisi" ? technician : technicianName(technician)}`,
      `Prioritas    : ${priority}`, `Department   : ${department}`, "",
      "RINGKASAN TIKET", "========================================",
      `Total Tiket  : ${summary.total}`, `Pending      : ${summary.pending}`, `Open         : ${summary.open}`,
      `Assigned     : ${summary.assigned}`, `Progress     : ${summary.progress}`, `Done         : ${summary.done}`, `Close        : ${summary.close}`, "",
      "DAFTAR TIKET", "========================================",
    ];
    if (filteredTickets.length === 0) lines.push("Tidak ada tiket yang sesuai dengan filter yang dipilih.");
    else filteredTickets.forEach((ticket, index) => {
      lines.push(`${index + 1}. ${ticket.code || "-"}`);
      lines.push(`   Judul       : ${ticket.title || "-"}`);
      lines.push(`   Pelapor     : ${ticket.reporter || "-"}`);
      lines.push(`   Department  : ${ticket.department || "-"}`);
      lines.push(`   Area        : ${ticket.area || "-"}`);
      lines.push(`   Teknisi     : ${technicianName(ticket.technician_id)}`);
      lines.push(`   Prioritas   : ${ticket.priority || "-"}`);
      lines.push(`   Status      : ${ticket.status || "-"}`);
      lines.push(`   Dibuat      : ${formatDate(ticket.created_at)}`);
      if (ticket.closed_at) lines.push(`   Ditutup     : ${formatDate(ticket.closed_at)}`);
      if (ticket.description) lines.push(`   Keluhan     : ${ticket.description}`);
      lines.push("");
    });
    lines.push("========================================", "", "Laporan ini dibuat secara otomatis berdasarkan data yang tersedia pada sistem IT Helpdesk.", "", "Demikian laporan ini kami sampaikan.", "", "Terima kasih atas perhatian dan kerja samanya.", "", "Hormat kami,", "IT Helpdesk", "PT Bumi Siak Pusako");
    return lines.join("\n");
  }, [reportPeriod, status, technician, priority, department, summary, filteredTickets, formatDate, technicianName]);

  const reportEmail = useMemo(() => ({ subject: emailSubject, body: emailBody }), [emailSubject, emailBody]);

  const copyTextToClipboard = async (text) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const successful = document.execCommand("copy");
    document.body.removeChild(textarea);
    if (!successful) throw new Error("Clipboard tidak tersedia.");
  };

  const copyEmail = async () => {
    setSendError("");
    setSendSuccess("");
    try {
      await copyTextToClipboard(`To: ${normalize(recipientEmail) || "(belum diisi)"}\n\nSubject: ${reportEmail.subject}\n\n${reportEmail.body}`);
      setCopied(true);
      setSendSuccess("Subject dan isi email berhasil disalin ke clipboard.");
      window.setTimeout(() => setCopied(false), 2500);
      window.setTimeout(() => setSendSuccess(""), 4000);
    } catch (error) {
      console.error("Gagal menyalin email:", error);
      setSendError("Gagal menyalin email. Silakan coba lagi atau salin isi email secara manual.");
    }
  };

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalize(email));

  const sendEmail = () => {
    setSendError("");
    setSendSuccess("");
    const email = normalize(recipientEmail);
    if (!email) return setSendError("Silakan masukkan alamat email penerima terlebih dahulu.");
    if (!isValidEmail(email)) return setSendError("Alamat email penerima tidak valid. Contoh: nama@bsp.co.id");
    if (invalidDateRange) return setSendError("Tanggal mulai tidak boleh lebih besar dari tanggal akhir.");
    if (filteredTickets.length === 0 && !window.confirm("Tidak ada tiket yang sesuai dengan filter. Tetap buka Gmail dengan laporan kosong?")) return;

    const gmailUrl = `${GMAIL_COMPOSE_URL}&to=${encodeURIComponent(email)}&su=${encodeURIComponent(reportEmail.subject)}&body=${encodeURIComponent(reportEmail.body)}`;
    if (gmailUrl.length > MAX_GMAIL_URL_LENGTH) return setSendError("Isi laporan terlalu panjang untuk dibuka langsung di Gmail Web. Gunakan tombol Copy Email, lalu paste ke Gmail.");
    setSendingEmail(true);
    const gmailWindow = window.open(gmailUrl, "_blank");
    if (!gmailWindow) {
      setSendError("Gmail Web tidak dapat dibuka karena popup diblokir browser. Izinkan pop-up lalu coba lagi.");
    } else {
      // Cegah halaman Gmail mengakses window aplikasi asal.
      try { gmailWindow.opener = null; } catch { /* diabaikan jika browser membatasi akses */ }
      setSendSuccess(`Gmail Web dibuka untuk ${email}. Periksa isi email lalu tekan Kirim di Gmail.`);
    }
    window.setTimeout(() => setSendingEmail(false), 800);
  };

  const resetFilter = () => {
    setStartDate(""); setEndDate(""); setStatus("Semua Status"); setTechnician("Semua Teknisi"); setPriority("Semua Prioritas"); setDepartment("Semua Department"); setSendError(""); setSendSuccess("");
  };
  const openReportView = () => { setSendError(""); setSendSuccess(""); setActiveView("report"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const openEmailView = () => { setSendError(""); setSendSuccess(""); setActiveView("email"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const getStatusClass = (value) => `ticket-status status-${normalize(value).toLowerCase().replace(/\s+/g, "-")}`;
  const getPriorityStyle = (value) => {
    const v = normalize(value).toLowerCase();
    if (v === "critical") return { fontWeight: 700, color: "#b42318" };
    if (v === "high") return { fontWeight: 700, color: "#d97706" };
    if (v === "medium") return { fontWeight: 600, color: "#2563eb" };
    if (v === "low") return { fontWeight: 600, color: "#667085" };
    return {};
  };
  const activeFilterCount = [startDate, endDate, status !== "Semua Status", technician !== "Semua Teknisi", priority !== "Semua Prioritas", department !== "Semua Department"].filter(Boolean).length;

  return (
    <div className="page">
      <div className="page-heading">
        <div><div className="eyebrow">TICKETING</div><h1>Laporan Tiket</h1><p>Rekap, filter, dan siapkan laporan tiket IT Helpdesk berdasarkan data Laravel.</p>{lastUpdated && !loading && <small style={{ display: "block", marginTop: 6, color: "#667085" }}>Data terakhir diperbarui: {formatDate(lastUpdated)}</small>}</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" className="secondary-button" onClick={fetchTickets} disabled={loading}>{loading ? "⏳ Memuat..." : "↻ Refresh Data"}</button>
          {activeView === "report" ? <button type="button" className="primary-button" onClick={openEmailView}>📧 Kirim Laporan Email</button> : <button type="button" className="secondary-button" onClick={openReportView}>← Kembali ke Laporan</button>}
        </div>
      </div>

      <div className="content-card" style={{ marginBottom: 18, padding: 10 }}><div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
        <button type="button" onClick={openReportView} style={{ border: 0, borderRadius: 10, padding: "13px 16px", cursor: "pointer", fontWeight: 700, fontSize: 14, background: activeView === "report" ? "#0b5cab" : "#f3f6fa", color: activeView === "report" ? "#fff" : "#475467" }}>📊 Laporan Tiket</button>
        <button type="button" onClick={openEmailView} style={{ border: 0, borderRadius: 10, padding: "13px 16px", cursor: "pointer", fontWeight: 700, fontSize: 14, background: activeView === "email" ? "#0b5cab" : "#f3f6fa", color: activeView === "email" ? "#fff" : "#475467" }}>📧 Kirim Laporan Email</button>
      </div></div>

      {errorMessage && <section className="content-card" style={{ marginBottom: 16 }}><div style={{ color: "#b42318", background: "#fef3f2", border: "1px solid #fecdca", borderRadius: 10, padding: 14 }}><strong>Gagal mengambil data laporan</strong><p style={{ marginBottom: 0, marginTop: 6 }}>{errorMessage}</p></div></section>}
      {sendSuccess && <div className="login-success" style={{ marginBottom: 16 }}>✅ {sendSuccess}</div>}
      {sendError && <div className="login-error" style={{ marginBottom: 16 }}>⚠️ {sendError}</div>}

      {activeView === "report" && <>
        <section className="content-card">
          <div className="card-heading"><div><h2>🔎 Filter Laporan</h2><p>Tentukan periode dan kriteria tiket yang ingin dimasukkan ke laporan.</p></div>{activeFilterCount > 0 && <span style={{ padding: "7px 11px", borderRadius: 999, background: "#eaf4ff", color: "#0b5cab", fontSize: 12, fontWeight: 700 }}>{activeFilterCount} Filter Aktif</span>}</div>
          <div className="filter-grid ticket-filter">
            <div className="form-group"><label>Dari Tanggal</label><input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setSendError(""); setSendSuccess(""); }} /></div>
            <div className="form-group"><label>Sampai Tanggal</label><input type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setSendError(""); setSendSuccess(""); }} /></div>
            <div className="form-group"><label>Status</label><select value={status} onChange={(e) => { setStatus(e.target.value); setSendError(""); setSendSuccess(""); }}><option>Semua Status</option>{statusOptions.map((value) => <option key={value}>{value}</option>)}</select></div>
            <div className="form-group"><label>Teknisi</label><select value={technician} onChange={(e) => { setTechnician(e.target.value); setSendError(""); setSendSuccess(""); }}><option value="Semua Teknisi">Semua Teknisi</option>{technicianOptions.map((id) => <option key={id} value={id}>{technicianName(id)}</option>)}</select></div>
            <div className="form-group"><label>Prioritas</label><select value={priority} onChange={(e) => { setPriority(e.target.value); setSendError(""); setSendSuccess(""); }}><option>Semua Prioritas</option>{priorityOptions.map((value) => <option key={value}>{value}</option>)}</select></div>
            <div className="form-group"><label>Department</label><select value={department} onChange={(e) => { setDepartment(e.target.value); setSendError(""); setSendSuccess(""); }}><option>Semua Department</option>{departmentOptions.map((value) => <option key={value}>{value}</option>)}</select></div>
            <button type="button" className="secondary-button filter-button" onClick={resetFilter}>↻ Reset Filter</button>
          </div>
          {invalidDateRange && <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 8, background: "#fffaeb", border: "1px solid #fedf89", color: "#92400e" }}>⚠️ Tanggal mulai tidak boleh lebih besar dari tanggal akhir.</div>}
        </section>

        <section className="content-card"><div className="card-heading"><div><h2>📊 Ringkasan Laporan</h2><p>{loading ? "Mengambil data..." : `${filteredTickets.length} tiket sesuai filter`}</p></div></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 12 }}>{[["Total", summary.total], ["Pending", summary.pending], ["Open", summary.open], ["Assigned", summary.assigned], ["Progress", summary.progress], ["Done", summary.done], ["Close", summary.close]].map(([label, value]) => <div key={label} style={{ border: "1px solid #e5eaf1", borderRadius: 12, padding: 16, background: "#fff" }}><strong style={{ fontSize: 13, color: "#475467" }}>{label}</strong><div style={{ marginTop: 8, fontSize: 26, fontWeight: 800, color: "#172033" }}>{loading ? "..." : value}</div></div>)}</div>
        </section>

        <section className="content-card"><div className="card-heading"><div><h2>📋 Data Laporan Tiket</h2><p>{loading ? "Memuat data tiket..." : `${filteredTickets.length} tiket ditampilkan`}</p></div>{!loading && <div style={{ fontSize: 13, color: "#667085" }}>Periode: <strong>{reportPeriod}</strong></div>}</div>
          <div className="table-wrapper"><table><thead><tr><th>No</th><th>Kode</th><th>Judul</th><th>Pelapor</th><th>Department</th><th>Area</th><th>Teknisi</th><th>Prioritas</th><th>Status</th><th>Tanggal</th></tr></thead><tbody>
            {loading ? <tr><td colSpan="10" style={{ textAlign: "center", padding: 30 }}>⏳ Memuat data tiket...</td></tr> : filteredTickets.length === 0 ? <tr><td colSpan="10" style={{ textAlign: "center", padding: 40 }}><div style={{ fontSize: 30, marginBottom: 8 }}>📭</div><strong>Tidak ada tiket</strong><div style={{ marginTop: 5, color: "#667085" }}>Tidak ada tiket yang sesuai dengan filter yang dipilih.</div></td></tr> : filteredTickets.map((ticket, index) => <tr key={ticket.id}><td>{index + 1}</td><td><strong className="code-text">{ticket.code || "-"}</strong></td><td style={{ minWidth: 220 }}>{ticket.title || "-"}</td><td>{ticket.reporter || "-"}</td><td>{ticket.department || "-"}</td><td>{ticket.area || "-"}</td><td>{technicianName(ticket.technician_id)}</td><td><span style={getPriorityStyle(ticket.priority)}>{ticket.priority || "-"}</span></td><td><span className={getStatusClass(ticket.status)}>{ticket.status || "-"}</span></td><td style={{ whiteSpace: "nowrap" }}>{formatDate(ticket.created_at)}</td></tr>)}
          </tbody></table></div>
        </section>
      </>}

      {activeView === "email" && <>
        <section className="content-card" style={{ marginBottom: 18, background: "linear-gradient(135deg, #f7fbff 0%, #eef6ff 100%)", border: "1px solid #d9eaff" }}><div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}><div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}><div style={{ width: 52, height: 52, borderRadius: 14, background: "#fff", border: "1px solid #d7e8fb", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>📧</div><div><div className="eyebrow" style={{ marginBottom: 5 }}>LAPORAN TIKET</div><h2 style={{ margin: "0 0 6px" }}>Kirim Laporan Email</h2><p style={{ margin: 0, color: "#667085", lineHeight: 1.6, fontSize: 14 }}>Siapkan laporan berdasarkan filter aktif, lalu buka Gmail untuk mengirimkannya.</p></div></div><button type="button" className="secondary-button" onClick={openReportView}>← Kembali ke Laporan Tiket</button></div></section>
        <section className="content-card"><div className="card-heading"><div><h2>🎯 Filter Laporan Aktif</h2><p>Laporan email menggunakan data tiket sesuai filter berikut.</p></div><span style={{ padding: "7px 11px", borderRadius: 999, background: "#eaf8ef", color: "#16803c", fontSize: 12, fontWeight: 700 }}>{filteredTickets.length} Tiket</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>{[["Periode", reportPeriod], ["Status", status], ["Teknisi", technician === "Semua Teknisi" ? technician : technicianName(technician)], ["Prioritas", priority], ["Department", department]].map(([label, value]) => <div key={label} style={{ padding: "13px 14px", border: "1px solid #e5eaf1", borderRadius: 10, background: "#fafcff" }}><small style={{ color: "#667085" }}>{label}</small><strong style={{ display: "block", marginTop: 4, color: "#172033", overflowWrap: "anywhere" }}>{value}</strong></div>)}</div>
        </section>

        <section className="email-layout" style={{ marginTop: 18 }}>
          <div className="content-card email-card"><div className="email-header"><div className="email-icon">📧</div><div><h2>Kirim Laporan Email</h2><p>Masukkan email penerima. Subject dan isi laporan dibuat otomatis berdasarkan filter aktif.</p></div></div>
            <div className="email-field" style={{ marginBottom: 18 }}><label>Email Penerima</label><input type="email" value={recipientEmail} onChange={(e) => { setRecipientEmail(e.target.value); setSendError(""); setSendSuccess(""); }} placeholder="contoh: manager@bsp.co.id" disabled={sendingEmail} autoComplete="email" spellCheck="false" /><small style={{ display: "block", marginTop: 7, color: "#667085", lineHeight: 1.5 }}>Alamat email penerima tidak disimpan ke database.</small></div>
            <div className="email-field"><label>Subject</label><div className="email-input" style={{ minHeight: 44, display: "flex", alignItems: "center" }}>{reportEmail.subject}</div></div>
            <div className="email-field"><label>Isi Email</label><textarea value={reportEmail.body} readOnly rows="24" spellCheck="false" /><small style={{ display: "block", marginTop: 7, color: "#667085" }}>Isi laporan dibuat otomatis berdasarkan data tiket Laravel dan filter aktif.</small></div>
            <div className="email-actions"><button type="button" className="secondary-button" onClick={copyEmail} disabled={sendingEmail}>{copied ? "✓ Berhasil Disalin" : "📋 Copy Email"}</button><button type="button" className="primary-button" onClick={sendEmail} disabled={sendingEmail || loading || invalidDateRange}>{sendingEmail ? "⏳ Membuka Gmail..." : "📤 Kirim Email"}</button></div>
            <div style={{ marginTop: 14, padding: "12px 14px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 13, color: "#475467", lineHeight: 1.5 }}><strong>Catatan:</strong> tombol Kirim Email membuka Gmail Web di tab baru. Periksa isi email, lalu tekan Kirim di Gmail.</div>
          </div>
          <div className="content-card"><h3>💡 Informasi Laporan</h3><div className="info-list"><div><span>📊</span><p>Laporan menggunakan data tiket yang diambil dari API Laravel.</p></div><div><span>🔎</span><p>Filter laporan digunakan otomatis untuk isi email.</p></div><div><span>👤</span><p>Email penerima dimasukkan admin dan tidak disimpan ke database.</p></div><div><span>📧</span><p>Subject dan isi laporan dibuat otomatis.</p></div><div><span>🔐</span><p>Aplikasi tidak menyimpan password atau kredensial email di browser.</p></div><div><span>⚠️</span><p>Jika laporan terlalu panjang untuk Gmail Web, gunakan tombol Copy Email.</p></div></div></div>
        </section>
      </>}
    </div>
  );
}

export default LaporanTiket;
