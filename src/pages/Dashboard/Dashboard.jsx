import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import bspHero from "../../assets/pt bsp.jpeg";
import "./Dashboard.css";

const STATUS_FLOW = ["Pending", "Open", "Assigned", "Progress", "Done", "Close"];

const STATUS_META = {
  Pending: { label: "Pending", tone: "pending", mark: "01" },
  Open: { label: "Open", tone: "open", mark: "02" },
  Assigned: { label: "Assigned", tone: "assigned", mark: "03" },
  Progress: { label: "Progress", tone: "progress", mark: "04" },
  Done: { label: "Done", tone: "done", mark: "05" },
  Close: { label: "Close", tone: "close", mark: "06" },
};

const PRIORITY_META = [
  { key: "Low", label: "Low", tone: "low" },
  { key: "Medium", label: "Medium", tone: "medium" },
  { key: "High", label: "High", tone: "high" },
  { key: "Critical", label: "Critical", tone: "critical" },
];

function formatDate(date) {
  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTicketAge(createdAt) {
  if (!createdAt) return 0;

  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return 0;

  const diff = Math.floor(
    (Date.now() - created.getTime()) / (1000 * 60 * 60 * 24)
  );

  return Math.max(diff, 0);
}

function getStatusMeta(status) {
  return (
    STATUS_META[status] || {
      label: status || "-",
      tone: "default",
      mark: "--",
    }
  );
}

function getTechnicianLoadStatus(count, maxTickets) {
  const max = Number(maxTickets) || 5;

  if (count >= max) {
    return { label: "Maksimal", tone: "danger" };
  }

  if (count >= max * 0.6) {
    return { label: "Hampir penuh", tone: "warning" };
  }

  return { label: "Normal", tone: "success" };
}

function Dashboard() {
  const [employees, setEmployees] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const [employeesResult, ticketsResult, techniciansResult] =
        await Promise.all([
          supabase
            .from("employees")
            .select(`
              id,
              name,
              badge,
              department,
              jabatan,
              area,
              is_active
            `)
            .eq("is_active", true)
            .order("name", { ascending: true }),

          supabase
            .from("tickets")
            .select(`
              id,
              code,
              title,
              reporter,
              reporter_employee_id,
              department,
              area,
              technician_id,
              priority,
              status,
              description,
              created_by,
              created_at,
              updated_at,
              closed_at
            `)
            .order("created_at", { ascending: false }),

          supabase
            .from("technicians")
            .select(`
              id,
              employee_id,
              max_active_tickets,
              is_active,
              created_at,
              employees (
                id,
                name,
                badge,
                jabatan,
                department,
                area,
                is_active
              )
            `)
            .eq("is_active", true)
            .order("created_at", { ascending: true }),
        ]);

      if (employeesResult.error) {
        console.error("Gagal mengambil data pegawai:", employeesResult.error);
        throw new Error("Gagal mengambil data pegawai dari database.");
      }

      if (ticketsResult.error) {
        console.error("Gagal mengambil data tiket:", ticketsResult.error);
        throw new Error("Gagal mengambil data tiket dari database.");
      }

      if (techniciansResult.error) {
        console.error("Gagal mengambil data teknisi:", techniciansResult.error);
        throw new Error("Gagal mengambil data teknisi dari database.");
      }

      setEmployees(employeesResult.data || []);
      setTickets(ticketsResult.data || []);
      setTechnicians(techniciansResult.data || []);
    } catch (err) {
      console.error("Gagal memuat Dashboard:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data Dashboard. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      if (!mounted) return;
      await loadDashboard();
    };

    run();

    return () => {
      mounted = false;
    };
  }, []);

  const today = useMemo(() => new Date(), []);
  const formattedDate = useMemo(() => formatDate(today), [today]);
  const todayString = useMemo(() => getTodayString(), []);

  const activeTickets = useMemo(
    () =>
      tickets.filter(
        (ticket) => !["Done", "Close"].includes(ticket.status)
      ),
    [tickets]
  );

  const todayTicketCount = useMemo(
    () =>
      tickets.filter(
        (ticket) =>
          ticket.created_at &&
          String(ticket.created_at).slice(0, 10) === todayString
      ).length,
    [tickets, todayString]
  );

  const statusCounts = useMemo(() => {
    const result = STATUS_FLOW.reduce((acc, status) => {
      acc[status] = 0;
      return acc;
    }, {});

    tickets.forEach((ticket) => {
      if (Object.prototype.hasOwnProperty.call(result, ticket.status)) {
        result[ticket.status] += 1;
      }
    });

    return result;
  }, [tickets]);

  const priorityCounts = useMemo(() => {
    const result = {
      Low: 0,
      Medium: 0,
      High: 0,
      Critical: 0,
    };

    tickets.forEach((ticket) => {
      if (Object.prototype.hasOwnProperty.call(result, ticket.priority)) {
        result[ticket.priority] += 1;
      }
    });

    return result;
  }, [tickets]);

  const unassignedTickets = useMemo(
    () =>
      activeTickets.filter((ticket) => !ticket.technician_id).length,
    [activeTickets]
  );

  const slaWarningCount = useMemo(
    () =>
      activeTickets.filter(
        (ticket) => getTicketAge(ticket.created_at) >= 3
      ).length,
    [activeTickets]
  );

  const getTechnicianActiveTickets = (technicianId) =>
    activeTickets.filter(
      (ticket) =>
        String(ticket.technician_id) === String(technicianId)
    ).length;

  const technicianDashboardData = useMemo(
    () =>
      technicians.map((technician) => {
        const activeCount = getTechnicianActiveTickets(technician.id);
        const maxTickets = Number(technician.max_active_tickets) || 5;

        return {
          ...technician,
          activeCount,
          maxTickets,
        };
      }),
    [technicians, activeTickets]
  );

  const getTechnicianName = (technicianId) => {
    if (!technicianId) return "Belum ditugaskan";

    const technician = technicians.find(
      (item) => String(item.id) === String(technicianId)
    );

    return technician?.employees?.name || "Teknisi";
  };

  const statCards = [
    {
      title: "Total Pegawai",
      value: employees.length,
      subtitle: "Pegawai aktif terdaftar",
      mark: "PG",
      tone: "blue",
    },
    {
      title: "Total Tiket",
      value: tickets.length,
      subtitle: "Seluruh tiket tercatat",
      mark: "TK",
      tone: "navy",
    },
    {
      title: "Tiket Aktif",
      value: activeTickets.length,
      subtitle: "Masih membutuhkan penanganan",
      mark: "AT",
      tone: "red",
    },
    {
      title: "Tiket Hari Ini",
      value: todayTicketCount,
      subtitle: "Tiket masuk hari ini",
      mark: "TD",
      tone: "orange",
    },
  ];

  return (
    <div className="page dashboard-page">
      <section className="dashboard-page-header">
        <div>
          <span className="dashboard-eyebrow">
            IT HELPDESK / OVERVIEW
          </span>

          <h1>Dashboard</h1>

          <p>
            Pusat monitoring layanan IT Helpdesk PT Bumi Siak Pusako.
            Informasi operasional ditampilkan berdasarkan data sistem.
          </p>
        </div>

        <div className="dashboard-date-card">
          <span className="date-card-label">Tanggal sistem</span>
          <strong>{formattedDate}</strong>
        </div>
      </section>

      {error && (
        <div className="dashboard-alert" role="alert">
          <div className="dashboard-alert-mark">!</div>
          <div>
            <strong>Dashboard tidak dapat dimuat</strong>
            <p>{error}</p>
          </div>
          <button type="button" onClick={loadDashboard}>
            Coba lagi
          </button>
        </div>
      )}

      <section className="dashboard-hero">
        <img
          src={bspHero}
          alt="PT Bumi Siak Pusako"
          className="dashboard-hero-image"
        />
        <div className="dashboard-hero-overlay" />

        <div className="dashboard-hero-content">
          <div className="dashboard-hero-top">
            <span className="dashboard-hero-label">
              PT BUMI SIAK PUSAKO
            </span>

            <span className="dashboard-hero-status">
              <span />
              SYSTEM ONLINE
            </span>
          </div>

          <div className="dashboard-hero-copy">
            <span>INFORMATION TECHNOLOGY</span>
            <h2>IT Helpdesk Portal</h2>
            <p>
              Satu pusat kendali untuk monitoring, pengelolaan,
              dan penyelesaian layanan IT.
            </p>
          </div>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span>RINGKASAN</span>
            <h2>Ringkasan Operasional</h2>
            <p>
              Indikator utama kondisi layanan IT Helpdesk saat ini.
            </p>
          </div>
        </div>

        <div className="dashboard-stat-grid">
          {statCards.map((card) => (
            <article
              className={`dashboard-stat-card ${card.tone}`}
              key={card.title}
            >
              <div className="dashboard-stat-mark">{card.mark}</div>
              <div>
                <span>{card.title}</span>
                <strong>{loading ? "—" : card.value}</strong>
                <small>{card.subtitle}</small>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="dashboard-card">
        <div className="dashboard-card-heading">
          <div>
            <span>TICKETING</span>
            <h2>Status Tiket</h2>
            <p>Distribusi tiket berdasarkan tahapan proses.</p>
          </div>
          <span className="dashboard-live-badge">
            <span />
            LIVE
          </span>
        </div>

        <div className="dashboard-status-grid">
          {STATUS_FLOW.map((status) => {
            const meta = STATUS_META[status];

            return (
              <div
                className={`dashboard-status-item ${meta.tone}`}
                key={status}
              >
                <span className="dashboard-status-mark">{meta.mark}</span>
                <div>
                  <strong>
                    {loading ? "—" : statusCounts[status]}
                  </strong>
                  <span>{meta.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span>MONITORING</span>
            <h2>Monitoring Layanan</h2>
            <p>
              Informasi teknisi, tiket belum ditugaskan, dan perhatian SLA.
            </p>
          </div>
        </div>

        <div className="dashboard-monitoring-grid">
          <article className="dashboard-monitor-card">
            <div className="monitor-mark">TEK</div>
            <div>
              <span>Teknisi Aktif</span>
              <strong>{loading ? "—" : technicians.length}</strong>
              <small>Teknisi aktif terdaftar</small>
            </div>
            <b className="monitor-status success">Aktif</b>
          </article>

          <article className="dashboard-monitor-card">
            <div className="monitor-mark">UN</div>
            <div>
              <span>Belum Ditugaskan</span>
              <strong>{loading ? "—" : unassignedTickets}</strong>
              <small>Tiket tanpa teknisi</small>
            </div>
            <b className="monitor-status warning">Perhatian</b>
          </article>

          <article className="dashboard-monitor-card">
            <div className="monitor-mark">SLA</div>
            <div>
              <span>SLA Perlu Perhatian</span>
              <strong>{loading ? "—" : slaWarningCount}</strong>
              <small>Tiket aktif berusia 3 hari atau lebih</small>
            </div>
            <b className="monitor-status danger">Monitoring</b>
          </article>
        </div>
      </section>

      <div className="dashboard-two-column">
        <section className="dashboard-card">
          <div className="dashboard-card-heading">
            <div>
              <span>TEKNISI</span>
              <h2>Beban Teknisi</h2>
              <p>Kapasitas tiket aktif setiap teknisi.</p>
            </div>
          </div>

          <div className="technician-list">
            {loading ? (
              <div className="dashboard-empty-state">
                <strong>Memuat data teknisi</strong>
                <span>Data terbaru sedang diproses.</span>
              </div>
            ) : technicianDashboardData.length === 0 ? (
              <div className="dashboard-empty-state">
                <strong>Belum ada teknisi</strong>
                <span>Data teknisi aktif belum tersedia.</span>
              </div>
            ) : (
              technicianDashboardData.map((tech) => {
                const loadStatus = getTechnicianLoadStatus(
                  tech.activeCount,
                  tech.maxTickets
                );

                const percentage = Math.min(
                  (tech.activeCount / tech.maxTickets) * 100,
                  100
                );

                const name = tech.employees?.name || "Teknisi";

                return (
                  <div className="technician-row" key={tech.id}>
                    <div className="technician-avatar">
                      {name.charAt(0).toUpperCase()}
                    </div>

                    <div className="technician-info">
                      <strong>{name}</strong>
                      <span>
                        {tech.employees?.jabatan || "Teknisi IT"}
                      </span>
                    </div>

                    <div className="technician-load">
                      <div className="load-number">
                        <strong>{tech.activeCount}</strong>
                        <span>/ {tech.maxTickets}</span>
                      </div>
                      <div className="load-bar">
                        <span
                          className={`load-progress ${loadStatus.tone}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>

                    <span
                      className={`status-pill ${loadStatus.tone}`}
                    >
                      {loadStatus.label}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="dashboard-card">
          <div className="dashboard-card-heading">
            <div>
              <span>ANALYTICS</span>
              <h2>Beban Tiket Teknisi</h2>
              <p>Perbandingan tiket aktif per teknisi.</p>
            </div>
          </div>

          <div className="bar-chart">
            {loading ? (
              <div className="chart-empty-state">Memuat data...</div>
            ) : technicianDashboardData.length === 0 ? (
              <div className="chart-empty-state">
                Belum ada data teknisi.
              </div>
            ) : (
              technicianDashboardData.map((tech) => {
                const height = Math.max(tech.activeCount * 18, 20);
                const chartTone =
                  tech.activeCount >= tech.maxTickets
                    ? "danger"
                    : tech.activeCount >= tech.maxTickets * 0.6
                    ? "warning"
                    : "normal";

                const name = tech.employees?.name || "Teknisi";

                return (
                  <div className="chart-column" key={tech.id}>
                    <strong>{tech.activeCount}</strong>
                    <div className="chart-bar-wrapper">
                      <span
                        className={`chart-bar ${chartTone}`}
                        style={{ height: `${height}px` }}
                      />
                    </div>
                    <small>{name.split(" ")[0]}</small>
                  </div>
                );
              })
            )}
          </div>

          <div className="chart-legend">
            <span>
              <i className="legend-dot normal" />
              Normal
            </span>
            <span>
              <i className="legend-dot warning" />
              Hampir penuh
            </span>
            <span>
              <i className="legend-dot danger" />
              Maksimal
            </span>
          </div>
        </section>
      </div>

      <section className="dashboard-card">
        <div className="dashboard-card-heading">
          <div>
            <span>PRIORITAS</span>
            <h2>Distribusi Prioritas</h2>
            <p>Komposisi tiket berdasarkan tingkat prioritas.</p>
          </div>
        </div>

        <div className="priority-grid">
          {PRIORITY_META.map((item) => {
            const value = priorityCounts[item.key];
            const percentage =
              tickets.length > 0 ? (value / tickets.length) * 100 : 0;

            return (
              <article
                className={`priority-item ${item.tone}`}
                key={item.key}
              >
                <div className="priority-top">
                  <span>{item.label}</span>
                  <strong>{loading ? "—" : value}</strong>
                </div>

                <div className="priority-progress">
                  <span style={{ width: `${percentage}%` }} />
                </div>

                <small>
                  {loading
                    ? "Memuat..."
                    : `${percentage.toFixed(0)}% dari seluruh tiket`}
                </small>
              </article>
            );
          })}
        </div>
      </section>

      <section className="dashboard-card">
        <div className="dashboard-card-heading">
          <div>
            <span>TICKETING</span>
            <h2>Tiket Aktif</h2>
            <p>Tiket yang masih membutuhkan penanganan tim IT.</p>
          </div>

          <span className="dashboard-count-badge">
            {loading ? "—" : `${activeTickets.length} Aktif`}
          </span>
        </div>

        <div className="table-wrapper">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Judul</th>
                <th>Pelapor</th>
                <th>Teknisi</th>
                <th>Status</th>
                <th>Umur</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="table-state">
                    Memuat data tiket...
                  </td>
                </tr>
              ) : activeTickets.length === 0 ? (
                <tr>
                  <td colSpan="6" className="table-state">
                    <strong>Tidak ada tiket aktif</strong>
                    <span>
                      Semua tiket telah ditangani atau ditutup.
                    </span>
                  </td>
                </tr>
              ) : (
                activeTickets.map((ticket) => {
                  const age = getTicketAge(ticket.created_at);
                  const statusMeta = getStatusMeta(ticket.status);
                  const technicianName = getTechnicianName(
                    ticket.technician_id
                  );

                  return (
                    <tr key={ticket.id}>
                      <td>
                        <strong className="code-text">
                          {ticket.code}
                        </strong>
                      </td>

                      <td>
                        <div className="dashboard-ticket-title">
                          <strong>{ticket.title}</strong>
                          {ticket.department && (
                            <span>{ticket.department}</span>
                          )}
                        </div>
                      </td>

                      <td>{ticket.reporter || "-"}</td>

                      <td>
                        <div className="dashboard-technician-cell">
                          <span className="mini-avatar">
                            {ticket.technician_id
                              ? technicianName.charAt(0).toUpperCase()
                              : "-"}
                          </span>
                          <span>{technicianName}</span>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`ticket-status status-${statusMeta.tone}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            age >= 3 ? "age-danger" : "age-normal"
                          }
                        >
                          {age} hari
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="dashboard-card system-summary-card">
        <div className="dashboard-card-heading">
          <div>
            <span>SYSTEM</span>
            <h2>Ringkasan Sistem</h2>
            <p>Kondisi data utama IT Helpdesk saat ini.</p>
          </div>

          <span className="dashboard-system-online">
            <span />
            Sistem aktif
          </span>
        </div>

        <div className="system-summary-grid">
          <div>
            <strong>{employees.length}</strong>
            <span>Pegawai aktif</span>
          </div>

          <div>
            <strong>{technicians.length}</strong>
            <span>Teknisi aktif</span>
          </div>

          <div>
            <strong>{tickets.length}</strong>
            <span>Total tiket</span>
          </div>

          <div>
            <strong>{activeTickets.length}</strong>
            <span>Tiket aktif</span>
          </div>
        </div>
      </section>

      <div className="dashboard-footer-note">
        <span>
          Data dashboard terhubung langsung dengan sistem IT Helpdesk
          PT Bumi Siak Pusako.
        </span>
        <strong>LIVE DATA</strong>
      </div>
    </div>
  );
}

export default Dashboard;
