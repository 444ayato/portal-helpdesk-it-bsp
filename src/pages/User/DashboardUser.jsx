import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";

const STATUS_ORDER = [
  "Pending",
  "Open",
  "Assigned",
  "Progress",
  "Done",
  "Close",
];

const STATUS_LABELS = {
  Pending: "Pending",
  Open: "Open",
  Assigned: "Assigned",
  Progress: "Progress",
  Done: "Done",
  Close: "Close",
};

const STATUS_CLASS = {
  Pending: "pending",
  Open: "open",
  Assigned: "assigned",
  Progress: "progress",
  Done: "done",
  Close: "close",
};

function formatDate(dateValue) {
  if (!dateValue) return "-";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(dateValue) {
  if (!dateValue) return "-";

  const date = new Date(dateValue);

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
  const normalized = String(priority || "")
    .trim()
    .toLowerCase();

  if (normalized === "critical") return "critical";
  if (normalized === "high") return "high";
  if (normalized === "medium") return "medium";

  return "low";
}

function getInitials(name) {
  if (!name) return "U";

  const parts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function DashboardUser() {
  const [currentUser, setCurrentUser] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [technician, setTechnician] = useState(null);
  const [tickets, setTickets] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: {
          user,
        },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user?.id) {
        throw new Error("Sesi login tidak ditemukan.");
      }

      setCurrentUser(user);

      const {
        data: employeeData,
        error: employeeError,
      } = await supabase
        .from("employees")
        .select(
          `
          id,
          name,
          badge,
          email,
          department,
          area,
          is_active,
          auth_user_id
        `
        )
        .eq("auth_user_id", user.id)
        .maybeSingle();

      if (employeeError) {
        throw employeeError;
      }

      if (!employeeData) {
        throw new Error(
          "Akun belum terhubung dengan data pegawai."
        );
      }

      setEmployee(employeeData);

      const {
        data: technicianData,
        error: technicianError,
      } = await supabase
        .from("technicians")
        .select(
          `
          id,
          employee_id,
          max_active_tickets,
          is_active,
          employees (
            id,
            name,
            badge,
            email,
            department,
            area,
            is_active,
            auth_user_id
          )
        `
        )
        .eq("employee_id", employeeData.id)
        .maybeSingle();

      if (technicianError) {
        throw technicianError;
      }

      setTechnician(technicianData || null);

      if (!technicianData?.id) {
        setTickets([]);
        return;
      }

      const {
        data: ticketData,
        error: ticketError,
      } = await supabase
        .from("tickets")
        .select(
          `
          id,
          code,
          title,
          reporter,
          department,
          area,
          technician_id,
          priority,
          status,
          description,
          created_at,
          updated_at,
          closed_at
        `
        )
        .eq("technician_id", technicianData.id)
        .order("updated_at", {
          ascending: false,
        });

      if (ticketError) {
        throw ticketError;
      }

      setTickets(ticketData || []);
    } catch (loadError) {
      console.error("Dashboard User error:", loadError);

      setError(
        "Data dashboard tidak dapat dimuat. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const statusCounts = useMemo(() => {
    const result = {};

    STATUS_ORDER.forEach((status) => {
      result[status] = 0;
    });

    tickets.forEach((ticket) => {
      if (result[ticket.status] !== undefined) {
        result[ticket.status] += 1;
      }
    });

    return result;
  }, [tickets]);

  const activeTickets = useMemo(() => {
    return tickets.filter((ticket) =>
      ["Assigned", "Progress"].includes(ticket.status)
    );
  }, [tickets]);

  const priorityCounts = useMemo(() => {
    const result = {
      Critical: 0,
      High: 0,
      Medium: 0,
      Low: 0,
    };

    activeTickets.forEach((ticket) => {
      const priority = String(ticket.priority || "Low");

      if (result[priority] !== undefined) {
        result[priority] += 1;
      }
    });

    return result;
  }, [activeTickets]);

  const recentTickets = useMemo(() => {
    return tickets.slice(0, 5);
  }, [tickets]);

  const workloadText = useMemo(() => {
    if (!technician) return "Belum terdaftar sebagai petugas";

    const maximum = Number(technician.max_active_tickets || 0);

    if (!maximum) {
      return `${activeTickets.length} tiket aktif`;
    }

    return `${activeTickets.length} / ${maximum} tiket aktif`;
  }, [technician, activeTickets.length]);

  if (loading) {
    return (
      <div className="user-page">
        <style>{USER_DASHBOARD_STYLES}</style>

        <div className="user-loading">
          <div className="loading-spinner" />
          <div>
            <strong>Memuat dashboard</strong>
            <p>Menyiapkan data tiket Anda...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="user-page">
        <style>{USER_DASHBOARD_STYLES}</style>

        <div className="user-error-box">
          <div className="error-icon">!</div>

          <div>
            <strong>Dashboard belum dapat ditampilkan</strong>
            <p>{error}</p>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={loadDashboard}
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const displayName =
    employee?.name ||
    currentUser?.user_metadata?.full_name ||
    currentUser?.email ||
    "User";

  return (
    <div className="user-page">
      <style>{USER_DASHBOARD_STYLES}</style>

      <section className="user-page-header">
        <div>
          <div className="eyebrow">USER PORTAL</div>

          <h1>Dashboard</h1>

          <p>
            Selamat datang, <strong>{displayName}</strong>.
            Berikut ringkasan tiket yang sedang menjadi tanggung
            jawab Anda.
          </p>
        </div>

        <div className="user-profile-card">
          <div className="profile-avatar">
            {getInitials(displayName)}
          </div>

          <div className="profile-info">
            <strong>{displayName}</strong>
            <span>{employee?.badge || "User"}</span>
          </div>
        </div>
      </section>

      <section className="user-stat-grid">
        <div className="user-stat-card">
          <div className="stat-top">
            <span className="stat-label">
              Tiket Aktif
            </span>

            <span className="stat-icon blue">
              T
            </span>
          </div>

          <strong className="stat-number">
            {activeTickets.length}
          </strong>

          <span className="stat-description">
            {workloadText}
          </span>
        </div>

        <div className="user-stat-card">
          <div className="stat-top">
            <span className="stat-label">
              Assigned
            </span>

            <span className="stat-icon purple">
              A
            </span>
          </div>

          <strong className="stat-number">
            {statusCounts.Assigned}
          </strong>

          <span className="stat-description">
            Menunggu Anda mulai menangani
          </span>
        </div>

        <div className="user-stat-card">
          <div className="stat-top">
            <span className="stat-label">
              Progress
            </span>

            <span className="stat-icon orange">
              P
            </span>
          </div>

          <strong className="stat-number">
            {statusCounts.Progress}
          </strong>

          <span className="stat-description">
            Sedang dikerjakan
          </span>
        </div>

        <div className="user-stat-card">
          <div className="stat-top">
            <span className="stat-label">
              Selesai
            </span>

            <span className="stat-icon green">
              ✓
            </span>
          </div>

          <strong className="stat-number">
            {statusCounts.Done + statusCounts.Close}
          </strong>

          <span className="stat-description">
            Selesai / ditutup
          </span>
        </div>
      </section>

      <section className="user-main-grid">
        <div className="user-panel">
          <div className="panel-header">
            <div>
              <h2>Status Tiket</h2>
              <p>Distribusi tiket berdasarkan status.</p>
            </div>
          </div>

          <div className="status-list">
            {STATUS_ORDER.map((status) => (
              <div
                className="status-row"
                key={status}
              >
                <div className="status-name">
                  <span
                    className={`status-dot ${STATUS_CLASS[status]}`}
                  />

                  <span>
                    {STATUS_LABELS[status]}
                  </span>
                </div>

                <strong>
                  {statusCounts[status]}
                </strong>
              </div>
            ))}
          </div>
        </div>

        <div className="user-panel">
          <div className="panel-header">
            <div>
              <h2>Prioritas Aktif</h2>
              <p>Tiket aktif yang perlu diperhatikan.</p>
            </div>
          </div>

          <div className="priority-list">
            {Object.entries(priorityCounts).map(
              ([priority, count]) => (
                <div
                  className="priority-row"
                  key={priority}
                >
                  <div className="priority-name">
                    <span
                      className={`priority-dot ${getPriorityClass(
                        priority
                      )}`}
                    />

                    <span>{priority}</span>
                  </div>

                  <strong>{count}</strong>
                </div>
              )
            )}
          </div>
        </div>
      </section>

      <section className="user-panel recent-panel">
        <div className="panel-header">
          <div>
            <h2>Tiket Terbaru</h2>
            <p>
              Tiket yang terakhir diperbarui dan ditugaskan
              kepada Anda.
            </p>
          </div>

          <span className="ticket-count">
            {tickets.length} tiket
          </span>
        </div>

        {recentTickets.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">T</div>
            <strong>Belum ada tiket</strong>
            <p>
              Saat Admin menugaskan tiket kepada Anda,
              tiket akan muncul di halaman ini.
            </p>
          </div>
        ) : (
          <div className="ticket-table-wrap">
            <table className="user-ticket-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Tiket</th>
                  <th>Prioritas</th>
                  <th>Status</th>
                  <th>Terakhir Diperbarui</th>
                </tr>
              </thead>

              <tbody>
                {recentTickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <span className="ticket-code">
                        {ticket.code}
                      </span>
                    </td>

                    <td>
                      <div className="ticket-title-cell">
                        <strong>{ticket.title}</strong>

                        <span>
                          {ticket.reporter ||
                            "Pelapor tidak tersedia"}
                        </span>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`priority-badge ${getPriorityClass(
                          ticket.priority
                        )}`}
                      >
                        {ticket.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`status-badge ${STATUS_CLASS[
                          ticket.status
                        ] || "open"}`}
                      >
                        {ticket.status}
                      </span>
                    </td>

                    <td>
                      {formatDateTime(ticket.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="user-information">
        <div className="info-item">
          <span className="info-label">Pegawai</span>
          <strong>{employee?.name || "-"}</strong>
        </div>

        <div className="info-item">
          <span className="info-label">Badge</span>
          <strong>{employee?.badge || "-"}</strong>
        </div>

        <div className="info-item">
          <span className="info-label">Department</span>
          <strong>{employee?.department || "-"}</strong>
        </div>

        <div className="info-item">
          <span className="info-label">Area</span>
          <strong>{employee?.area || "-"}</strong>
        </div>
      </section>

      <div className="dashboard-footer-note">
        Data terakhir diperbarui: {formatDate(new Date())}
      </div>
    </div>
  );
}

const USER_DASHBOARD_STYLES = `
  .user-page {
    width: 100%;
    color: #172033;
  }

  .user-page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    margin-bottom: 24px;
  }

  .eyebrow {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.14em;
    color: #2563eb;
    margin-bottom: 7px;
  }

  .user-page-header h1 {
    margin: 0;
    font-size: 30px;
    line-height: 1.15;
    font-weight: 800;
    color: #152033;
  }

  .user-page-header p {
    margin: 8px 0 0;
    color: #6b7280;
    font-size: 14px;
    line-height: 1.6;
  }

  .user-profile-card {
    display: flex;
    align-items: center;
    gap: 12px;
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    padding: 10px 14px;
    min-width: 210px;
  }

  .profile-avatar {
    width: 42px;
    height: 42px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #eff6ff;
    color: #1d4ed8;
    font-size: 14px;
    font-weight: 800;
  }

  .profile-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .profile-info strong {
    font-size: 13px;
    color: #172033;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .profile-info span {
    font-size: 11px;
    color: #6b7280;
  }

  .user-stat-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 20px;
  }

  .user-stat-card {
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 14px;
    padding: 18px;
    min-height: 130px;
    box-sizing: border-box;
  }

  .stat-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .stat-label {
    font-size: 12px;
    font-weight: 700;
    color: #667085;
  }

  .stat-icon {
    width: 32px;
    height: 32px;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: 800;
  }

  .stat-icon.blue {
    background: #eff6ff;
    color: #2563eb;
  }

  .stat-icon.purple {
    background: #f5f3ff;
    color: #7c3aed;
  }

  .stat-icon.orange {
    background: #fff7ed;
    color: #ea580c;
  }

  .stat-icon.green {
    background: #ecfdf5;
    color: #059669;
  }

  .stat-number {
    display: block;
    margin-top: 12px;
    font-size: 30px;
    line-height: 1;
    color: #111827;
  }

  .stat-description {
    display: block;
    margin-top: 8px;
    font-size: 11px;
    color: #7b8494;
  }

  .user-main-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    margin-bottom: 20px;
  }

  .user-panel {
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 14px;
    overflow: hidden;
  }

  .panel-header {
    padding: 18px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    border-bottom: 1px solid #eef0f3;
  }

  .panel-header h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 800;
    color: #172033;
  }

  .panel-header p {
    margin: 5px 0 0;
    font-size: 12px;
    color: #7b8494;
  }

  .status-list,
  .priority-list {
    padding: 8px 20px 14px;
  }

  .status-row,
  .priority-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 42px;
    border-bottom: 1px solid #f1f3f5;
  }

  .status-row:last-child,
  .priority-row:last-child {
    border-bottom: 0;
  }

  .status-name,
  .priority-name {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 13px;
    color: #4b5563;
  }

  .status-row strong,
  .priority-row strong {
    font-size: 13px;
    color: #172033;
  }

  .status-dot,
  .priority-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #94a3b8;
  }

  .status-dot.pending {
    background: #64748b;
  }

  .status-dot.open {
    background: #2563eb;
  }

  .status-dot.assigned {
    background: #7c3aed;
  }

  .status-dot.progress {
    background: #ea580c;
  }

  .status-dot.done {
    background: #059669;
  }

  .status-dot.close {
    background: #475569;
  }

  .priority-dot.critical {
    background: #b91c1c;
  }

  .priority-dot.high {
    background: #ea580c;
  }

  .priority-dot.medium {
    background: #ca8a04;
  }

  .priority-dot.low {
    background: #2563eb;
  }

  .recent-panel {
    margin-bottom: 20px;
  }

  .ticket-count {
    font-size: 11px;
    font-weight: 700;
    color: #667085;
    background: #f8fafc;
    border: 1px solid #e5e7eb;
    padding: 6px 9px;
    border-radius: 7px;
  }

  .ticket-table-wrap {
    width: 100%;
    overflow-x: auto;
  }

  .user-ticket-table {
    width: 100%;
    border-collapse: collapse;
  }

  .user-ticket-table th {
    text-align: left;
    padding: 12px 18px;
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #7b8494;
    background: #fafbfc;
    border-bottom: 1px solid #e5e7eb;
    white-space: nowrap;
  }

  .user-ticket-table td {
    padding: 13px 18px;
    border-bottom: 1px solid #f0f2f4;
    font-size: 12px;
    color: #566070;
    white-space: nowrap;
  }

  .user-ticket-table tbody tr:last-child td {
    border-bottom: 0;
  }

  .ticket-code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
    font-weight: 700;
    color: #2563eb;
  }

  .ticket-title-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 190px;
  }

  .ticket-title-cell strong {
    color: #172033;
    font-size: 12px;
    white-space: normal;
  }

  .ticket-title-cell span {
    font-size: 10px;
    color: #8a93a1;
  }

  .priority-badge,
  .status-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 5px 8px;
    border-radius: 6px;
    font-size: 10px;
    font-weight: 700;
  }

  .priority-badge.critical {
    color: #991b1b;
    background: #fef2f2;
  }

  .priority-badge.high {
    color: #c2410c;
    background: #fff7ed;
  }

  .priority-badge.medium {
    color: #a16207;
    background: #fefce8;
  }

  .priority-badge.low {
    color: #1d4ed8;
    background: #eff6ff;
  }

  .status-badge.pending {
    color: #475569;
    background: #f1f5f9;
  }

  .status-badge.open {
    color: #1d4ed8;
    background: #eff6ff;
  }

  .status-badge.assigned {
    color: #6d28d9;
    background: #f5f3ff;
  }

  .status-badge.progress {
    color: #c2410c;
    background: #fff7ed;
  }

  .status-badge.done {
    color: #047857;
    background: #ecfdf5;
  }

  .status-badge.close {
    color: #334155;
    background: #f1f5f9;
  }

  .user-information {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 12px;
  }

  .info-item {
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 10px;
    padding: 13px 15px;
  }

  .info-label {
    display: block;
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #8992a1;
    margin-bottom: 5px;
  }

  .info-item strong {
    font-size: 12px;
    color: #172033;
  }

  .dashboard-footer-note {
    font-size: 11px;
    color: #8b95a3;
    text-align: right;
  }

  .empty-state {
    padding: 48px 20px;
    text-align: center;
  }

  .empty-icon {
    width: 42px;
    height: 42px;
    margin: 0 auto 12px;
    border-radius: 10px;
    background: #eff6ff;
    color: #2563eb;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
  }

  .empty-state strong {
    display: block;
    color: #172033;
    font-size: 14px;
  }

  .empty-state p {
    max-width: 420px;
    margin: 7px auto 0;
    color: #7b8494;
    font-size: 12px;
    line-height: 1.6;
  }

  .user-loading {
    min-height: 300px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    color: #5d6675;
  }

  .loading-spinner {
    width: 24px;
    height: 24px;
    border: 3px solid #e5e7eb;
    border-top-color: #2563eb;
    border-radius: 50%;
    animation: user-spin 0.8s linear infinite;
  }

  @keyframes user-spin {
    to {
      transform: rotate(360deg);
    }
  }

  .user-loading strong {
    display: block;
    color: #172033;
    font-size: 13px;
  }

  .user-loading p {
    margin: 4px 0 0;
    font-size: 11px;
    color: #7b8494;
  }

  .user-error-box {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 18px;
    background: #fff;
    border: 1px solid #fecaca;
    border-radius: 12px;
  }

  .error-icon {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #fef2f2;
    color: #b91c1c;
    font-weight: 800;
  }

  .user-error-box strong {
    color: #172033;
    font-size: 13px;
  }

  .user-error-box p {
    margin: 4px 0 0;
    color: #7b8494;
    font-size: 12px;
  }

  .btn-primary {
    margin-left: auto;
    border: 0;
    border-radius: 8px;
    padding: 9px 13px;
    background: #2563eb;
    color: #fff;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
  }

  .btn-primary:hover {
    background: #1d4ed8;
  }

  @media (max-width: 1100px) {
    .user-stat-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .user-information {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 760px) {
    .user-page-header {
      align-items: flex-start;
      flex-direction: column;
    }

    .user-profile-card {
      width: 100%;
      box-sizing: border-box;
    }

    .user-stat-grid,
    .user-main-grid,
    .user-information {
      grid-template-columns: 1fr;
    }

    .user-error-box {
      align-items: flex-start;
      flex-wrap: wrap;
    }

    .btn-primary {
      margin-left: 0;
    }
  }
`;

export default DashboardUser;