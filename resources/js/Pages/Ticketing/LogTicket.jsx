import { useCallback, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { apiGet } from "@/Services/api";

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const MONTH_INDEX = Object.fromEntries(MONTHS.map((name, index) => [name, index]));

function unwrapList(response, label) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (response?.success === false) {
    throw new Error(response?.message || `Gagal mengambil ${label}.`);
  }
  return [];
}

function getActionLabel(action) {
  switch (String(action || "").toUpperCase()) {
    case "CREATE": return "Tiket Dibuat";
    case "STATUS_CHANGE": return "Perubahan Status";
    case "TECHNICIAN_CHANGE": return "Perubahan Teknisi";
    case "UPDATE": return "Data Diperbarui";
    case "DELETE": return "Tiket Dihapus";
    default: return action || "-";
  }
}

function getActionClass(action) {
  return String(action || "default").toLowerCase().replace(/[^a-z0-9_-]/g, "-");
}

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

function dateFromValue(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getTicketFromLog(log, ticket) {
  // Bentuk ini sengaja menyamakan respons Laravel dengan struktur
  // relasi Supabase lama yang dahulu dipakai komponen.
  return {
    ...log,
    tickets: {
      id: ticket.id,
      code: ticket.code,
      title: ticket.title,
      reporter: ticket.reporter,
      reporter_employee_id: ticket.reporter_employee_id,
      department: ticket.department,
      area: ticket.area,
      technician_id: ticket.technician_id,
      priority: ticket.priority,
      status: ticket.status,
      description: ticket.description,
      created_at: ticket.created_at,
      updated_at: ticket.updated_at,
      closed_at: ticket.closed_at,
    },
  };
}

export default function LogTicket() {
  const [logs, setLogs] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [month, setMonth] = useState("Semua Bulan");
  const [technician, setTechnician] = useState("Semua Teknisi");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      // GET /api/tickets sudah memuat relasi logs pada TicketController.
      const [ticketsResponse, techniciansResponse] = await Promise.all([
        apiGet("tickets"),
        apiGet("technicians"),
      ]);
      const tickets = unwrapList(ticketsResponse, "data tiket");
      const technicianList = unwrapList(techniciansResponse, "data teknisi");

      const flattenedLogs = tickets.flatMap((ticket) => {
        const ticketLogs = Array.isArray(ticket.logs) ? ticket.logs : [];
        return ticketLogs.map((log) => getTicketFromLog(log, ticket));
      });

      flattenedLogs.sort((a, b) => {
        const aTime = new Date(a.created_at || 0).getTime();
        const bTime = new Date(b.created_at || 0).getTime();
        return bTime - aTime;
      });

      setLogs(flattenedLogs);
      setTechnicians(technicianList);
    } catch (loadError) {
      console.error("Gagal memuat Log Ticket dari Laravel:", loadError);
      setError(loadError instanceof Error ? loadError.message : "Gagal mengambil riwayat aktivitas tiket dari Laravel.");
      setLogs([]);
      setTechnicians([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const getTechnicianName = useCallback((technicianId) => {
    if (!technicianId) return "-";
    const tech = technicians.find((item) => String(item.id) === String(technicianId));
    return tech?.employee_name || tech?.employees?.name || tech?.employee?.name || tech?.name || "-";
  }, [technicians]);

  const getPerformer = (performedBy) => performedBy ? String(performedBy) : "-";

  const filteredLogs = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return logs.filter((log) => {
      const date = dateFromValue(log.created_at);
      if (startDate && (!date || date < new Date(`${startDate}T00:00:00`))) return false;
      if (endDate && (!date || date > new Date(`${endDate}T23:59:59.999`))) return false;
      if (month !== "Semua Bulan" && (!date || date.getMonth() !== MONTH_INDEX[month])) return false;
      if (technician !== "Semua Teknisi" && String(log.tickets?.technician_id || "") !== String(technician)) return false;

      if (keyword) {
        const text = [
          log.tickets?.code,
          log.tickets?.title,
          log.tickets?.reporter,
          log.tickets?.department,
          log.tickets?.area,
          log.tickets?.priority,
          log.tickets?.status,
          log.action,
          getActionLabel(log.action),
          log.old_status,
          log.new_status,
          log.notes,
          log.performed_by,
          getTechnicianName(log.tickets?.technician_id),
        ].filter((value) => value !== null && value !== undefined).join(" ").toLowerCase();
        if (!text.includes(keyword)) return false;
      }
      return true;
    });
  }, [logs, startDate, endDate, month, technician, search, getTechnicianName]);

  const summary = useMemo(() => ({
    total: filteredLogs.length,
    created: filteredLogs.filter((log) => String(log.action).toUpperCase() === "CREATE").length,
    status: filteredLogs.filter((log) => String(log.action).toUpperCase() === "STATUS_CHANGE").length,
    tech: filteredLogs.filter((log) => String(log.action).toUpperCase() === "TECHNICIAN_CHANGE").length,
    update: filteredLogs.filter((log) => String(log.action).toUpperCase() === "UPDATE").length,
  }), [filteredLogs]);

  const resetFilter = () => {
    setStartDate("");
    setEndDate("");
    setMonth("Semua Bulan");
    setTechnician("Semua Teknisi");
    setSearch("");
  };

  const exportExcel = () => {
    const rows = filteredLogs.map((log, index) => ({
      No: index + 1,
      "Kode Tiket": log.tickets?.code || "-",
      "Judul Tiket": log.tickets?.title || "-",
      Aktivitas: getActionLabel(log.action),
      Action: log.action || "-",
      "Status Lama": log.old_status || "-",
      "Status Baru": log.new_status || "-",
      Teknisi: getTechnicianName(log.tickets?.technician_id),
      Pelapor: log.tickets?.reporter || "-",
      Department: log.tickets?.department || "-",
      Area: log.tickets?.area || "-",
      Prioritas: log.tickets?.priority || "-",
      Catatan: log.notes || "-",
      "Dilakukan Oleh": getPerformer(log.performed_by),
      "Tanggal Aktivitas": formatDateTime(log.created_at),
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Log Ticket");
    XLSX.writeFile(workbook, "Log-Ticket.xlsx");
  };

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    doc.setFontSize(16);
    doc.text("Log Ticket - IT Helpdesk", 14, 15);
    doc.setFontSize(9);
    doc.text(`Total aktivitas: ${filteredLogs.length}`, 14, 22);
    autoTable(doc, {
      startY: 28,
      head: [["No", "Kode", "Judul", "Aktivitas", "Status Lama", "Status Baru", "Teknisi", "Tanggal"]],
      body: filteredLogs.map((log, index) => [
        index + 1,
        log.tickets?.code || "-",
        log.tickets?.title || "-",
        getActionLabel(log.action),
        log.old_status || "-",
        log.new_status || "-",
        getTechnicianName(log.tickets?.technician_id),
        formatDateTime(log.created_at),
      ]),
      styles: { fontSize: 7, cellPadding: 2, overflow: "linebreak" },
      headStyles: { fontStyle: "bold" },
      columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 27 }, 2: { cellWidth: 50 }, 3: { cellWidth: 34 }, 4: { cellWidth: 23 }, 5: { cellWidth: 23 }, 6: { cellWidth: 32 }, 7: { cellWidth: 38 } },
    });
    doc.save("Log-Ticket.pdf");
  };

  const css = `
    .bsp-log-page{--navy:#0f2747;--blue:#1d5fa7;--muted:#667085;--border:#e2e8f0;color:#172b4d;width:100%;box-sizing:border-box}
    .bsp-log-page *{box-sizing:border-box}.bsp-log-page button,.bsp-log-page input,.bsp-log-page select{font:inherit}
    .bsp-log-header{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-bottom:22px;flex-wrap:wrap}
    .bsp-log-eyebrow{display:inline-flex;align-items:center;gap:7px;margin-bottom:9px;color:var(--blue);font-size:11px;font-weight:800;letter-spacing:.13em}
    .bsp-log-eyebrow:before{content:"";width:24px;height:2px;background:var(--blue)}.bsp-log-title{margin:0;color:var(--navy);font-size:clamp(27px,3vw,34px);font-weight:800}
    .bsp-log-subtitle{margin:8px 0 0;max-width:720px;color:var(--muted);font-size:14px;line-height:1.65}
    .bsp-log-actions{display:flex;gap:8px;flex-wrap:wrap}.bsp-log-btn{min-height:38px;padding:0 14px;border:1px solid #d2dae5;border-radius:8px;background:#fff;color:#344054;cursor:pointer;font-size:12px;font-weight:750}.bsp-log-btn:disabled{opacity:.5;cursor:not-allowed}
    .bsp-log-btn.excel{border-color:#b8d8c8;background:#f3faf6;color:#18794e}.bsp-log-btn.pdf{border-color:#e9c5c2;background:#fff7f6;color:#b42318}
    .bsp-log-info,.bsp-log-error{display:flex;gap:12px;margin-bottom:18px;padding:14px 16px;border:1px solid #dce5ee;border-radius:10px;background:#f9fbfd}.bsp-log-info-mark,.bsp-log-error-mark{width:22px;height:22px;flex:0 0 22px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#e7eff8;color:var(--blue);font-weight:800}.bsp-log-info strong,.bsp-log-error strong{display:block;margin-bottom:3px;font-size:12px}.bsp-log-info p,.bsp-log-error span{margin:0;color:var(--muted);font-size:11px;line-height:1.55}.bsp-log-error{border-color:#efc4c0;background:#fff1f0;color:#8f2119}.bsp-log-error-mark{background:#f7d9d5;color:#b42318}
    .bsp-log-summary{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:11px;margin-bottom:18px}.bsp-log-summary-card,.bsp-log-panel{border:1px solid var(--border);border-radius:11px;background:#fff;box-shadow:0 8px 28px rgba(16,36,64,.055);overflow:hidden}.bsp-log-summary-card{padding:16px 17px;border-left:3px solid #aeb9c7}.bsp-log-summary-card.blue{border-left-color:#1d5fa7}.bsp-log-summary-card.green{border-left-color:#18794e}.bsp-log-summary-card.orange{border-left-color:#d48a1b}.bsp-log-summary-card.purple{border-left-color:#6941c6}.bsp-log-summary-card.gray{border-left-color:#667085}.bsp-log-summary-label{color:var(--muted);font-size:10px;font-weight:700}.bsp-log-summary-value{margin-top:6px;color:var(--navy);font-size:25px;font-weight:800}
    .bsp-log-panel{margin-bottom:16px}.bsp-log-panel-header{padding:17px 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap}.bsp-log-panel-title{margin:0;color:var(--navy);font-size:14px;font-weight:800}.bsp-log-panel-description{margin:4px 0 0;color:var(--muted);font-size:11px;line-height:1.5}.bsp-log-filter-body{padding:17px 20px 20px}.bsp-log-filter-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}.bsp-log-search{grid-column:1/-1}.bsp-log-field label{display:block;margin-bottom:6px;color:#344054;font-size:10px;font-weight:750}.bsp-log-field input,.bsp-log-field select{width:100%;height:38px;padding:0 11px;border:1px solid #d2dae5;border-radius:7px;outline:none;background:#fff;color:#344054;font-size:12px}.bsp-log-field input:focus,.bsp-log-field select:focus{border-color:#75a7d8;box-shadow:0 0 0 3px rgba(29,95,167,.08)}
    .bsp-log-result{padding:6px 10px;border-radius:6px;background:#f1f5f9;color:#526176;font-size:10px;font-weight:750}.bsp-log-table-wrapper{width:100%;overflow:auto}.bsp-log-table{width:100%;min-width:1150px;border-collapse:separate;border-spacing:0}.bsp-log-table th{padding:11px 12px;border-bottom:1px solid #dce3eb;background:#f8fafc;color:#667085;font-size:10px;font-weight:800;text-align:left;white-space:nowrap}.bsp-log-table td{padding:12px;border-bottom:1px solid #edf0f3;background:#fff;color:#475467;font-size:11px;line-height:1.45;vertical-align:middle}.bsp-log-table tr:last-child td{border-bottom:0}.bsp-log-code{color:var(--blue);font-weight:800;white-space:nowrap}.bsp-log-ticket-title{min-width:150px;max-width:230px;color:#344054;font-weight:700}.bsp-log-action,.bsp-log-status{display:inline-flex;align-items:center;min-height:23px;padding:0 8px;border-radius:5px;font-size:9px;font-weight:800;white-space:nowrap}.bsp-log-action-create{background:#edf8f2;color:#18794e}.bsp-log-action-status_change{background:#edf5fd;color:#1d5fa7}.bsp-log-action-technician_change{background:#f5f1ff;color:#6941c6}.bsp-log-action-update{background:#f2f4f7;color:#475467}.bsp-log-action-delete{background:#fff1f0;color:#b42318}.bsp-log-action-default{background:#f2f4f7;color:#667085}
    .bsp-log-status-pending,.bsp-log-status-open{background:#fff7e9;color:#b86a08}.bsp-log-status-assigned,.bsp-log-status-progress{background:#edf5fd;color:#1d5fa7}.bsp-log-status-done{background:#f5f1ff;color:#6941c6}.bsp-log-status-close{background:#edf8f2;color:#18794e}.bsp-log-note{min-width:140px;max-width:260px;white-space:normal;overflow-wrap:anywhere}.bsp-log-performer{max-width:160px;font-family:ui-monospace,monospace;font-size:9px;overflow-wrap:anywhere}.bsp-log-date{min-width:120px;font-size:10px;white-space:nowrap}.bsp-log-empty,.bsp-log-loading{min-height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:38px 20px;text-align:center}.bsp-log-empty h3{margin:0;color:var(--navy);font-size:14px}.bsp-log-empty p{max-width:430px;margin:7px 0 15px;color:var(--muted);font-size:11px;line-height:1.6}.bsp-log-footer{padding:12px 16px;border-top:1px solid var(--border);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:#98a2b3;font-size:10px}
    @media(max-width:1180px){.bsp-log-summary{grid-template-columns:repeat(3,minmax(0,1fr))}.bsp-log-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:820px){.bsp-log-summary{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.bsp-log-summary,.bsp-log-filter-grid{grid-template-columns:1fr}.bsp-log-search{grid-column:auto}.bsp-log-panel-header{align-items:flex-start;flex-direction:column}}
  `;

  return (
    <div className="page bsp-log-page">
      <style>{css}</style>
      <header className="bsp-log-header">
        <div>
          <div className="bsp-log-eyebrow">TICKETING</div>
          <h1 className="bsp-log-title">Log Ticket</h1>
          <p className="bsp-log-subtitle">Riwayat dan jejak audit seluruh aktivitas tiket helpdesk untuk kebutuhan pemantauan dan penelusuran.</p>
        </div>
        <div className="bsp-log-actions">
          <button type="button" className="bsp-log-btn" onClick={() => loadData(true)} disabled={loading || refreshing}>{refreshing ? "Memuat..." : "↻ Refresh"}</button>
          <button type="button" className="bsp-log-btn excel" onClick={exportExcel} disabled={loading || filteredLogs.length === 0}>Export Excel</button>
          <button type="button" className="bsp-log-btn pdf" onClick={exportPDF} disabled={loading || filteredLogs.length === 0}>Export PDF</button>
        </div>
      </header>

      <div className="bsp-log-info"><div className="bsp-log-info-mark">i</div><div><strong>Audit Trail Tiket</strong><p>Aktivitas ditampilkan berdasarkan riwayat tiket yang tersimpan di Laravel. Riwayat lama yang belum ada di tabel ticket_logs tidak bisa ditampilkan di sini.</p></div></div>
      {error && <div className="bsp-log-error"><div className="bsp-log-error-mark">!</div><div><strong>Data tidak dapat dimuat</strong><span>{error}</span></div></div>}

      <section className="bsp-log-summary">
        <div className="bsp-log-summary-card blue"><div className="bsp-log-summary-label">Total Aktivitas</div><div className="bsp-log-summary-value">{loading ? "—" : summary.total}</div></div>
        <div className="bsp-log-summary-card green"><div className="bsp-log-summary-label">Tiket Dibuat</div><div className="bsp-log-summary-value">{loading ? "—" : summary.created}</div></div>
        <div className="bsp-log-summary-card orange"><div className="bsp-log-summary-label">Perubahan Status</div><div className="bsp-log-summary-value">{loading ? "—" : summary.status}</div></div>
        <div className="bsp-log-summary-card purple"><div className="bsp-log-summary-label">Perubahan Teknisi</div><div className="bsp-log-summary-value">{loading ? "—" : summary.tech}</div></div>
        <div className="bsp-log-summary-card gray"><div className="bsp-log-summary-label">Pembaruan Data</div><div className="bsp-log-summary-value">{loading ? "—" : summary.update}</div></div>
      </section>

      <section className="bsp-log-panel">
        <div className="bsp-log-panel-header"><div><h2 className="bsp-log-panel-title">Filter Riwayat</h2><p className="bsp-log-panel-description">Persempit data berdasarkan tanggal, teknisi, atau kata kunci aktivitas.</p></div><button className="bsp-log-btn" type="button" onClick={resetFilter}>Reset Filter</button></div>
        <div className="bsp-log-filter-body"><div className="bsp-log-filter-grid">
          <div className="bsp-log-field bsp-log-search"><label htmlFor="log-search">Cari Aktivitas</label><input id="log-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Kode tiket, judul, teknisi, aktivitas, catatan..." /></div>
          <div className="bsp-log-field"><label htmlFor="log-start">Dari Tanggal</label><input id="log-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
          <div className="bsp-log-field"><label htmlFor="log-end">Sampai Tanggal</label><input id="log-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>
          <div className="bsp-log-field"><label htmlFor="log-month">Bulan</label><select id="log-month" value={month} onChange={(e) => setMonth(e.target.value)}><option>Semua Bulan</option>{MONTHS.map((name) => <option key={name}>{name}</option>)}</select></div>
          <div className="bsp-log-field"><label htmlFor="log-technician">Teknisi</label><select id="log-technician" value={technician} onChange={(e) => setTechnician(e.target.value)}><option value="Semua Teknisi">Semua Teknisi</option>{technicians.map((tech) => <option key={tech.id} value={String(tech.id)}>{tech.employee_name || tech.employees?.name || tech.employee?.name || tech.name || "Teknisi"}{tech.employees?.badge || tech.badge ? ` — ${tech.employees?.badge || tech.badge}` : ""}</option>)}</select></div>
        </div></div>
      </section>

      <section className="bsp-log-panel">
        <div className="bsp-log-panel-header"><div><h2 className="bsp-log-panel-title">Riwayat Aktivitas Tiket</h2><p className="bsp-log-panel-description">Urutan aktivitas dari terbaru ke terlama.</p></div>{!loading && <span className="bsp-log-result">{filteredLogs.length} aktivitas</span>}</div>
        {loading ? <div className="bsp-log-loading"><strong>Memuat riwayat aktivitas...</strong></div> : filteredLogs.length === 0 ? <div className="bsp-log-empty"><h3>Tidak ada aktivitas ditemukan</h3><p>Tidak ada data sesuai filter, atau tiket belum memiliki riwayat aktivitas.</p><button type="button" className="bsp-log-btn" onClick={resetFilter}>Tampilkan Semua</button></div> : <>
          <div className="bsp-log-table-wrapper"><table className="bsp-log-table"><thead><tr><th>No</th><th>Kode Tiket</th><th>Judul Tiket</th><th>Aktivitas</th><th>Status Lama</th><th>Status Baru</th><th>Teknisi</th><th>Catatan</th><th>Dilakukan Oleh</th><th>Tanggal</th></tr></thead><tbody>
            {filteredLogs.map((log, index) => <tr key={log.id || `${log.ticket_id}-${log.created_at}-${index}`}>
              <td>{index + 1}</td><td><span className="bsp-log-code">{log.tickets?.code || "-"}</span></td><td><div className="bsp-log-ticket-title">{log.tickets?.title || "-"}</div></td>
              <td><span className={`bsp-log-action bsp-log-action-${getActionClass(log.action)}`}>{getActionLabel(log.action)}</span></td>
              <td>{log.old_status ? <span className={`bsp-log-status bsp-log-status-${String(log.old_status).toLowerCase()}`}>{log.old_status}</span> : "-"}</td>
              <td>{log.new_status ? <span className={`bsp-log-status bsp-log-status-${String(log.new_status).toLowerCase()}`}>{log.new_status}</span> : "-"}</td>
              <td>{getTechnicianName(log.tickets?.technician_id)}</td><td><div className="bsp-log-note">{log.notes || "-"}</div></td><td><div className="bsp-log-performer" title={log.performed_by || ""}>{getPerformer(log.performed_by)}</div></td><td><div className="bsp-log-date">{formatDateTime(log.created_at)}</div></td>
            </tr>)}
          </tbody></table></div>
          <div className="bsp-log-footer"><span>Menampilkan <strong>{filteredLogs.length}</strong> aktivitas.</span><span>Data berasal dari API Laravel.</span></div>
        </>}
      </section>
    </div>
  );
}
