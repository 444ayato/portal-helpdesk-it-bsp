import { useEffect, useMemo, useState } from "react";
import StatCard from "../../components/StatCard";
import { supabase } from "../../lib/supabaseClient";
import bspHero from "../../assets/pt bsp.jpeg";

function Dashboard() {
  // ============================================================
  // STATE
  // ============================================================

  const [employees, setEmployees] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ============================================================
  // FETCH EMPLOYEES
  // ============================================================

  const fetchEmployees = async () => {
    const { data, error: fetchError } = await supabase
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
      .order("name", {
        ascending: true,
      });

    if (fetchError) {
      console.error(
        "Gagal mengambil data pegawai:",
        fetchError
      );

      throw new Error(
        `Gagal mengambil data pegawai. ${fetchError.message}`
      );
    }

    setEmployees(data || []);
  };

  // ============================================================
  // FETCH TICKETS
  // ============================================================

  const fetchTickets = async () => {
    const { data, error: fetchError } = await supabase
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
      .order("created_at", {
        ascending: false,
      });

    if (fetchError) {
      console.error(
        "Gagal mengambil data tiket:",
        fetchError
      );

      throw new Error(
        `Gagal mengambil data tiket. ${fetchError.message}`
      );
    }

    setTickets(data || []);
  };

  // ============================================================
  // FETCH TECHNICIANS
  //
  // technician_id pada tickets mengarah ke technicians.id
  // technicians.employee_id mengarah ke employees.id
  // ============================================================

  const fetchTechnicians = async () => {
    const { data, error: fetchError } = await supabase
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
      .order("created_at", {
        ascending: true,
      });

    if (fetchError) {
      console.error(
        "Gagal mengambil data teknisi:",
        fetchError
      );

      throw new Error(
        `Gagal mengambil data teknisi. ${fetchError.message}`
      );
    }

    setTechnicians(data || []);
  };

  // ============================================================
  // LOAD SEMUA DATA
  // ============================================================

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      setLoading(true);
      setError("");

      try {
        await Promise.all([
          fetchEmployees(),
          fetchTickets(),
          fetchTechnicians(),
        ]);
      } catch (err) {
        console.error(
          "Gagal memuat Dashboard:",
          err
        );

        if (mounted) {
          setError(
            err?.message ||
              "Gagal mengambil data Dashboard dari database."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, []);

  // ============================================================
  // TANGGAL DASHBOARD
  // ============================================================

  const today = new Date();

  const formattedDate =
    today.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  // ============================================================
  // HELPER STATUS
  // ============================================================

  const getTechnicianStatus = (
    count,
    maxTickets = 5
  ) => {
    const max = Number(maxTickets) || 5;

    if (count >= max) {
      return {
        text: "Maksimal",
        className: "danger",
      };
    }

    if (count >= max * 0.6) {
      return {
        text: "Hampir penuh",
        className: "warning",
      };
    }

    return {
      text: "Normal",
      className: "success",
    };
  };

  // ============================================================
  // HITUNG UMUR TIKET
  // ============================================================

  const ticketAge = (createdAt) => {
    if (!createdAt) {
      return 0;
    }

    const created = new Date(createdAt);

    if (Number.isNaN(created.getTime())) {
      return 0;
    }

    const now = new Date();

    const diff = Math.floor(
      (now - created) /
        (1000 * 60 * 60 * 24)
    );

    return Math.max(diff, 0);
  };

  // ============================================================
  // NAMA TEKNISI
  // ============================================================

  const getTechnicianName = (
    technicianId
  ) => {
    if (!technicianId) {
      return "Belum ditugaskan";
    }

    const technician =
      technicians.find(
        (item) =>
          String(item.id) ===
          String(technicianId)
      );

    return (
      technician?.employees?.name ||
      "Teknisi"
    );
  };

  // ============================================================
  // TIKET AKTIF
  // ============================================================

  const activeTickets = useMemo(() => {
    return tickets.filter(
      (ticket) =>
        !["Done", "Close"].includes(
          ticket.status
        )
    );
  }, [tickets]);

  // ============================================================
  // TIKET HARI INI
  // ============================================================

  const todayTicketCount = useMemo(() => {
    const year = today.getFullYear();
    const month = String(
      today.getMonth() + 1
    ).padStart(2, "0");
    const day = String(
      today.getDate()
    ).padStart(2, "0");

    const todayString =
      `${year}-${month}-${day}`;

    return tickets.filter((ticket) => {
      if (!ticket.created_at) {
        return false;
      }

      return (
        String(ticket.created_at).slice(
          0,
          10
        ) === todayString
      );
    }).length;
  }, [tickets, today]);

  // ============================================================
  // HITUNG TIKET AKTIF PER TEKNISI
  // ============================================================

  const getTechnicianActiveTickets = (
    technicianId
  ) => {
    return activeTickets.filter(
      (ticket) =>
        String(ticket.technician_id) ===
        String(technicianId)
    ).length;
  };

  // ============================================================
  // DATA TEKNISI UNTUK DASHBOARD
  // ============================================================

  const technicianDashboardData =
    useMemo(() => {
      return technicians.map(
        (technician) => {
          const activeCount =
            getTechnicianActiveTickets(
              technician.id
            );

          const maxTickets =
            Number(
              technician.max_active_tickets
            ) || 5;

          return {
            ...technician,
            activeCount,
            maxTickets,
          };
        }
      );
    }, [
      technicians,
      activeTickets,
    ]);

  // ============================================================
  // TOTAL TIKET BERDASARKAN STATUS
  // ============================================================

  const statusCounts = useMemo(() => {
    const result = {
      Pending: 0,
      Open: 0,
      Assigned: 0,
      Progress: 0,
      Done: 0,
      Close: 0,
    };

    tickets.forEach((ticket) => {
      if (
        Object.prototype.hasOwnProperty.call(
          result,
          ticket.status
        )
      ) {
        result[ticket.status] += 1;
      }
    });

    return result;
  }, [tickets]);

  // ============================================================
  // CARD DASHBOARD
  // ============================================================

  const statCards = [
    {
      icon: "👥",
      title: "Total Pegawai",
      value: employees.length,
      color: "blue",
      subtitle: "Data pegawai aktif",
    },
    {
      icon: "🎫",
      title: "Total Tiket",
      value: tickets.length,
      color: "purple",
      subtitle: "Seluruh tiket",
    },
    {
      icon: "🔧",
      title: "Tiket Aktif",
      value: activeTickets.length,
      color: "red",
      subtitle: "Masih membutuhkan penanganan",
    },
    {
      icon: "📅",
      title: "Tiket Hari Ini",
      value: todayTicketCount,
      color: "orange",
      subtitle: "Tiket masuk hari ini",
    },
  ];

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="page">

      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className="page-heading">
        <div>
          <div className="eyebrow">
            OVERVIEW
          </div>

          <h1>
            Dashboard 👋
          </h1>

          <p>
            Selamat datang di Portal IT Helpdesk
            PT Bumi Siak Pusako.
          </p>
        </div>

        <div className="date-display">
          📅 {formattedDate}
        </div>
      </div>

      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && (
        <div
          className="login-error"
          style={{
            marginBottom: "16px",
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* ======================================================
          HERO
      ====================================================== */}

      <section className="dashboard-hero">
        <img
          src={bspHero}
          alt="PT Bumi Siak Pusako"
          className="dashboard-hero-image"
        />

        <div className="dashboard-hero-overlay"></div>

        <div className="dashboard-hero-content">
          <div className="dashboard-hero-badge">
            IT HELPDESK
          </div>

          <h2>
            Portal Helpdesk IT
          </h2>

          <p>
            Monitoring dan pengelolaan layanan IT
            PT Bumi Siak Pusako
          </p>

          <div className="dashboard-hero-status">
            <span className="hero-status-dot"></span>
            System Online
          </div>
        </div>
      </section>

      {/* ======================================================
          STAT CARD
      ====================================================== */}

      <div className="stat-grid">
        {statCards.map((card) => (
          <StatCard
            key={card.title}
            icon={card.icon}
            title={card.title}
            value={
              loading
                ? "..."
                : card.value
            }
            color={card.color}
            subtitle={card.subtitle}
          />
        ))}
      </div>

      {/* ======================================================
          STATUS TIKET
      ====================================================== */}

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>
              📊 Status Tiket
            </h2>

            <p>
              Ringkasan seluruh tiket berdasarkan status.
            </p>
          </div>

          <span className="live-badge">
            ● LIVE
          </span>
        </div>

        <div className="ticket-summary-grid">

          <div className="ticket-summary-card pending">
            <div className="summary-icon">
              ⏳
            </div>

            <div>
              <strong>
                {loading
                  ? "..."
                  : statusCounts.Pending}
              </strong>

              <span>
                Pending
              </span>
            </div>
          </div>

          <div className="ticket-summary-card open">
            <div className="summary-icon">
              🟢
            </div>

            <div>
              <strong>
                {loading
                  ? "..."
                  : statusCounts.Open}
              </strong>

              <span>
                Open
              </span>
            </div>
          </div>

          <div className="ticket-summary-card assigned">
            <div className="summary-icon">
              👤
            </div>

            <div>
              <strong>
                {loading
                  ? "..."
                  : statusCounts.Assigned}
              </strong>

              <span>
                Assigned
              </span>
            </div>
          </div>

          <div className="ticket-summary-card progress">
            <div className="summary-icon">
              🔧
            </div>

            <div>
              <strong>
                {loading
                  ? "..."
                  : statusCounts.Progress}
              </strong>

              <span>
                Progress
              </span>
            </div>
          </div>

          <div className="ticket-summary-card done">
            <div className="summary-icon">
              ✅
            </div>

            <div>
              <strong>
                {loading
                  ? "..."
                  : statusCounts.Done}
              </strong>

              <span>
                Done
              </span>
            </div>
          </div>

          <div className="ticket-summary-card close">
            <div className="summary-icon">
              🔒
            </div>

            <div>
              <strong>
                {loading
                  ? "..."
                  : statusCounts.Close}
              </strong>

              <span>
                Close
              </span>
            </div>
          </div>

        </div>
      </section>

      {/* ======================================================
          TEKNISI + CHART
      ====================================================== */}

      <div className="dashboard-grid">

        {/* ====================================================
            BEBAN TEKNISI
        ==================================================== */}

        <section className="content-card technician-card">
          <div className="card-heading">
            <div>
              <h2>
                🧑‍🔧 Beban Teknisi
              </h2>

              <p>
                Monitoring tiket aktif setiap teknisi.
              </p>
            </div>

            <span className="live-badge">
              ● LIVE
            </span>
          </div>

          <div className="technician-list">

            {loading ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "30px",
                }}
              >
                Memuat data teknisi...
              </div>
            ) : technicianDashboardData.length ===
              0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "30px",
                }}
              >
                Belum ada data teknisi.
              </div>
            ) : (
              technicianDashboardData.map(
                (tech) => {
                  const status =
                    getTechnicianStatus(
                      tech.activeCount,
                      tech.maxTickets
                    );

                  const percentage =
                    Math.min(
                      (tech.activeCount /
                        tech.maxTickets) *
                        100,
                      100
                    );

                  const name =
                    tech.employees?.name ||
                    "Teknisi";

                  return (
                    <div
                      className="technician-row"
                      key={tech.id}
                    >
                      <div className="technician-avatar">
                        {name
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="technician-info">
                        <strong>
                          {name}
                        </strong>

                        <span>
                          {tech.employees?.jabatan ||
                            "Teknisi IT"}
                        </span>
                      </div>

                      <div className="technician-load">
                        <div className="load-number">
                          {tech.activeCount}/
                          {tech.maxTickets}
                        </div>

                        <div className="load-bar">
                          <div
                            className={`load-progress ${status.className}`}
                            style={{
                              width: `${percentage}%`,
                            }}
                          ></div>
                        </div>
                      </div>

                      <span
                        className={`status-pill ${status.className}`}
                      >
                        {status.text}
                      </span>
                    </div>
                  );
                }
              )
            )}

          </div>
        </section>

        {/* ====================================================
            CHART
        ==================================================== */}

        <section className="content-card chart-card">
          <div className="card-heading">
            <div>
              <h2>
                📈 Beban Tiket Teknisi
              </h2>

              <p>
                Tiket aktif berdasarkan teknisi.
              </p>
            </div>
          </div>

          <div className="bar-chart">

            {loading ? (
              <div
                style={{
                  width: "100%",
                  textAlign: "center",
                  padding: "30px",
                }}
              >
                Memuat chart...
              </div>
            ) : technicianDashboardData.length ===
              0 ? (
              <div
                style={{
                  width: "100%",
                  textAlign: "center",
                  padding: "30px",
                }}
              >
                Belum ada data teknisi.
              </div>
            ) : (
              technicianDashboardData.map(
                (tech) => {
                  const height =
                    Math.max(
                      tech.activeCount * 18,
                      20
                    );

                  const chartClass =
                    tech.activeCount >=
                    tech.maxTickets
                      ? "chart-danger"
                      : tech.activeCount >=
                        tech.maxTickets * 0.6
                      ? "chart-warning"
                      : "chart-normal";

                  const name =
                    tech.employees?.name ||
                    "Teknisi";

                  return (
                    <div
                      className="chart-column"
                      key={tech.id}
                    >
                      <div className="chart-value">
                        {tech.activeCount}
                      </div>

                      <div className="chart-bar-wrapper">
                        <div
                          className={`chart-bar ${chartClass}`}
                          style={{
                            height: `${height}px`,
                          }}
                        ></div>
                      </div>

                      <div className="chart-label">
                        {name.split(" ")[0]}
                      </div>
                    </div>
                  );
                }
              )
            )}

          </div>

          <div className="chart-legend">
            <span>
              <i className="legend-dot normal"></i>
              Normal
            </span>

            <span>
              <i className="legend-dot warning"></i>
              Hampir Penuh
            </span>

            <span>
              <i className="legend-dot danger"></i>
              Maksimal
            </span>
          </div>
        </section>

      </div>

      {/* ======================================================
          TIKET AKTIF
      ====================================================== */}

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>
              🎫 Tiket Aktif
            </h2>

            <p>
              Tiket yang masih membutuhkan penanganan.
            </p>
          </div>

          <span className="count-badge">
            {loading
              ? "..."
              : `${activeTickets.length} Aktif`}
          </span>
        </div>

        <div className="table-wrapper">
          <table>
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
                  <td
                    colSpan="6"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Memuat data tiket...
                  </td>
                </tr>
              ) : activeTickets.length ===
                0 ? (
                <tr>
                  <td
                    colSpan="6"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada tiket aktif.
                  </td>
                </tr>
              ) : (
                activeTickets.map(
                  (ticket) => (
                    <tr
                      key={ticket.id}
                    >
                      <td>
                        <strong className="code-text">
                          {ticket.code}
                        </strong>
                      </td>

                      <td>
                        {ticket.title}
                      </td>

                      <td>
                        {ticket.reporter ||
                          "-"}
                      </td>

                      <td>
                        {getTechnicianName(
                          ticket.technician_id
                        )}
                      </td>

                      <td>
                        <span
                          className={`ticket-status status-${String(
                            ticket.status || ""
                          )
                            .toLowerCase()
                            .replace(
                              /\s+/g,
                              "-"
                            )}`}
                        >
                          {ticket.status ||
                            "-"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            ticketAge(
                              ticket.created_at
                            ) >= 3
                              ? "age-danger"
                              : "age-normal"
                          }
                        >
                          {ticketAge(
                            ticket.created_at
                          )}{" "}
                          hari
                        </span>
                      </td>
                    </tr>
                  )
                )
              )}

            </tbody>
          </table>
        </div>
      </section>

      {/* ======================================================
          RINGKASAN SISTEM
      ====================================================== */}

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>
              🖥️ Ringkasan Sistem
            </h2>

            <p>
              Kondisi data utama IT Helpdesk saat ini.
            </p>
          </div>
        </div>

        <div className="info-list">

          <div>
            <span>👥</span>
            <p>
              <strong>
                {employees.length}
              </strong>{" "}
              pegawai aktif terdaftar di database.
            </p>
          </div>

          <div>
            <span>🔧</span>
            <p>
              <strong>
                {technicians.length}
              </strong>{" "}
              teknisi aktif terdaftar di database.
            </p>
          </div>

          <div>
            <span>🎫</span>
            <p>
              <strong>
                {tickets.length}
              </strong>{" "}
              tiket tercatat di sistem.
            </p>
          </div>

          <div>
            <span>🚨</span>
            <p>
              <strong>
                {activeTickets.length}
              </strong>{" "}
              tiket masih membutuhkan penanganan.
            </p>
          </div>

        </div>
      </section>

    </div>
  );
}

export default Dashboard;