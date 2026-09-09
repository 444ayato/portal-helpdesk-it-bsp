import {
  useEffect,
  useMemo,
  useState,
} from "react";

import StatCard from "../../components/StatCard";
import { supabase } from "../../lib/supabaseClient";
import bspHero from "../../assets/pt bsp.jpeg";
import "./Dashboard.css";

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
    const {
      data,
      error: fetchError,
    } = await supabase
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
        "Gagal mengambil data pegawai dari database."
      );
    }

    setEmployees(data || []);
  };

  // ============================================================
  // FETCH TICKETS
  // ============================================================

  const fetchTickets = async () => {
    const {
      data,
      error: fetchError,
    } = await supabase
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
        "Gagal mengambil data tiket dari database."
      );
    }

    setTickets(data || []);
  };

  // ============================================================
  // FETCH TECHNICIANS
  // ============================================================

  const fetchTechnicians = async () => {
    const {
      data,
      error: fetchError,
    } = await supabase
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
        "Gagal mengambil data teknisi dari database."
      );
    }

    setTechnicians(data || []);
  };

  // ============================================================
  // LOAD DASHBOARD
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
            "Gagal memuat data Dashboard. Silakan coba lagi."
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
  // TANGGAL
  // ============================================================

  const today = useMemo(
    () => new Date(),
    []
  );

  const formattedDate =
    today.toLocaleDateString(
      "id-ID",
      {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );

  const todayString = useMemo(() => {
    const year =
      today.getFullYear();

    const month =
      String(
        today.getMonth() + 1
      ).padStart(2, "0");

    const day =
      String(
        today.getDate()
      ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }, [today]);

  // ============================================================
  // TECHNICIAN STATUS
  // ============================================================

  const getTechnicianStatus = (
    count,
    maxTickets = 5
  ) => {
    const max =
      Number(maxTickets) || 5;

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
  // TICKET AGE
  // ============================================================

  const ticketAge = (createdAt) => {
    if (!createdAt) {
      return 0;
    }

    const created =
      new Date(createdAt);

    if (
      Number.isNaN(
        created.getTime()
      )
    ) {
      return 0;
    }

    const now = new Date();

    const diff =
      Math.floor(
        (now - created) /
          (1000 * 60 * 60 * 24)
      );

    return Math.max(diff, 0);
  };

  // ============================================================
  // TECHNICIAN NAME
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
  // ACTIVE TICKETS
  // ============================================================

  const activeTickets =
    useMemo(() => {
      return tickets.filter(
        (ticket) =>
          ![
            "Done",
            "Close",
          ].includes(
            ticket.status
          )
      );
    }, [tickets]);

  // ============================================================
  // TODAY TICKETS
  // ============================================================

  const todayTicketCount =
    useMemo(() => {
      return tickets.filter(
        (ticket) => {
          if (!ticket.created_at) {
            return false;
          }

          return (
            String(
              ticket.created_at
            ).slice(0, 10) ===
            todayString
          );
        }
      ).length;
    }, [
      tickets,
      todayString,
    ]);

  // ============================================================
  // ACTIVE TICKETS PER TECHNICIAN
  // ============================================================

  const getTechnicianActiveTickets =
    (technicianId) => {
      return activeTickets.filter(
        (ticket) =>
          String(
            ticket.technician_id
          ) ===
          String(
            technicianId
          )
      ).length;
    };

  // ============================================================
  // TECHNICIAN DASHBOARD DATA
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
  // STATUS COUNTS
  // ============================================================

  const statusCounts =
    useMemo(() => {
      const result = {
        Pending: 0,
        Open: 0,
        Assigned: 0,
        Progress: 0,
        Done: 0,
        Close: 0,
      };

      tickets.forEach(
        (ticket) => {
          if (
            Object.prototype.hasOwnProperty.call(
              result,
              ticket.status
            )
          ) {
            result[
              ticket.status
            ] += 1;
          }
        }
      );

      return result;
    }, [tickets]);

  // ============================================================
  // PRIORITY COUNTS
  // ============================================================

  const priorityCounts =
    useMemo(() => {
      const result = {
        Low: 0,
        Medium: 0,
        High: 0,
        Critical: 0,
      };

      tickets.forEach(
        (ticket) => {
          const priority =
            String(
              ticket.priority || ""
            );

          if (
            Object.prototype.hasOwnProperty.call(
              result,
              priority
            )
          ) {
            result[priority] += 1;
          }
        }
      );

      return result;
    }, [tickets]);

  // ============================================================
  // UNASSIGNED
  // ============================================================

  const unassignedTickets =
    useMemo(() => {
      return activeTickets.filter(
        (ticket) =>
          !ticket.technician_id
      ).length;
    }, [activeTickets]);

  // ============================================================
  // SLA WARNING
  // ============================================================

  const slaWarningCount =
    useMemo(() => {
      return activeTickets.filter(
        (ticket) => {
          const age =
            ticketAge(
              ticket.created_at
            );

          return age >= 3;
        }
      ).length;
    }, [activeTickets]);

  // ============================================================
  // STAT CARDS
  // ============================================================

  const statCards = [
    {
      icon: "👥",
      title: "Total Pegawai",
      value: employees.length,
      color: "blue",
      subtitle:
        "Pegawai aktif terdaftar",
    },
    {
      icon: "🎫",
      title: "Total Tiket",
      value: tickets.length,
      color: "purple",
      subtitle:
        "Seluruh tiket tercatat",
    },
    {
      icon: "🔧",
      title: "Tiket Aktif",
      value:
        activeTickets.length,
      color: "red",
      subtitle:
        "Masih membutuhkan penanganan",
    },
    {
      icon: "📅",
      title: "Tiket Hari Ini",
      value:
        todayTicketCount,
      color: "orange",
      subtitle:
        "Tiket masuk hari ini",
    },
  ];

  // ============================================================
  // STATUS DATA
  // ============================================================

  const statusCards = [
    {
      key: "Pending",
      icon: "⏳",
      label: "Pending",
      className: "pending",
    },
    {
      key: "Open",
      icon: "🟢",
      label: "Open",
      className: "open",
    },
    {
      key: "Assigned",
      icon: "👤",
      label: "Assigned",
      className: "assigned",
    },
    {
      key: "Progress",
      icon: "🔧",
      label: "Progress",
      className: "progress",
    },
    {
      key: "Done",
      icon: "✅",
      label: "Done",
      className: "done",
    },
    {
      key: "Close",
      icon: "🔒",
      label: "Close",
      className: "close",
    },
  ];

  // ============================================================
  // PRIORITY DATA
  // ============================================================

  const priorityItems = [
    {
      key: "Low",
      label: "Low",
      className: "low",
    },
    {
      key: "Medium",
      label: "Medium",
      className: "medium",
    },
    {
      key: "High",
      label: "High",
      className: "high",
    },
    {
      key: "Critical",
      label: "Critical",
      className: "critical",
    },
  ];

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="page dashboard-page">

      {/* ======================================================
          PAGE HEADER
      ====================================================== */}

      <div className="dashboard-page-header">

        <div className="dashboard-page-heading">
          <div className="dashboard-eyebrow">
            IT HELPDESK • OVERVIEW
          </div>

          <h1>
            Dashboard
            <span className="dashboard-heading-wave">
              👋
            </span>
          </h1>

          <p>
            Selamat datang di Portal IT Helpdesk
            PT Bumi Siak Pusako. Pantau kondisi
            layanan dan tiket secara real-time.
          </p>
        </div>

        <div className="dashboard-date-card">
          <div className="dashboard-date-icon">
            📅
          </div>

          <div>
            <span>
              Hari ini
            </span>

            <strong>
              {formattedDate}
            </strong>
          </div>
        </div>

      </div>

      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && (
        <div className="dashboard-alert">
          <div className="dashboard-alert-icon">
            ⚠️
          </div>

          <div>
            <strong>
              Dashboard tidak dapat dimuat
            </strong>

            <p>
              {error}
            </p>
          </div>
        </div>
      )}

      {/* ======================================================
          HERO
          Tidak ada KPI di dalam hero agar tidak berserakan.
      ====================================================== */}

      <section className="dashboard-hero">

        <img
          src={bspHero}
          alt="PT Bumi Siak Pusako"
          className="dashboard-hero-image"
        />

        <div className="dashboard-hero-overlay"></div>

        <div className="dashboard-hero-content">

          <div className="dashboard-hero-top">

            <div className="dashboard-hero-badge">
              <span></span>
              IT HELPDESK SYSTEM
            </div>

            <div className="dashboard-hero-live">
              <span></span>
              SYSTEM ONLINE
            </div>

          </div>

          <div className="dashboard-hero-copy">

            <div className="dashboard-hero-kicker">
              PT BUMI SIAK PUSAKO
            </div>

            <h2>
              Portal Helpdesk IT
            </h2>

            <p>
              Satu pusat kendali untuk monitoring,
              pengelolaan, dan penyelesaian layanan
              IT PT Bumi Siak Pusako.
            </p>

          </div>

        </div>
      </section>

      {/* ======================================================
          KPI UTAMA
      ====================================================== */}

      <section className="dashboard-kpi-section">

        <div className="dashboard-section-heading compact-heading">
          <div>
            <span className="dashboard-section-label">
              RINGKASAN
            </span>

            <h2>
              Ringkasan Operasional
            </h2>

            <p>
              Informasi utama kondisi layanan IT Helpdesk saat ini.
            </p>
          </div>
        </div>

        <div className="dashboard-stat-grid">

          {statCards.map(
            (card) => (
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
                subtitle={
                  card.subtitle
                }
              />
            )
          )}

        </div>

      </section>

      {/* ======================================================
          STATUS TIKET
      ====================================================== */}

      <section className="content-card dashboard-status-card">

        <div className="dashboard-card-heading">

          <div className="dashboard-card-title-group">

            <div className="dashboard-section-icon blue">
              📊
            </div>

            <div>
              <span className="dashboard-section-label">
                TICKETING
              </span>

              <h2>
                Status Tiket
              </h2>

              <p>
                Ringkasan seluruh tiket berdasarkan
                tahapan proses penanganan.
              </p>
            </div>

          </div>

          <span className="dashboard-live-badge">
            <span></span>
            LIVE
          </span>

        </div>

        <div className="dashboard-status-grid">

          {statusCards.map(
            (item) => (
              <div
                className={`dashboard-status-item ${item.className}`}
                key={item.key}
              >

                <div className="dashboard-status-icon">
                  {item.icon}
                </div>

                <div className="dashboard-status-info">

                  <strong>
                    {loading
                      ? "..."
                      : statusCounts[
                          item.key
                        ]}
                  </strong>

                  <span>
                    {item.label}
                  </span>

                </div>

              </div>
            )
          )}

        </div>

      </section>

      {/* ======================================================
          MONITORING
      ====================================================== */}

      <section className="dashboard-monitoring-section">

        <div className="dashboard-section-heading">

          <div>
            <span className="dashboard-section-label">
              MONITORING
            </span>

            <h2>
              Monitoring Layanan
            </h2>

            <p>
              Pantau kesiapan teknisi dan tiket yang membutuhkan perhatian.
            </p>
          </div>

        </div>

        <div className="dashboard-monitoring-grid">

          {/* TEKNISI AKTIF */}

          <div className="dashboard-monitor-card">

            <div className="dashboard-monitor-icon blue">
              👨‍💻
            </div>

            <div className="dashboard-monitor-content">

              <span>
                Teknisi Aktif
              </span>

              <strong>
                {loading
                  ? "..."
                  : technicians.length}
              </strong>

              <small>
                Teknisi online
              </small>

            </div>

            <div className="dashboard-monitor-status success">
              <span></span>
              Online
            </div>

          </div>

          {/* BELUM DITUGASKAN */}

          <div className="dashboard-monitor-card">

            <div className="dashboard-monitor-icon orange">
              👤
            </div>

            <div className="dashboard-monitor-content">

              <span>
                Belum Ditugaskan
              </span>

              <strong>
                {loading
                  ? "..."
                  : unassignedTickets}
              </strong>

              <small>
                Tiket tanpa teknisi
              </small>

            </div>

            <div className="dashboard-monitor-status warning">
              <span></span>
              Perlu perhatian
            </div>

          </div>

          {/* SLA */}

          <div className="dashboard-monitor-card">

            <div className="dashboard-monitor-icon red">
              🚨
            </div>

            <div className="dashboard-monitor-content">

              <span>
                SLA Perlu Perhatian
              </span>

              <strong>
                {loading
                  ? "..."
                  : slaWarningCount}
              </strong>

              <small>
                Tiket aktif ≥ 3 hari
              </small>

            </div>

            <div className="dashboard-monitor-status danger">
              <span></span>
              Monitoring
            </div>

          </div>

        </div>

      </section>

      {/* ======================================================
          BEBAN TEKNISI + CHART
      ====================================================== */}

      <div className="dashboard-two-column">

        {/* ====================================================
            BEBAN TEKNISI
        ==================================================== */}

        <section className="content-card technician-card">

          <div className="dashboard-card-heading">

            <div className="dashboard-card-title-group">

              <div className="dashboard-section-icon purple">
                🧑‍🔧
              </div>

              <div>
                <span className="dashboard-section-label">
                  TEKNISI
                </span>

                <h2>
                  Beban Teknisi
                </h2>

                <p>
                  Monitoring kapasitas tiket aktif setiap teknisi.
                </p>
              </div>

            </div>

            <span className="dashboard-live-badge">
              <span></span>
              LIVE
            </span>

          </div>

          <div className="technician-list">

            {loading ? (
              <div className="dashboard-empty-state">
                <div>
                  ⏳
                </div>

                <strong>
                  Memuat data teknisi
                </strong>

                <span>
                  Sedang mengambil data terbaru.
                </span>
              </div>
            ) : technicianDashboardData.length === 0 ? (
              <div className="dashboard-empty-state">
                <div>
                  👨‍💻
                </div>

                <strong>
                  Belum ada teknisi
                </strong>

                <span>
                  Data teknisi aktif belum tersedia.
                </span>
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
                      (
                        tech.activeCount /
                        tech.maxTickets
                      ) * 100,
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
                          <strong>
                            {tech.activeCount}
                          </strong>

                          <span>
                            / {tech.maxTickets}
                          </span>
                        </div>

                        <div className="load-bar">
                          <div
                            className={`load-progress ${status.className}`}
                            style={{
                              width:
                                `${percentage}%`,
                            }}
                          />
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

          <div className="dashboard-card-heading">

            <div className="dashboard-card-title-group">

              <div className="dashboard-section-icon green">
                📈
              </div>

              <div>
                <span className="dashboard-section-label">
                  ANALYTICS
                </span>

                <h2>
                  Beban Tiket Teknisi
                </h2>

                <p>
                  Tiket aktif berdasarkan teknisi.
                </p>
              </div>

            </div>

          </div>

          <div className="bar-chart">

            {loading ? (
              <div className="chart-empty-state">
                Memuat chart...
              </div>
            ) : technicianDashboardData.length === 0 ? (
              <div className="chart-empty-state">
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
                            height:
                              `${height}px`,
                          }}
                        />
                      </div>

                      <div className="chart-label">
                        {
                          name.split(
                            " "
                          )[0]
                        }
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
          PRIORITAS
      ====================================================== */}

      <section className="content-card priority-overview-card">

        <div className="dashboard-card-heading">

          <div className="dashboard-card-title-group">

            <div className="dashboard-section-icon orange">
              🎯
            </div>

            <div>
              <span className="dashboard-section-label">
                PRIORITAS
              </span>

              <h2>
                Distribusi Prioritas
              </h2>

              <p>
                Komposisi tiket berdasarkan tingkat prioritas.
              </p>
            </div>

          </div>

        </div>

        <div className="priority-overview-grid">

          {priorityItems.map(
            (item) => {
              const value =
                priorityCounts[
                  item.key
                ];

              const percentage =
                tickets.length > 0
                  ? (
                      value /
                      tickets.length
                    ) * 100
                  : 0;

              return (
                <div
                  className={`priority-item ${item.className}`}
                  key={item.key}
                >

                  <div className="priority-item-top">

                    <span>
                      {item.label}
                    </span>

                    <strong>
                      {loading
                        ? "..."
                        : value}
                    </strong>

                  </div>

                  <div className="priority-progress">
                    <span
                      style={{
                        width:
                          `${percentage}%`,
                      }}
                    />
                  </div>

                  <small>
                    {loading
                      ? "Memuat..."
                      : `${percentage.toFixed(0)}% dari seluruh tiket`}
                  </small>

                </div>
              );
            }
          )}

        </div>

      </section>

      {/* ======================================================
          TIKET AKTIF
      ====================================================== */}

      <section className="content-card dashboard-active-ticket-card">

        <div className="dashboard-card-heading">

          <div className="dashboard-card-title-group">

            <div className="dashboard-section-icon red">
              🎫
            </div>

            <div>
              <span className="dashboard-section-label">
                TICKETING
              </span>

              <h2>
                Tiket Aktif
              </h2>

              <p>
                Tiket yang masih membutuhkan penanganan tim IT.
              </p>
            </div>

          </div>

          <span className="dashboard-count-badge">
            {loading
              ? "..."
              : `${activeTickets.length} Aktif`}
          </span>

        </div>

        <div className="table-wrapper dashboard-table-wrapper">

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
                    className="table-state"
                  >
                    <div className="table-loading">
                      <span>
                        ⏳
                      </span>

                      Memuat data tiket...
                    </div>
                  </td>
                </tr>
              ) : activeTickets.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="table-state"
                  >
                    <div className="table-empty">

                      <span>
                        🎉
                      </span>

                      <strong>
                        Tidak ada tiket aktif
                      </strong>

                      <small>
                        Semua tiket telah ditangani atau ditutup.
                      </small>

                    </div>
                  </td>
                </tr>
              ) : (
                activeTickets.map(
                  (ticket) => {
                    const age =
                      ticketAge(
                        ticket.created_at
                      );

                    return (
                      <tr
                        key={
                          ticket.id
                        }
                      >

                        <td>
                          <strong className="code-text">
                            {ticket.code}
                          </strong>
                        </td>

                        <td>
                          <div className="dashboard-ticket-title">

                            <strong>
                              {ticket.title}
                            </strong>

                            {ticket.department && (
                              <span>
                                {ticket.department}
                              </span>
                            )}

                          </div>
                        </td>

                        <td>
                          {ticket.reporter ||
                            "-"}
                        </td>

                        <td>
                          <div className="dashboard-technician-cell">

                            <span className="mini-avatar">
                              {ticket.technician_id
                                ? getTechnicianName(
                                    ticket.technician_id
                                  )
                                    .charAt(0)
                                    .toUpperCase()
                                : "?"}
                            </span>

                            <span>
                              {getTechnicianName(
                                ticket.technician_id
                              )}
                            </span>

                          </div>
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
                              age >= 3
                                ? "age-danger"
                                : "age-normal"
                            }
                          >
                            {age} hari
                          </span>
                        </td>

                      </tr>
                    );
                  }
                )
              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* ======================================================
          RINGKASAN SISTEM
      ====================================================== */}

      <section className="content-card system-summary-card">

        <div className="dashboard-card-heading">

          <div className="dashboard-card-title-group">

            <div className="dashboard-section-icon blue">
              🖥️
            </div>

            <div>
              <span className="dashboard-section-label">
                SYSTEM
              </span>

              <h2>
                Ringkasan Sistem
              </h2>

              <p>
                Kondisi data utama IT Helpdesk saat ini.
              </p>
            </div>

          </div>

          <span className="dashboard-system-online">
            <span></span>
            Sistem Aktif
          </span>

        </div>

        <div className="dashboard-info-list">

          <div>
            <span>
              👥
            </span>

            <p>
              <strong>
                {employees.length}
              </strong>{" "}
              pegawai aktif terdaftar di database.
            </p>
          </div>

          <div>
            <span>
              🔧
            </span>

            <p>
              <strong>
                {technicians.length}
              </strong>{" "}
              teknisi aktif terdaftar di database.
            </p>
          </div>

          <div>
            <span>
              🎫
            </span>

            <p>
              <strong>
                {tickets.length}
              </strong>{" "}
              tiket tercatat di sistem.
            </p>
          </div>

          <div>
            <span>
              🚨
            </span>

            <p>
              <strong>
                {activeTickets.length}
              </strong>{" "}
              tiket masih membutuhkan penanganan.
            </p>
          </div>

        </div>

      </section>

      {/* ======================================================
          FOOTER NOTE
      ====================================================== */}

      <div className="dashboard-footer-note">

        <div className="dashboard-footer-note-main">

          <span className="dashboard-footer-icon">
            ✦
          </span>

          <span>
            Data dashboard terhubung langsung dengan
            sistem IT Helpdesk PT Bumi Siak Pusako.
          </span>

        </div>

        <span className="dashboard-footer-online">
          ● LIVE DATA
        </span>

      </div>

    </div>
  );
}

export default Dashboard;