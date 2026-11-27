import { useState } from "react";
import { Link, usePage } from "@inertiajs/react";
const logoBsp = "/images/logo bsp.png";
const logoMigas = "/images/logo migas.png";

function Sidebar({
  currentPage,
  setCurrentPage,
  currentUser,
  userRole,
}) {
  const { url } = usePage();
  const [phoneOpen, setPhoneOpen] = useState(true);
  const [ticketOpen, setTicketOpen] = useState(true);
  const [employeeOpen, setEmployeeOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const DashboardIcon = () => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="7"
        height="7"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect
        x="14"
        y="3"
        width="7"
        height="7"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect
        x="3"
        y="14"
        width="7"
        height="7"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect
        x="14"
        y="14"
        width="7"
        height="7"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );

  const PhoneIcon = () => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M6.6 3.5L9.2 2.8C9.8 2.6 10.4 2.9 10.7 3.4L12 6.2C12.3 6.8 12.2 7.4 11.7 7.8L9.9 9.3C10.8 11.2 12.4 12.8 14.3 13.7L15.8 11.9C16.2 11.4 16.8 11.3 17.4 11.6L20.2 12.9C20.7 13.2 21 13.8 20.8 14.4L20.1 17C19.8 18.2 18.7 19 17.5 18.9C10.7 18.2 5.8 13.3 5.1 6.5C5 5.3 5.8 4.2 6.6 3.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const TicketIcon = () => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M20 13.2V6.8C20 5.8 19.2 5 18.2 5H5.8C4.8 5 4 5.8 4 6.8V13.2C5.1 13.2 6 14.1 6 15.2C6 16.3 5.1 17.2 4 17.2V17.2C4 18.2 4.8 19 5.8 19H18.2C19.2 19 20 18.2 20 17.2V17.2C18.9 17.2 18 16.3 18 15.2C18 14.1 18.9 13.2 20 13.2Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 8.5H15"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M9 12H15"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M9 15.5H12.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );

  const EmployeeIcon = () => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M16 21V19C16 16.7909 14.2091 15 12 15H7C4.79086 15 3 16.7909 3 19V21"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle
        cx="9.5"
        cy="8"
        r="3.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M16 11C17.6569 11 19 9.65685 19 8C19 6.34315 17.6569 5 16 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M21 21V19C21 17.1362 19.7326 15.5689 18 15.1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );

  const ChevronDownIcon = () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M7 10L12 15L17 10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const ChevronUpIcon = () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M7 14L12 9L17 14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const menuItem = (href, icon, label, exact = false) => {
    const isActive = exact
      ? (url === href || url === `${href}/`)
      : (url === href || url.startsWith(`${href}/`) || url.startsWith(`${href}?`));

    return (
      <Link
        href={href}
        className={`sidebar-item ${isActive ? "active" : ""}`}
        onClick={() => setMobileOpen(false)}
        style={{ textDecoration: "none" }}
      >
        {icon ? (
          <span className="menu-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}

        <span>{label}</span>
      </Link>
    );
  };

  const isPhoneSectionActive =
    url.includes("/admin/phone-in-out") ||
    url.includes("/admin/log-phone") ||
    url.includes("/admin/emergency");

  const isTicketSectionActive =
    url.includes("/admin/semua-tiket") ||
    url.includes("/admin/log-tiket") ||
    url.includes("/admin/log-ticket") ||
    url.includes("/admin/laporan") ||
    url.includes("/admin/inbox") ||
    url.includes("/admin/kategori") ||
    url.includes("/admin/kelola-kategori");

  const isEmployeeSectionActive =
    url.includes("/admin/pegawai") ||
    url.includes("/admin/teknisi") ||
    url.includes("/admin/technicians") ||
    url.includes("/admin/sekretaris") ||
    url.includes("/admin/petugas");

  return (
    <>
      <style>{`
        .sidebar-mobile-toggle,
        .sidebar-mobile-close,
        .sidebar-mobile-overlay {
          display: none;
        }

        @media (max-width: 768px) {
          .sidebar-mobile-toggle {
            display: inline-flex;
            position: fixed;
            top: 12px;
            left: 12px;
            z-index: 1201;
            align-items: center;
            justify-content: center;
            width: 44px;
            height: 44px;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            background: #ffffff;
            color: #163b65;
            box-shadow: 0 4px 14px rgba(15, 23, 42, 0.14);
            cursor: pointer;
          }

          .sidebar-mobile-toggle svg {
            width: 23px;
            height: 23px;
          }

          .sidebar-mobile-overlay {
            display: block;
            position: fixed;
            inset: 0;
            z-index: 1198;
            border: 0;
            background: rgba(15, 23, 42, 0.48);
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.22s ease, visibility 0.22s ease;
          }

          .sidebar-mobile-overlay.is-visible {
            opacity: 1;
            visibility: visible;
          }

          aside.sidebar {
            position: fixed !important;
            top: 0 !important;
            bottom: 0 !important;
            left: 0 !important;
            z-index: 1200 !important;
            width: min(290px, 86vw) !important;
            max-width: 86vw;
            height: 100dvh !important;
            max-height: 100dvh;
            overflow-x: hidden !important;
            overflow-y: auto !important;
            transform: translateX(-105%);
            transition: transform 0.24s ease;
            visibility: hidden;
            box-shadow: none;
            box-sizing: border-box;
            padding-bottom: max(16px, env(safe-area-inset-bottom));
          }

          aside.sidebar.sidebar-mobile-open {
            transform: translateX(0);
            visibility: visible;
            box-shadow: 12px 0 32px rgba(15, 23, 42, 0.18);
          }

          .sidebar-mobile-close {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 34px;
            height: 34px;
            flex: 0 0 34px;
            border: 1px solid rgba(100, 116, 139, 0.25);
            border-radius: 9px;
            background: transparent;
            color: inherit;
            cursor: pointer;
          }

          .sidebar-mobile-close svg {
            width: 18px;
            height: 18px;
          }

          .sidebar-brand {
            position: relative;
            padding-right: 42px;
          }

          .sidebar-mobile-close {
            position: absolute;
            top: 10px;
            right: 10px;
          }

          .sidebar-account-copy {
            min-width: 0;
          }

          .sidebar-account-copy strong {
            overflow-wrap: anywhere;
          }

          .sidebar-menu {
            overflow: visible;
          }

          .sidebar-bottom {
            margin-top: 20px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .sidebar-mobile-overlay,
          aside.sidebar {
            transition: none !important;
          }
        }
      `}</style>

      <button
        type="button"
        className="sidebar-mobile-toggle"
        aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((value) => !value)}
      >
        {mobileOpen ? (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 6H20M4 12H20M4 18H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}
      </button>

      <button
        type="button"
        className={`sidebar-mobile-overlay ${mobileOpen ? "is-visible" : ""}`}
        aria-label="Tutup menu navigasi"
        tabIndex={mobileOpen ? 0 : -1}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar ${mobileOpen ? "sidebar-mobile-open" : ""}`}>
      {/* BRAND */}
      <div className="sidebar-brand">
        <div className="brand-logos">
          <img
            src={logoBsp}
            alt="Logo PT Bumi Siak Pusako"
          />

          <img
            src={logoMigas}
            alt="Logo Migas"
          />
        </div>

        <div className="brand-text">
          <strong>IT HELPDESK</strong>
          <span>PT Bumi Siak Pusako</span>
        </div>

        <button
          type="button"
          className="sidebar-mobile-close"
          aria-label="Tutup menu navigasi"
          onClick={() => setMobileOpen(false)}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* ACCOUNT */}
      <div className="sidebar-account">
        <div
          className="sidebar-account-avatar"
          aria-hidden="true"
        >
          {(currentUser?.email || "U")
            .charAt(0)
            .toUpperCase()}
        </div>

        <div className="sidebar-account-copy">
          <strong>
            {currentUser?.email || "User"}
          </strong>

          <span>
            {userRole || "User"}
          </span>
        </div>
      </div>

      {/* MENU */}
      <div className="sidebar-menu">
        <div className="menu-section-title">
          MENU UTAMA
        </div>

        {/* DASHBOARD */}
        {menuItem(
          "/admin/dashboard",
          <DashboardIcon />,
          "Dashboard",
          true
        )}

        {/* PHONEBOOK */}
        <button
          type="button"
          className={`sidebar-item ${
            isPhoneSectionActive
              ? "parent-active"
              : ""
          }`}
          onClick={() =>
            setPhoneOpen((value) => !value)
          }
          aria-expanded={phoneOpen}
          aria-controls="phonebook-submenu"
        >
          <span
            className="menu-icon"
            aria-hidden="true"
          >
            <PhoneIcon />
          </span>

          <span>Phonebook</span>

          <span
            className="arrow"
            aria-hidden="true"
          >
            {phoneOpen ? (
              <ChevronUpIcon />
            ) : (
              <ChevronDownIcon />
            )}
          </span>
        </button>

        {phoneOpen && (
          <div
            id="phonebook-submenu"
            className="submenu"
          >
            {menuItem(
              "/admin/phone-in-out",
              null,
              "Phone In / Out"
            )}

            {menuItem(
              "/admin/log-phone",
              null,
              "Log Telepon"
            )}

            {menuItem(
              "/admin/emergency",
              null,
              "Emergency"
            )}
          </div>
        )}

        {/* TICKETING */}
        <button
          type="button"
          className={`sidebar-item ${
            isTicketSectionActive
              ? "parent-active"
              : ""
          }`}
          onClick={() =>
            setTicketOpen((value) => !value)
          }
          aria-expanded={ticketOpen}
          aria-controls="ticketing-submenu"
        >
          <span
            className="menu-icon"
            aria-hidden="true"
          >
            <TicketIcon />
          </span>

          <span>Ticketing</span>

          <span
            className="arrow"
            aria-hidden="true"
          >
            {ticketOpen ? (
              <ChevronUpIcon />
            ) : (
              <ChevronDownIcon />
            )}
          </span>
        </button>

        {ticketOpen && (
          <div
            id="ticketing-submenu"
            className="submenu"
          >
            {menuItem(
              "/admin/semua-tiket",
              null,
              "Semua Tiket"
            )}

            {menuItem(
              "/admin/log-tiket",
              null,
              "Log Ticket"
            )}

            {menuItem(
              "/admin/laporan",
              null,
              "Laporan Tiket"
            )}

            {menuItem(
              "/admin/inbox",
              null,
              "Inbox"
            )}

            {menuItem(
              "/admin/kategori",
              null,
              "Kelola Kategori"
            )}
          </div>
        )}

        {/* DATA PEGAWAI */}
        <button
          type="button"
          className={`sidebar-item ${
            isEmployeeSectionActive
              ? "parent-active"
              : ""
          }`}
          onClick={() =>
            setEmployeeOpen((value) => !value)
          }
          aria-expanded={employeeOpen}
          aria-controls="employee-submenu"
        >
          <span
            className="menu-icon"
            aria-hidden="true"
          >
            <EmployeeIcon />
          </span>

          <span>Data Pegawai</span>

          <span
            className="arrow"
            aria-hidden="true"
          >
            {employeeOpen ? (
              <ChevronUpIcon />
            ) : (
              <ChevronDownIcon />
            )}
          </span>
        </button>

        {employeeOpen && (
          <div
            id="employee-submenu"
            className="submenu"
          >
            {menuItem(
              "/admin/pegawai",
              null,
              "Pegawai"
            )}

            {menuItem(
              "/admin/teknisi",
              null,
              "Teknisi"
            )}

            {menuItem(
              "/admin/sekretaris",
              null,
              "Sekretaris"
            )}

            {menuItem(
              "/admin/petugas",
              null,
              "Petugas"
            )}
          </div>
        )}
      </div>

      {/* BOTTOM STATUS */}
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
    </>
  );
}

export default Sidebar;