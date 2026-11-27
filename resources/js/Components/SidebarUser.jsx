import { useState } from "react";
import { Link, usePage } from "@inertiajs/react";

function SidebarUser({
  currentPage,
  setCurrentPage,
  currentUser,
}) {
  const { url } = usePage();
  const [phonebookOpen, setPhonebookOpen] = useState(true);

  const isItemActive = (path, exact = false) => {
    return exact
      ? (url === path || url === `${path}/`)
      : (url === path || url.startsWith(`${path}/`) || url.startsWith(`${path}?`));
  };

  const displayName =
    currentUser?.full_name ||
    currentUser?.user_metadata?.full_name ||
    currentUser?.name ||
    currentUser?.email ||
    "User";

  return (
    <aside className="user-sidebar">
      <style>{USER_SIDEBAR_STYLES}</style>

      <div className="user-sidebar-brand">
        <div className="user-brand-mark">
          BSP
        </div>

        <div className="user-brand-text">
          <strong>IT Helpdesk</strong>
          <span>User Portal</span>
        </div>
      </div>

      <div className="user-sidebar-profile">
        <div className="user-sidebar-avatar">
          {displayName
            .trim()
            .slice(0, 1)
            .toUpperCase()}
        </div>

        <div className="user-sidebar-profile-text">
          <strong>{displayName}</strong>
          <span>Helpdesk User</span>
        </div>
      </div>

      <nav className="user-sidebar-nav">
        <div className="user-sidebar-section-title">
          UTAMA
        </div>

        <Link
          href="/dashboard"
          className={`user-sidebar-item ${
            isItemActive("/dashboard", true) ? "active" : ""
          }`}
          style={{ textDecoration: "none" }}
        >
          <span className="user-menu-icon">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <rect
                x="3"
                y="3"
                width="7"
                height="7"
                rx="1"
              />
              <rect
                x="14"
                y="3"
                width="7"
                height="7"
                rx="1"
              />
              <rect
                x="3"
                y="14"
                width="7"
                height="7"
                rx="1"
              />
              <rect
                x="14"
                y="14"
                width="7"
                height="7"
                rx="1"
              />
            </svg>
          </span>

          <span>Dashboard</span>
        </Link>

        <Link
          href="/tiket-saya"
          className={`user-sidebar-item ${
            isItemActive("/tiket-saya") ? "active" : ""
          }`}
          style={{ textDecoration: "none" }}
        >
          <span className="user-menu-icon">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H13l-3.5 3v-3H6.5A2.5 2.5 0 0 1 4 14.5z" />
              <path d="M8 7.5h8M8 11h5" />
            </svg>
          </span>

          <span>Tiket Saya</span>
        </Link>

        <Link
          href="/inbox"
          className={`user-sidebar-item ${
            isItemActive("/inbox") ? "active" : ""
          }`}
          style={{ textDecoration: "none" }}
        >
          <span className="user-menu-icon">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9A2.5 2.5 0 0 1 17.5 17H15l-3 3-3-3H6.5A2.5 2.5 0 0 1 4 14.5z" />
              <path d="M8 8h8M8 11.5h5" />
            </svg>
          </span>

          <span>Inbox</span>
        </Link>

        <div className="user-sidebar-section-title phonebook-title">
          PHONEBOOK
        </div>

        <button
          type="button"
          className="user-sidebar-group-button"
          onClick={() =>
            setPhonebookOpen(
              (current) => !current
            )
          }
        >
          <span className="group-left">
            <span className="user-menu-icon">
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M7 3.5h10A2.5 2.5 0 0 1 19.5 6v12A2.5 2.5 0 0 1 17 20.5H7A2.5 2.5 0 0 1 4.5 18V6A2.5 2.5 0 0 1 7 3.5Z" />
                <path d="M8 7.5h8M8 11h8M8 14.5h5" />
              </svg>
            </span>

            <span>Phonebook</span>
          </span>

          <span
            className={
              phonebookOpen
                ? "chevron open"
                : "chevron"
            }
          >
            ›
          </span>
        </button>

        {phonebookOpen && (
          <div className="user-submenu">
            <Link
              href="/phone-in-out"
              className={`user-sidebar-item ${
                isItemActive("/phone-in-out") ? "active" : ""
              }`}
              style={{ textDecoration: "none" }}
            >
              <span>Phone In / Out</span>
            </Link>

            <Link
              href="/log-phone"
              className={`user-sidebar-item ${
                isItemActive("/log-phone") ? "active" : ""
              }`}
              style={{ textDecoration: "none" }}
            >
              <span>Log Telepon</span>
            </Link>

            <Link
              href="/emergency"
              className={`user-sidebar-item ${
                isItemActive("/emergency") ? "active" : ""
              }`}
              style={{ textDecoration: "none" }}
            >
              <span>Emergency</span>
            </Link>
          </div>
        )}
      </nav>

      <div className="user-sidebar-footer">
        <div className="footer-line" />

        <div className="footer-company">
          <strong>PT Bumi Siak Pusako</strong>
          <span>IT Helpdesk System</span>
        </div>
      </div>
    </aside>
  );
}

const USER_SIDEBAR_STYLES = `
  .user-sidebar {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    z-index: 100;
    width: 245px;
    display: flex;
    flex-direction: column;
    background: #ffffff;
    border-right: 1px solid #e5e7eb;
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;
  }

  .user-sidebar-brand {
    height: 72px;
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 0 18px;
    border-bottom: 1px solid #eef0f3;
  }

  .user-brand-mark {
    width: 38px;
    height: 38px;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #0f3d75;
    color: #fff;
    font-size: 11px;
    font-weight: 900;
    letter-spacing: 0.03em;
  }

  .user-brand-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .user-brand-text strong {
    color: #172033;
    font-size: 13px;
  }

  .user-brand-text span {
    color: #8a93a1;
    font-size: 9px;
  }

  .user-sidebar-profile {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 15px 14px 10px;
    padding: 10px;
    border-radius: 9px;
    background: #f8fafc;
  }

  .user-sidebar-avatar {
    flex: 0 0 34px;
    width: 34px;
    height: 34px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: #eff6ff;
    color: #1d4ed8;
    font-size: 11px;
    font-weight: 800;
  }

  .user-sidebar-profile-text {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .user-sidebar-profile-text strong {
    overflow: hidden;
    color: #273142;
    font-size: 11px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .user-sidebar-profile-text span {
    color: #8992a1;
    font-size: 9px;
  }

  .user-sidebar-nav {
    flex: 1;
    overflow-y: auto;
    padding: 8px 10px 16px;
  }

  .user-sidebar-section-title {
    padding: 12px 10px 7px;
    color: #9aa2ae;
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 0.13em;
  }

  .phonebook-title {
    margin-top: 4px;
  }

  .user-sidebar-item,
  .user-sidebar-group-button {
    width: 100%;
    min-height: 38px;
    display: flex;
    align-items: center;
    gap: 9px;
    box-sizing: border-box;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #596273;
    font-size: 11px;
    font-weight: 600;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }

  .user-sidebar-item {
    padding: 0 10px;
    margin-bottom: 2px;
  }

  .user-sidebar-item:hover,
  .user-sidebar-group-button:hover {
    background: #f8fafc;
    color: #273142;
  }

  .user-sidebar-item.active {
    background: #eff6ff;
    color: #1d4ed8;
    font-weight: 700;
  }

  .user-menu-icon {
    width: 18px;
    height: 18px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 18px;
  }

  .user-menu-icon svg {
    width: 15px;
    height: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .user-sidebar-group-button {
    justify-content: space-between;
    padding: 0 10px;
  }

  .group-left {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .chevron {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 17px;
    height: 17px;
    color: #98a1ae;
    font-size: 18px;
    transform: rotate(0deg);
    transition: transform 0.15s ease;
  }

  .chevron.open {
    transform: rotate(90deg);
  }

  .user-submenu {
    margin: 1px 0 5px 27px;
    padding-left: 8px;
    border-left: 1px solid #e5e7eb;
  }

  .user-submenu .user-sidebar-item {
    min-height: 33px;
    margin-bottom: 1px;
    padding-left: 10px;
    font-size: 10px;
    font-weight: 500;
  }

  .user-sidebar-footer {
    padding: 0 16px 16px;
  }

  .footer-line {
    height: 1px;
    margin-bottom: 12px;
    background: #eef0f3;
  }

  .footer-company {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .footer-company strong {
    color: #4b5563;
    font-size: 9px;
  }

  .footer-company span {
    color: #9aa2ae;
    font-size: 8px;
  }

  @media (max-width: 900px) {
    .user-sidebar {
      width: 220px;
    }
  }
`;

export default SidebarUser;
