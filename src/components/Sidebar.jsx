import { useState } from "react";

function Sidebar({ currentPage, setCurrentPage }) {
  const [phoneOpen, setPhoneOpen] = useState(true);
  const [ticketOpen, setTicketOpen] = useState(true);

  const menuItem = (id, icon, label) => (
    <button
      className={`sidebar-item ${
        currentPage === id ? "active" : ""
      }`}
      onClick={() => setCurrentPage(id)}
    >
      <span className="menu-icon">{icon}</span>
      <span>{label}</span>
    </button>
  );

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-logos">
          <img src="/src/assets/logo bsp.png" alt="BSP" />
          <img src="/src/assets/logo migas.png" alt="Migas" />
        </div>

        <div className="brand-text">
          <strong>IT HELPDESK</strong>
          <span>PT Bumi Siak Pusako</span>
        </div>
      </div>

      <div className="sidebar-menu">
        <div className="menu-section-title">MENU UTAMA</div>

        {menuItem("dashboard", "📊", "Dashboard")}

        <button
          className={`sidebar-item ${
            currentPage.includes("phone") ||
            ["pegawai", "sekretaris", "emergency"].includes(currentPage)
              ? "parent-active"
              : ""
          }`}
          onClick={() => setPhoneOpen(!phoneOpen)}
        >
          <span className="menu-icon">📞</span>
          <span>Phonebook</span>
          <span className="arrow">{phoneOpen ? "⌃" : "⌄"}</span>
        </button>

        {phoneOpen && (
          <div className="submenu">
            {menuItem("phone-in-out", "☎️", "Phone In / Out")}
            {menuItem("log-phone", "📋", "Log Telepon")}
            {menuItem("pegawai", "👨‍💼", "Pegawai")}
            {menuItem("sekretaris", "👩‍💼", "Sekretaris")}
            {menuItem("emergency", "🚨", "Emergency")}
          </div>
        )}

        <button
          className={`sidebar-item ${
            currentPage.includes("tiket") ||
            currentPage.includes("ticket") ||
            currentPage === "petugas" ||
            currentPage === "inbox" ||
            currentPage === "laporan-tiket"
              ? "parent-active"
              : ""
          }`}
          onClick={() => setTicketOpen(!ticketOpen)}
        >
          <span className="menu-icon">🎫</span>
          <span>Ticketing</span>
          <span className="arrow">{ticketOpen ? "⌃" : "⌄"}</span>
        </button>

        {ticketOpen && (
          <div className="submenu">
            {menuItem("semua-tiket", "🎫", "Semua Tiket")}
            {menuItem("petugas", "🧑‍🔧", "Petugas")}
            {menuItem("log-ticket", "📝", "Log Ticket")}
            {menuItem("laporan-tiket", "📨", "Laporan Tiket")}
            {menuItem("inbox", "📥", "Inbox")}
          </div>
        )}
      </div>

      <div className="sidebar-bottom">
        <div className="system-status">
          <span className="status-dot"></span>
          <div>
            <strong>System Online</strong>
            <small>IT Helpdesk aktif</small>
          </div>
        </div>

        <div className="copyright-sidebar">
          © 2026 BSP IT
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;