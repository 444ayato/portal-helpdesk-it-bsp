import { useState } from "react";
import logoBsp from "../assets/logo bsp.png";
import logoMigas from "../assets/logo migas.png";

function Sidebar({
  currentPage,
  setCurrentPage,
  currentUser,
  userRole,
}) {
  const [phoneOpen, setPhoneOpen] =
    useState(true);

  const [ticketOpen, setTicketOpen] =
    useState(true);

  const isAdmin =
    userRole === "admin";

  const menuItem = (
    id,
    icon,
    label
  ) => (
    <button
      type="button"
      className={`sidebar-item ${
        currentPage === id
          ? "active"
          : ""
      }`}
      onClick={() =>
        setCurrentPage(id)
      }
    >
      <span className="menu-icon">
        {icon}
      </span>

      <span>
        {label}
      </span>
    </button>
  );

  return (
    <aside className="sidebar">

      <div className="sidebar-brand">

        <div className="brand-logos">

          <img
            src={logoBsp}
            alt="BSP"
          />

          <img
            src={logoMigas}
            alt="Migas"
          />

        </div>

        <div className="brand-text">

          <strong>
            IT HELPDESK
          </strong>

          <span>
            PT Bumi Siak Pusako
          </span>

        </div>

      </div>

      <div
        style={{
          padding: "12px 16px",
          margin: "0 10px 10px",
          borderRadius: "10px",
          background:
            "rgba(255, 255, 255, 0.06)",
          fontSize: "12px",
        }}
      >

        <div
          style={{
            fontWeight: "600",
            marginBottom: "4px",
            overflowWrap:
              "anywhere",
          }}
        >
          {currentUser?.email ||
            "User"}
        </div>

        <div
          style={{
            opacity: 0.7,
            textTransform:
              "capitalize",
          }}
        >
          Role:{" "}
          {userRole ||
            "unknown"}
        </div>

      </div>

      <div className="sidebar-menu">

        <div className="menu-section-title">
          MENU UTAMA
        </div>

        {menuItem(
          "dashboard",
          "📊",
          "Dashboard"
        )}

        <button
          type="button"
          className={`sidebar-item ${
            currentPage.includes(
              "phone"
            ) ||
            [
              "pegawai",
              "sekretaris",
              "emergency",
            ].includes(
              currentPage
            )
              ? "parent-active"
              : ""
          }`}
          onClick={() =>
            setPhoneOpen(
              (value) =>
                !value
            )
          }
          aria-expanded={
            phoneOpen
          }
        >

          <span className="menu-icon">
            📞
          </span>

          <span>
            Phonebook
          </span>

          <span className="arrow">
            {phoneOpen
              ? "⌃"
              : "⌄"}
          </span>

        </button>

        {phoneOpen && (
          <div className="submenu">

            {menuItem(
              "phone-in-out",
              "☎️",
              "Phone In / Out"
            )}

            {menuItem(
              "log-phone",
              "📋",
              "Log Telepon"
            )}

            {menuItem(
              "pegawai",
              "👨‍💼",
              "Pegawai"
            )}

            {menuItem(
              "sekretaris",
              "👩‍💼",
              "Sekretaris"
            )}

            {menuItem(
              "emergency",
              "🚨",
              "Emergency"
            )}

          </div>
        )}

        <button
          type="button"
          className={`sidebar-item ${
            currentPage.includes(
              "tiket"
            ) ||
            currentPage.includes(
              "ticket"
            ) ||
            [
              "petugas",
              "inbox",
              "laporan-tiket",
            ].includes(
              currentPage
            )
              ? "parent-active"
              : ""
          }`}
          onClick={() =>
            setTicketOpen(
              (value) =>
                !value
            )
          }
          aria-expanded={
            ticketOpen
          }
        >

          <span className="menu-icon">
            🎫
          </span>

          <span>
            Ticketing
          </span>

          <span className="arrow">
            {ticketOpen
              ? "⌃"
              : "⌄"}
          </span>

        </button>

        {ticketOpen && (
          <div className="submenu">

            {menuItem(
              "semua-tiket",
              "🎫",
              "Semua Tiket"
            )}

            {menuItem(
              "petugas",
              "🧑‍🔧",
              "Petugas"
            )}

            {menuItem(
              "log-ticket",
              "📝",
              "Log Ticket"
            )}

            {menuItem(
              "laporan-tiket",
              "📨",
              "Laporan Tiket"
            )}

            {menuItem(
              "inbox",
              "📥",
              "Inbox"
            )}

          </div>
        )}

        {isAdmin && (
          <>
            <div
              className="menu-section-title"
              style={{
                marginTop: "20px",
              }}
            >
              ADMINISTRATOR
            </div>

            {menuItem(
              "admin-technicians",
              "🧑‍🔧",
              "Kelola Teknisi"
            )}
          </>
        )}

      </div>

      <div className="sidebar-bottom">

        <div className="system-status">

          <span className="status-dot"></span>

          <div>

            <strong>
              System Online
            </strong>

            <small>
              IT Helpdesk aktif
            </small>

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