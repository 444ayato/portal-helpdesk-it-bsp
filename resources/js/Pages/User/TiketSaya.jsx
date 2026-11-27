import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "@inertiajs/react";
import { useToast } from "@/Components/Toast";
import { apiGet, getCurrentUser } from "@/Services/api";

const STATUS_CLASS = {
  Pending: "pending",
  Open: "open",
  Assigned: "assigned",
  Progress: "progress",
  Done: "done",
  Close: "close",
};

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getPriorityClass(priority) {
  const value = String(priority || "").trim().toLowerCase();
  if (value === "critical") return "critical";
  if (value === "high") return "high";
  if (value === "medium") return "medium";
  return "low";
}

function unwrapResponse(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.tickets)) return response.tickets;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data?.tickets)) return response.data.tickets;
  if (Array.isArray(response?.data?.data?.tickets)) return response.data.data.tickets;
  return [];
}

function unwrapUser(response) {
  return response?.user ?? response?.data?.user ?? response?.data ?? response ?? null;
}

function TiketSaya({
  tickets: initialTickets = [],
  categories: initialCategories = [],
}) {
  const toast = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [tickets, setTickets] = useState(initialTickets);
  const [categories, setCategories] = useState(initialCategories);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const { data, setData, post, processing, errors, reset } = useForm({
    title: "",
    category_id: "",
    priority: "Medium",
    description: "",
    attachment: null,
  });

  useEffect(() => {
    if (initialTickets) {
      setTickets(initialTickets);
    }
  }, [initialTickets]);

  useEffect(() => {
    if (initialCategories && initialCategories.length > 0) {
      setCategories(initialCategories);
    }
  }, [initialCategories]);

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    post("/tiket-saya", {
      preserveScroll: true,
      onSuccess: () => {
        setShowCreateModal(false);
        reset();
        toast.success("Tiket Anda berhasil dikirim!");
      },
      onError: () => {
        toast.error("Gagal mengirim tiket. Periksa input form.");
      },
    });
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      // Autentikasi aplikasi menggunakan sesi Laravel, bukan Supabase.
      const userResponse = await getCurrentUser();
      const user = unwrapUser(userResponse);

      if (!user || user.success === false || user.authenticated === false) {
        throw new Error("Sesi login Laravel tidak ditemukan. Silakan login kembali.");
      }

      setCurrentUser(user);

      // TicketController mengembalikan { success: true, data: [...] }.
      // Backend bertanggung jawab membatasi tiket sesuai hak akses akun.
      const ticketResponse = await apiGet("/tickets");

      if (ticketResponse?.success === false) {
        throw new Error(ticketResponse.message || "Tiket gagal dimuat.");
      }

      const ticketList = unwrapResponse(ticketResponse);
      const sortedTickets = [...ticketList].sort((a, b) => {
        const dateA = new Date(a.updated_at || a.created_at || 0).getTime();
        const dateB = new Date(b.updated_at || b.created_at || 0).getTime();
        return dateB - dateA;
      });

      setTickets(sortedTickets);
    } catch (loadError) {
      console.error("TiketSaya load error:", loadError);
      setTickets([]);
      setError(
        loadError?.message?.includes("login") ||
          loadError?.message?.includes("Sesi")
          ? loadError.message
          : "Data tiket tidak dapat dimuat. Periksa sesi login dan koneksi API Laravel, lalu coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!success) return undefined;
    const timer = window.setTimeout(() => setSuccess(""), 3500);
    return () => window.clearTimeout(timer);
  }, [success]);

  const filteredTickets = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const matchesSearch =
        !keyword ||
        String(ticket.code || "").toLowerCase().includes(keyword) ||
        String(ticket.title || "").toLowerCase().includes(keyword) ||
        String(ticket.reporter || "").toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "all" || ticket.status === statusFilter;
      const matchesPriority =
        priorityFilter === "all" || ticket.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tickets, search, statusFilter, priorityFilter]);

  const activeCount = tickets.filter((ticket) =>
    ["Pending", "Open", "Assigned", "Progress"].includes(ticket.status)
  ).length;

  if (loading) {
    return (
      <div className="user-ticket-page">
        <style>{USER_TICKET_STYLES}</style>
        <div className="ticket-loading">
          <div className="ticket-spinner" />
          <div>
            <strong>Memuat tiket Anda</strong>
            <p>Mohon tunggu sebentar...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="user-ticket-page">
      <style>{USER_TICKET_STYLES}</style>

      <section className="ticket-page-header">
        <div>
          <div className="ticket-eyebrow">USER PORTAL</div>
          <h1>Tiket Saya</h1>
          <p>Daftar tiket yang Anda buat melalui akun ini.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            style={{
              padding: "10px 18px",
              background: "#2563eb",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              fontWeight: 600,
              fontSize: "14px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            + Buat Tiket Baru
          </button>
          <div className="ticket-summary">
            <span>Tiket aktif</span>
            <strong>{activeCount}</strong>
          </div>
        </div>
      </section>

      {error && (
        <div className="ticket-alert error" role="alert">
          <strong>Terjadi masalah</strong>
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>Tutup</button>
        </div>
      )}

      {success && (
        <div className="ticket-alert success" role="status">
          <strong>Berhasil</strong>
          <span>{success}</span>
        </div>
      )}

      <section className="ticket-filter-panel">
        <div className="filter-item search-item">
          <label htmlFor="ticket-search">Cari tiket</label>
          <input
            id="ticket-search"
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Kode tiket, judul, atau pelapor..."
          />
        </div>

        <div className="filter-item">
          <label htmlFor="ticket-status">Status</label>
          <select
            id="ticket-status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">Semua Status</option>
            <option value="Pending">Pending</option>
            <option value="Open">Open</option>
            <option value="Assigned">Assigned</option>
            <option value="Progress">Progress</option>
            <option value="Done">Done</option>
            <option value="Close">Close</option>
          </select>
        </div>

        <div className="filter-item">
          <label htmlFor="ticket-priority">Prioritas</label>
          <select
            id="ticket-priority"
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
          >
            <option value="all">Semua Prioritas</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={loadData}
          disabled={loading}
        >
          Refresh
        </button>
      </section>

      <section className="ticket-table-panel">
        <div className="table-heading">
          <div>
            <h2>Daftar Tiket</h2>
            <p>
              {filteredTickets.length} tiket ditampilkan dari {tickets.length} tiket.
            </p>
          </div>
          {currentUser && (
            <div className="assigned-user">
              <span>Akun</span>
              <strong>
                {currentUser.name || currentUser.username || currentUser.email || "User"}
              </strong>
            </div>
          )}
        </div>

        {filteredTickets.length === 0 ? (
          <div className="ticket-empty">
            <div className="ticket-empty-icon">T</div>
            <strong>Tidak ada tiket</strong>
            <p>
              {tickets.length === 0
                ? "Tiket yang Anda buat akan muncul di halaman ini."
                : "Tidak ada tiket yang sesuai dengan filter saat ini."}
            </p>
          </div>
        ) : (
          <div className="ticket-table-scroll">
            <table className="ticket-user-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Judul</th>
                  <th>Pelapor</th>
                  <th>Prioritas</th>
                  <th>Status</th>
                  <th>Diperbarui</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <span className="code-text">{ticket.code || "-"}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="ticket-title-button"
                        onClick={() => setSelectedTicket(ticket)}
                      >
                        {ticket.title || "(Tanpa judul)"}
                      </button>
                    </td>
                    <td>{ticket.reporter || "-"}</td>
                    <td>
                      <span className={`priority-label ${getPriorityClass(ticket.priority)}`}>
                        {ticket.priority || "-"}
                      </span>
                    </td>
                    <td>
                      <span className={`status-label ${STATUS_CLASS[ticket.status] || "open"}`}>
                        {ticket.status || "-"}
                      </span>
                    </td>
                    <td>{formatDateTime(ticket.updated_at || ticket.created_at)}</td>
                    <td>
                      <div className="action-group">
                        <button
                          type="button"
                          className="action-button view"
                          onClick={() => setSelectedTicket(ticket)}
                        >
                          Detail
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedTicket && (
        <div
          className="modal-overlay"
          onMouseDown={() => setSelectedTicket(null)}
        >
          <div className="modal-card" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-code">{selectedTicket.code || "-"}</span>
                <h2>{selectedTicket.title || "(Tanpa judul)"}</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                aria-label="Tutup detail"
                onClick={() => setSelectedTicket(null)}
              >
                ×
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <span>Status</span>
                <strong>
                  <span className={`status-label ${STATUS_CLASS[selectedTicket.status] || "open"}`}>
                    {selectedTicket.status || "-"}
                  </span>
                </strong>
              </div>
              <div>
                <span>Prioritas</span>
                <strong>{selectedTicket.priority || "-"}</strong>
              </div>
              <div>
                <span>Pelapor</span>
                <strong>{selectedTicket.reporter || "-"}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{selectedTicket.department || "-"}</strong>
              </div>
              <div>
                <span>Area</span>
                <strong>{selectedTicket.area || "-"}</strong>
              </div>
              <div>
                <span>Dibuat</span>
                <strong>{formatDateTime(selectedTicket.created_at)}</strong>
              </div>
            </div>

            <div className="description-box">
              <span>Deskripsi</span>
              <p>{selectedTicket.description || "Tidak ada deskripsi."}</p>
            </div>

            {selectedTicket.attachment_path && (
              <div className="description-box" style={{ marginTop: "16px" }}>
                <span>Lampiran Bukti</span>
                <div style={{ marginTop: "8px" }}>
                  {/\.(jpg|jpeg|png)$/i.test(selectedTicket.attachment_path) ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      <img
                        src={`/storage/${selectedTicket.attachment_path}`}
                        alt="Lampiran Bukti"
                        style={{
                          maxWidth: "100%",
                          maxHeight: "300px",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          objectFit: "contain",
                        }}
                      />
                      <a
                        href={`/storage/${selectedTicket.attachment_path}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          color: "#2563eb",
                          fontSize: "13px",
                          fontWeight: 500,
                          textDecoration: "underline",
                        }}
                      >
                        🔍 Buka Gambar Ukuran Penuh
                      </a>
                    </div>
                  ) : (
                    <a
                      href={`/storage/${selectedTicket.attachment_path}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "8px 14px",
                        background: "#f1f5f9",
                        color: "#0f172a",
                        borderRadius: "6px",
                        fontSize: "13px",
                        fontWeight: 500,
                        textDecoration: "none",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      📄 Unduh / Buka Dokumen Lampiran (PDF)
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="modal-footer">
              <button
                type="button"
                className="modal-cancel"
                onClick={() => setSelectedTicket(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div
          className="modal-overlay"
          onMouseDown={() => setShowCreateModal(false)}
        >
          <div
            className="modal-card"
            style={{ maxWidth: "600px" }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>🎫 Buat Tiket Baru</h2>
                <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "13px" }}>
                  Sampaikan kendala atau permohonan bantuan IT Anda.
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ padding: "20px 24px" }}>
              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 600, fontSize: "13px" }}>
                  Judul Permasalahan <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="text"
                  value={data.title}
                  onChange={(e) => setData("title", e.target.value)}
                  placeholder="Contoh: Printer Rusak, Tidak Bisa Login SAP..."
                  required
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    border: errors.title ? "1px solid #ef4444" : "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontSize: "14px",
                  }}
                />
                {errors.title && (
                  <span style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px", display: "block" }}>
                    {errors.title}
                  </span>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "16px" }}>
                <div>
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 600, fontSize: "13px" }}>
                    Kategori Masalah
                  </label>
                  <select
                    value={data.category_id}
                    onChange={(e) => setData("category_id", e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "14px",
                    }}
                  >
                    <option value="">Pilih Kategori (Opsional)</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", marginBottom: "6px", fontWeight: 600, fontSize: "13px" }}>
                    Prioritas
                  </label>
                  <select
                    value={data.priority}
                    onChange={(e) => setData("priority", e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "14px",
                    }}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 600, fontSize: "13px" }}>
                  Deskripsi / Detail Kendala
                </label>
                <textarea
                  rows="4"
                  value={data.description}
                  onChange={(e) => setData("description", e.target.value)}
                  placeholder="Jelaskan kendala Anda secara rinci..."
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    border: errors.description ? "1px solid #ef4444" : "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontSize: "14px",
                    resize: "vertical",
                  }}
                />
                {errors.description && (
                  <span style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px", display: "block" }}>
                    {errors.description}
                  </span>
                )}
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", marginBottom: "6px", fontWeight: 600, fontSize: "13px" }}>
                  Lampiran Bukti (Opsional - JPG, PNG, PDF maks 2MB)
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={(e) => setData("attachment", e.target.files?.[0] || null)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    border: errors.attachment ? "1px solid #ef4444" : "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontSize: "13px",
                  }}
                />
                {errors.attachment && (
                  <span style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px", display: "block" }}>
                    {errors.attachment}
                  </span>
                )}
                {data.attachment && (
                  <small style={{ color: "#2563eb", marginTop: "4px", display: "block" }}>
                    File terpilih: {data.attachment.name} ({(data.attachment.size / 1024).toFixed(1)} KB)
                  </small>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", borderTop: "1px solid #e2e8f0", paddingTop: "16px" }}>
                <button
                  type="button"
                  className="modal-cancel"
                  onClick={() => setShowCreateModal(false)}
                  disabled={processing}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  style={{
                    padding: "9px 18px",
                    background: "#2563eb",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    fontWeight: 600,
                    fontSize: "14px",
                    cursor: processing ? "not-allowed" : "pointer",
                    opacity: processing ? 0.7 : 1,
                  }}
                >
                  {processing ? "Mengirim..." : "Kirim Tiket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const USER_TICKET_STYLES = `
  .user-ticket-page {
    width: 100%;
    color: #172033;
  }

  .ticket-page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    margin-bottom: 22px;
  }

  .ticket-eyebrow {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.14em;
    color: #2563eb;
    margin-bottom: 7px;
  }

  .ticket-page-header h1 {
    margin: 0;
    font-size: 29px;
    font-weight: 800;
    color: #152033;
  }

  .ticket-page-header p {
    margin: 7px 0 0;
    color: #6b7280;
    font-size: 13px;
  }

  .ticket-summary {
    min-width: 110px;
    padding: 12px 16px;
    border: 1px solid #dbeafe;
    border-radius: 10px;
    background: #eff6ff;
    text-align: center;
  }

  .ticket-summary span {
    display: block;
    font-size: 10px;
    color: #4b5563;
  }

  .ticket-summary strong {
    display: block;
    margin-top: 3px;
    font-size: 23px;
    color: #1d4ed8;
  }

  .ticket-alert {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
    padding: 12px 14px;
    border-radius: 9px;
    font-size: 12px;
  }

  .ticket-alert strong {
    font-size: 12px;
  }

  .ticket-alert span {
    color: #596273;
  }

  .ticket-alert.error {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #991b1b;
  }

  .ticket-alert.success {
    background: #ecfdf5;
    border: 1px solid #a7f3d0;
    color: #047857;
  }

  .ticket-alert button {
    margin-left: auto;
    border: 0;
    background: transparent;
    color: inherit;
    font-size: 11px;
    cursor: pointer;
  }

  .ticket-filter-panel {
    display: grid;
    grid-template-columns: minmax(240px, 1fr) 180px 180px auto;
    align-items: end;
    gap: 12px;
    padding: 16px;
    margin-bottom: 16px;
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
  }

  .filter-item {
    min-width: 0;
  }

  .filter-item label {
    display: block;
    margin-bottom: 6px;
    font-size: 10px;
    font-weight: 700;
    color: #667085;
  }

  .filter-item input,
  .filter-item select,
  .transfer-field select {
    width: 100%;
    height: 38px;
    box-sizing: border-box;
    padding: 0 11px;
    border: 1px solid #d9dee5;
    border-radius: 7px;
    outline: none;
    background: #fff;
    color: #273142;
    font-size: 12px;
  }

  .filter-item input:focus,
  .filter-item select:focus,
  .transfer-field select:focus {
    border-color: #93c5fd;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.08);
  }

  .refresh-button {
    height: 38px;
    padding: 0 14px;
    border: 1px solid #d9dee5;
    border-radius: 7px;
    background: #fff;
    color: #374151;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
  }

  .refresh-button:hover {
    background: #f8fafc;
  }

  .ticket-table-panel {
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    overflow: hidden;
  }

  .table-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    padding: 17px 18px;
    border-bottom: 1px solid #eef0f3;
  }

  .table-heading h2 {
    margin: 0;
    font-size: 15px;
    color: #172033;
  }

  .table-heading p {
    margin: 4px 0 0;
    color: #7b8494;
    font-size: 11px;
  }

  .assigned-user {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 3px;
  }

  .assigned-user span {
    font-size: 9px;
    color: #8992a1;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .assigned-user strong {
    font-size: 12px;
    color: #172033;
  }

  .ticket-table-scroll {
    width: 100%;
    overflow-x: auto;
  }

  .ticket-user-table {
    width: 100%;
    border-collapse: collapse;
  }

  .ticket-user-table th {
    padding: 11px 14px;
    text-align: left;
    background: #fafbfc;
    border-bottom: 1px solid #e5e7eb;
    color: #7b8494;
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    white-space: nowrap;
  }

  .ticket-user-table td {
    padding: 12px 14px;
    border-bottom: 1px solid #f0f2f4;
    color: #596273;
    font-size: 11px;
    vertical-align: middle;
    white-space: nowrap;
  }

  .ticket-user-table tbody tr:last-child td {
    border-bottom: 0;
  }

  .code-text {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    color: #2563eb;
    font-size: 10px;
    font-weight: 800;
  }

  .ticket-title-button {
    padding: 0;
    border: 0;
    background: transparent;
    color: #172033;
    font-size: 11px;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
    max-width: 230px;
    white-space: normal;
  }

  .ticket-title-button:hover {
    color: #2563eb;
  }

  .priority-label,
  .status-label {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 5px 8px;
    border-radius: 6px;
    font-size: 9px;
    font-weight: 800;
  }

  .priority-label.critical {
    color: #991b1b;
    background: #fef2f2;
  }

  .priority-label.high {
    color: #c2410c;
    background: #fff7ed;
  }

  .priority-label.medium {
    color: #a16207;
    background: #fefce8;
  }

  .priority-label.low {
    color: #1d4ed8;
    background: #eff6ff;
  }

  .status-label.pending {
    color: #475569;
    background: #f1f5f9;
  }

  .status-label.open {
    color: #1d4ed8;
    background: #eff6ff;
  }

  .status-label.assigned {
    color: #6d28d9;
    background: #f5f3ff;
  }

  .status-label.progress {
    color: #c2410c;
    background: #fff7ed;
  }

  .status-label.done {
    color: #047857;
    background: #ecfdf5;
  }

  .status-label.close {
    color: #334155;
    background: #f1f5f9;
  }

  .action-group {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .action-button {
    height: 28px;
    padding: 0 8px;
    border-radius: 6px;
    font-size: 9px;
    font-weight: 700;
    cursor: pointer;
    border: 1px solid #d9dee5;
    background: #fff;
    color: #4b5563;
  }

  .action-button:hover {
    background: #f8fafc;
  }

  .action-button.progress {
    border-color: #fed7aa;
    color: #c2410c;
    background: #fff7ed;
  }

  .action-button.transfer {
    border-color: #ddd6fe;
    color: #6d28d9;
    background: #f5f3ff;
  }

  .action-button.view {
    color: #1d4ed8;
    border-color: #bfdbfe;
    background: #eff6ff;
  }

  .action-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .ticket-empty {
    padding: 55px 20px;
    text-align: center;
  }

  .ticket-empty-icon {
    width: 40px;
    height: 40px;
    margin: 0 auto 10px;
    border-radius: 9px;
    background: #eff6ff;
    color: #2563eb;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
  }

  .ticket-empty strong {
    display: block;
    font-size: 13px;
    color: #172033;
  }

  .ticket-empty p {
    margin: 5px 0 0;
    color: #7b8494;
    font-size: 11px;
  }

  .ticket-loading {
    min-height: 300px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
  }

  .ticket-spinner {
    width: 23px;
    height: 23px;
    border: 3px solid #e5e7eb;
    border-top-color: #2563eb;
    border-radius: 50%;
    animation: ticket-spin 0.8s linear infinite;
  }

  @keyframes ticket-spin {
    to {
      transform: rotate(360deg);
    }
  }

  .ticket-loading strong {
    display: block;
    color: #172033;
    font-size: 13px;
  }

  .ticket-loading p {
    margin: 4px 0 0;
    color: #7b8494;
    font-size: 11px;
  }

  .modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(15, 23, 42, 0.46);
  }

  .modal-card {
    width: min(680px, 100%);
    max-height: calc(100vh - 40px);
    overflow-y: auto;
    background: #fff;
    border-radius: 14px;
    box-shadow: 0 20px 55px rgba(15, 23, 42, 0.18);
  }

  .transfer-modal {
    width: min(540px, 100%);
  }

  .modal-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 15px;
    padding: 19px 20px;
    border-bottom: 1px solid #eef0f3;
  }

  .modal-code {
    display: block;
    margin-bottom: 5px;
    color: #2563eb;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 10px;
    font-weight: 800;
  }

  .modal-header h2 {
    margin: 0;
    color: #172033;
    font-size: 17px;
  }

  .modal-close {
    width: 30px;
    height: 30px;
    border: 0;
    border-radius: 7px;
    background: #f8fafc;
    color: #64748b;
    font-size: 20px;
    cursor: pointer;
  }

  .detail-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    padding: 18px 20px;
  }

  .detail-grid > div {
    min-width: 0;
  }

  .detail-grid span:not(.status-label) {
    display: block;
    margin-bottom: 5px;
    color: #8b95a3;
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .detail-grid strong {
    display: block;
    color: #273142;
    font-size: 11px;
    line-height: 1.5;
  }

  .description-box {
    margin: 0 20px 18px;
    padding: 14px;
    border: 1px solid #e5e7eb;
    border-radius: 9px;
    background: #fafbfc;
  }

  .description-box span {
    display: block;
    margin-bottom: 7px;
    color: #8b95a3;
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .description-box p {
    margin: 0;
    color: #4b5563;
    font-size: 12px;
    line-height: 1.7;
    white-space: pre-wrap;
  }

  .transfer-warning {
    margin: 18px 20px;
    padding: 13px 14px;
    border: 1px solid #fde68a;
    border-radius: 9px;
    background: #fffbeb;
  }

  .transfer-warning strong {
    color: #92400e;
    font-size: 12px;
  }

  .transfer-warning p {
    margin: 5px 0 0;
    color: #92400e;
    font-size: 11px;
    line-height: 1.6;
  }

  .transfer-field {
    padding: 0 20px;
  }

  .transfer-field label {
    display: block;
    margin-bottom: 6px;
    color: #4b5563;
    font-size: 11px;
    font-weight: 700;
  }

  .no-transfer-user {
    margin: 14px 20px 0;
    padding: 10px;
    border-radius: 7px;
    background: #f8fafc;
    color: #64748b;
    font-size: 11px;
  }

  .modal-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 17px 20px;
    margin-top: 18px;
    border-top: 1px solid #eef0f3;
  }

  .modal-primary,
  .modal-secondary,
  .modal-cancel {
    min-height: 34px;
    padding: 0 12px;
    border-radius: 7px;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
  }

  .modal-primary {
    border: 1px solid #2563eb;
    background: #2563eb;
    color: #fff;
  }

  .modal-primary:hover {
    background: #1d4ed8;
  }

  .modal-secondary {
    border: 1px solid #ddd6fe;
    background: #f5f3ff;
    color: #6d28d9;
  }

  .modal-cancel {
    border: 1px solid #d9dee5;
    background: #fff;
    color: #4b5563;
  }

  .modal-primary:disabled,
  .modal-secondary:disabled,
  .modal-cancel:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  @media (max-width: 1000px) {
    .ticket-filter-panel {
      grid-template-columns: 1fr 1fr;
    }

    .search-item {
      grid-column: 1 / -1;
    }

    .detail-grid {
      grid-template-columns: 1fr 1fr;
    }
  }

  @media (max-width: 700px) {
    .ticket-page-header {
      align-items: flex-start;
      flex-direction: column;
    }

    .ticket-summary {
      width: 100%;
      box-sizing: border-box;
    }

    .ticket-filter-panel {
      grid-template-columns: 1fr;
    }

    .search-item {
      grid-column: auto;
    }

    .detail-grid {
      grid-template-columns: 1fr;
    }

    .table-heading {
      align-items: flex-start;
      flex-direction: column;
    }

    .assigned-user {
      align-items: flex-start;
    }
  }
`;

export default TiketSaya;