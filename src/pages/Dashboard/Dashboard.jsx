import StatCard from "../../components/StatCard";
import {
  employees,
  secretaries,
  emergencies,
  tickets,
  technicians,
  loginLogs,
} from "../../data/dummyData";

import bspHero from "../../assets/pt bsp.jpeg";

function Dashboard() {
  const activeTickets = tickets.filter(
    (ticket) =>
      !["Done", "Close"].includes(ticket.status)
  );

  const getTechnicianStatus = (count) => {
    if (count >= 5) {
      return {
        text: "Maksimal",
        className: "danger",
      };
    }

    if (count >= 3) {
      return {
        text: "Hampir selesai",
        className: "warning",
      };
    }

    return {
      text: "Normal",
      className: "success",
    };
  };

  const ticketAge = (date) => {
    const created = new Date(date.replace(" ", "T"));

    // Menggunakan tanggal dan waktu sekarang
    const now = new Date();

    const diff = Math.floor(
      (now - created) / (1000 * 60 * 60 * 24)
    );

    return Math.max(diff, 0);
  };

  // =========================================
  // TANGGAL DASHBOARD OTOMATIS
  // =========================================

  const today = new Date();

  const formattedDate = today.toLocaleDateString(
    "id-ID",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

  return (
    <div className="page">

      {/* =========================================
          DASHBOARD HEADER
      ========================================= */}

      <div className="page-heading">
        <div>
          <div className="eyebrow">OVERVIEW</div>

          <h1>Dashboard 👋</h1>

          <p>
            Selamat datang di Portal IT Helpdesk PT Bumi Siak Pusako.
          </p>
        </div>

        <div className="date-display">
          📅 {formattedDate}
        </div>
      </div>


      {/* =========================================
          HERO IMAGE BSP
      ========================================= */}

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


      {/* =========================================
          STAT CARD
      ========================================= */}

      <div className="stat-grid">
        <StatCard
          icon="👥"
          title="Total Pegawai"
          value={employees.length}
          color="blue"
          subtitle="Data pegawai terdaftar"
        />

        <StatCard
          icon="👩‍💼"
          title="Sekretaris"
          value={secretaries.length}
          color="purple"
          subtitle="Data sekretaris"
        />

        <StatCard
          icon="🚨"
          title="Emergency"
          value={emergencies.length}
          color="red"
          subtitle="Kontak emergency"
        />

        <StatCard
          icon="🎫"
          title="Tiket Hari Ini"
          value="3"
          color="orange"
          subtitle="Tiket masuk hari ini"
        />
      </div>


      {/* =========================================
          TECHNICIAN + CHART
      ========================================= */}

      <div className="dashboard-grid">

        {/* =====================================
            BEBAN TEKNISI
        ===================================== */}

        <section className="content-card technician-card">
          <div className="card-heading">
            <div>
              <h2>🧑‍🔧 Beban Teknisi</h2>

              <p>
                Monitoring tiket aktif setiap teknisi
              </p>
            </div>

            <span className="live-badge">
              ● LIVE
            </span>
          </div>

          <div className="technician-list">
            {technicians.map((tech) => {
              const status = getTechnicianStatus(
                tech.activeTickets
              );

              const percentage =
                (tech.activeTickets / 5) * 100;

              return (
                <div
                  className="technician-row"
                  key={tech.id}
                >
                  <div className="technician-avatar">
                    {tech.name.charAt(0)}
                  </div>

                  <div className="technician-info">
                    <strong>{tech.name}</strong>

                    <span>{tech.jabatan}</span>
                  </div>

                  <div className="technician-load">
                    <div className="load-number">
                      {tech.activeTickets}/5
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
            })}
          </div>
        </section>


        {/* =====================================
            CHART
        ===================================== */}

        <section className="content-card chart-card">
          <div className="card-heading">
            <div>
              <h2>📈 Beban Tiket Teknisi</h2>

              <p>
                Tiket aktif berdasarkan teknisi
              </p>
            </div>
          </div>

          <div className="bar-chart">
            {technicians.map((tech) => {
              const height = Math.max(
                tech.activeTickets * 18,
                20
              );

              return (
                <div
                  className="chart-column"
                  key={tech.id}
                >
                  <div className="chart-value">
                    {tech.activeTickets}
                  </div>

                  <div className="chart-bar-wrapper">
                    <div
                      className={`chart-bar ${
                        tech.activeTickets >= 5
                          ? "chart-danger"
                          : tech.activeTickets >= 3
                          ? "chart-warning"
                          : "chart-normal"
                      }`}
                      style={{
                        height: `${height}px`,
                      }}
                    ></div>
                  </div>

                  <div className="chart-label">
                    {tech.name.split(" ")[0]}
                  </div>
                </div>
              );
            })}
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


      {/* =========================================
          TIKET AKTIF
      ========================================= */}

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>🎫 Tiket Aktif</h2>

            <p>
              Tiket yang masih membutuhkan penanganan
            </p>
          </div>

          <span className="count-badge">
            {activeTickets.length} Aktif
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
              {activeTickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td>
                    <strong className="code-text">
                      {ticket.code}
                    </strong>
                  </td>

                  <td>{ticket.title}</td>

                  <td>{ticket.reporter}</td>

                  <td>{ticket.technician}</td>

                  <td>
                    <span
                      className={`ticket-status status-${ticket.status
                        .toLowerCase()
                        .replace(" ", "-")}`}
                    >
                      {ticket.status}
                    </span>
                  </td>

                  <td>
                    <span
                      className={
                        ticketAge(ticket.createdAt) >= 3
                          ? "age-danger"
                          : "age-normal"
                      }
                    >
                      {ticketAge(ticket.createdAt)} hari
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>


      {/* =========================================
          LOG LOGIN
      ========================================= */}

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>🔐 Log Login</h2>

            <p>
              Aktivitas login pengguna sistem
            </p>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>User</th>
                <th>Type</th>
                <th>Status</th>
                <th>Role</th>
                <th>IP Address</th>
              </tr>
            </thead>

            <tbody>
              {loginLogs.map((log) => (
                <tr key={log.id}>
                  <td>{log.time}</td>

                  <td>{log.user}</td>

                  <td>{log.type}</td>

                  <td>
                    <span
                      className={`status-pill ${
                        log.status === "Success"
                          ? "success"
                          : "danger"
                      }`}
                    >
                      {log.status === "Success"
                        ? "✓ Success"
                        : "✕ Failed"}
                    </span>
                  </td>

                  <td>{log.role}</td>

                  <td>
                    <code>{log.ip}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  );
}

export default Dashboard;