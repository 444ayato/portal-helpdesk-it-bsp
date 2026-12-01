import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { router } from "@inertiajs/react";

import {
  apiGet,
  apiPatch,
} from "@/Services/api";


const TYPE_META = {
  assigned: {
    type: "info",
    icon: "👨‍💻",
    title: "Tiket ditugaskan",
  },

  transferred: {
    type: "warning",
    icon: "🔄",
    title: "Tiket dipindahkan",
  },

  reminder: {
    type: "warning",
    icon: "⚠️",
    title: "Pengingat tiket",
  },

  done: {
    type: "success",
    icon: "✅",
    title: "Tiket selesai",
  },

  closed: {
    type: "success",
    icon: "🔒",
    title: "Tiket ditutup",
  },

  system: {
    type: "info",
    icon: "ℹ️",
    title: "Notifikasi sistem",
  },
};


function formatAge(createdAt) {
  if (!createdAt) {
    return "-";
  }

  const created =
    new Date(createdAt);

  if (
    Number.isNaN(
      created.getTime()
    )
  ) {
    return "-";
  }

  const hours =
    Math.max(
      0,
      (
        Date.now() -
        created.getTime()
      ) /
        3600000
    );

  if (hours < 1) {
    return "Baru saja";
  }

  if (hours < 24) {
    return `${Math.floor(
      hours
    )} jam`;
  }

  const days =
    Math.floor(
      hours / 24
    );

  return days === 1
    ? "1 hari"
    : `${days} hari`;
}


function isTruthyRead(value) {
  return value === true || value === 1 || value === "1" ||
    String(value || "").toLowerCase() === "true";
}

function getRowsFromResponse(result, resourceName) {
  if (Array.isArray(result)) return result;
  const candidates = [
    result?.[resourceName],
    result?.data,
    result?.data?.[resourceName],
    result?.data?.data,
  ];
  return candidates.find(Array.isArray) || [];
}

function getTicketStatus(ticket) {
  return String(ticket?.status || ticket?.ticket_status || "").trim().toLowerCase();
}

function getTicketAgeInDays(createdAt) {
  if (!createdAt) return 0;
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return 0;
  return Math.floor(Math.max(0, Date.now() - created.getTime()) / 86400000);
}

function getReadStorage() {
  try {
    const value = window.localStorage.getItem("helpdesk-read-ticket-alerts");
    const parsed = value ? JSON.parse(value) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

function saveReadStorage(readIds) {
  try {
    window.localStorage.setItem("helpdesk-read-ticket-alerts", JSON.stringify(Array.from(readIds)));
  } catch {
    // Penyimpanan browser tidak tersedia; notifikasi tetap dapat ditampilkan.
  }
}

function getTechnicianLabel(value) {
  if (!value) return "Belum ditugaskan";

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  if (typeof value === "object") {
    return (
      value.employee_name ||
      value.full_name ||
      value.name ||
      value.employee?.name ||
      value.employee?.full_name ||
      value.employees?.name ||
      value.username ||
      (value.id ? `Teknisi #${value.id}` : "Teknisi ditugaskan")
    );
  }

  return "Belum ditugaskan";
}

function normalizeNotification(item) {
  const rawType = String(item?.type || "system").toLowerCase();
  const meta = TYPE_META[rawType] || TYPE_META.system;
  return {
    id: item.id ?? `server-${item.ticket_id ?? item.created_at ?? "notification"}`,
    ticketId: item.ticket_id || item.ticketId || null,
    ticketCode: item.ticket_code || item.ticketCode || item.code || "-",
    title: item.title || meta.title,
    message: item.message || "Ada pembaruan pada sistem Helpdesk.",
    type: meta.type,
    icon: meta.icon,
    technician: item.technician_name || item.technician || item.assigned_technician?.name || "-",
    status: item.ticket_status || item.status || "",
    priority: item.ticket_priority || item.priority || "",
    createdAt: item.created_at || item.createdAt || null,
    isRead: isTruthyRead(item.is_read ?? item.isRead),
    isSynthetic: false,
  };
}

function createOverdueTicketNotifications(tickets) {
  const readIds = getReadStorage();
  return tickets
    .filter((ticket) => {
      const status = getTicketStatus(ticket);
      const finished = ["done", "close", "closed", "selesai"].includes(status);
      const age = getTicketAgeInDays(ticket?.created_at || ticket?.createdAt);
      return !finished && age >= 3;
    })
    .map((ticket) => {
      const ticketId = ticket.id ?? ticket.ticket_id;
      const id = `ticket-overdue-${ticketId ?? ticket.code ?? ticket.created_at}`;
      const age = getTicketAgeInDays(ticket.created_at || ticket.createdAt);
      return {
        id,
        ticketId,
        ticketCode: ticket.code || ticket.ticket_code || `Tiket #${ticketId ?? "-"}`,
        title: "Tiket perlu segera diselesaikan",
        message: `Tiket sudah berusia ${age} hari dan masih berstatus ${ticket.status || ticket.ticket_status || "aktif"}. Mohon segera ditindaklanjuti.`,
        type: "warning",
        icon: "⚠️",
        technician: ticket.technician_name || ticket.technician?.name ||
          ticket.assigned_technician?.name || ticket.technician ||
          (ticket.technician_id ? "Teknisi ditugaskan" : "Belum ditugaskan"),
        status: ticket.status || ticket.ticket_status || "",
        priority: ticket.priority || ticket.ticket_priority || "",
        createdAt: ticket.created_at || ticket.createdAt || null,
        isRead: readIds.has(id),
        isSynthetic: true,
      };
    });
}

function Header({
  onLogout,
  onNavigate,
  currentUser,
}) {
  const [
    showNotifications,
    setShowNotifications,
  ] = useState(false);

  const [
    notifications,
    setNotifications,
  ] = useState([]);

  const [
    loadingNotifications,
    setLoadingNotifications,
  ] = useState(false);

  const [
    notificationError,
    setNotificationError,
  ] = useState("");

  const [
    showMobileUserDropdown,
    setShowMobileUserDropdown,
  ] = useState(false);

  const notificationRef =
    useRef(null);

  const mobileUserDropdownRef =
    useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        mobileUserDropdownRef.current &&
        !mobileUserDropdownRef.current.contains(event.target)
      ) {
        setShowMobileUserDropdown(false);
      }
    };

    if (showMobileUserDropdown) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [showMobileUserDropdown]);


  /*
  |--------------------------------------------------------------------------
  | LOAD NOTIFICATIONS
  |--------------------------------------------------------------------------
  */
  const loadNotifications = async () => {
    setLoadingNotifications(true);
    setNotificationError("");

    try {
      const [notificationResult, ticketResult] = await Promise.allSettled([
        apiGet("notifications"),
        apiGet("tickets"),
      ]);

      let serverItems = [];
      let tickets = [];
      const errors = [];

      if (notificationResult.status === "fulfilled") {
        const result = notificationResult.value;
        if (result?.success === false) {
          errors.push(result.message || "Notifikasi sistem tidak dapat dimuat.");
        } else {
          serverItems = getRowsFromResponse(result, "notifications");
        }
      } else {
        errors.push("Notifikasi sistem tidak dapat dimuat.");
        console.warn("Gagal mengambil notifikasi sistem:", notificationResult.reason);
      }

      if (ticketResult.status === "fulfilled") {
        const result = ticketResult.value;
        if (result?.success === false) {
          errors.push(result.message || "Data tiket tidak dapat dimuat.");
        } else {
          tickets = getRowsFromResponse(result, "tickets");
        }
      } else {
        errors.push("Data tiket tidak dapat dimuat.");
        console.warn("Gagal mengambil data tiket untuk notifikasi:", ticketResult.reason);
      }

      const mergedItems = [
        ...serverItems.map(normalizeNotification),
        ...createOverdueTicketNotifications(tickets),
      ];

      mergedItems.sort((a, b) => {
        const aTime = new Date(a.createdAt || 0).getTime() || 0;
        const bTime = new Date(b.createdAt || 0).getTime() || 0;
        return bTime - aTime;
      });

      setNotifications(mergedItems);

      if (errors.length === 2) {
        setNotificationError("Data notifikasi dan tiket tidak dapat dimuat. Periksa koneksi API.");
      } else if (errors.length === 1 && tickets.length === 0 && serverItems.length === 0) {
        setNotificationError(errors[0]);
      }
    } catch (error) {
      console.error("Gagal memuat notifikasi:", error);
      setNotificationError(error instanceof Error ? error.message : "Gagal memuat notifikasi.");
    } finally {
      setLoadingNotifications(false);
    }
  };


    /*
  |--------------------------------------------------------------------------
  | INITIAL LOAD + REFRESH
  |--------------------------------------------------------------------------
  */
  useEffect(() => {
    loadNotifications();

    const interval =
      window.setInterval(
        loadNotifications,
        60 * 1000
      );

    return () => {
      window.clearInterval(
        interval
      );
    };
  }, []);


  /*
  |--------------------------------------------------------------------------
  | CLICK OUTSIDE
  |--------------------------------------------------------------------------
  */
  useEffect(() => {
    const handleClickOutside =
      (event) => {
        if (
          notificationRef.current &&
          !notificationRef.current.contains(
            event.target
          )
        ) {
          setShowNotifications(
            false
          );
        }
      };

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);


  /*
  |--------------------------------------------------------------------------
  | UNREAD
  |--------------------------------------------------------------------------
  */
  const unreadNotifications =
    useMemo(
      () =>
        notifications.filter(
          (item) =>
            !item.isRead
        ),
      [notifications]
    );

  const unreadCount =
    unreadNotifications.length;


  /*
  |--------------------------------------------------------------------------
  | SUMMARY
  |--------------------------------------------------------------------------
  */
  const urgentCount =
    notifications.filter(
      (item) =>
        item.type ===
        "urgent"
    ).length;

  const warningCount =
    notifications.filter(
      (item) =>
        item.type ===
        "warning"
    ).length;


  /*
  |--------------------------------------------------------------------------
  | MARK ONE AS READ
  |--------------------------------------------------------------------------
  */
  const markNotificationRead = async (notification) => {
    if (!notification) return;

    setNotifications((previous) =>
      previous.map((item) =>
        String(item.id) === String(notification.id) ? { ...item, isRead: true } : item
      )
    );

    if (notification.isSynthetic) {
      const readIds = getReadStorage();
      readIds.add(String(notification.id));
      saveReadStorage(readIds);
    } else if (notification.id) {
      try {
        await apiPatch("notifications/read", { id: notification.id, is_read: true });
      } catch {
        console.warn("Status baca notifikasi tidak dapat disimpan.");
      }
    }

    setShowNotifications(false);
    if (notification.ticketId) {
      const targetRoute = userRole === "admin" ? "/admin/semua-tiket" : "/tiket-saya";
      if (typeof onNavigate === "function") {
        onNavigate(targetRoute);
      } else {
        router.visit(targetRoute);
      }
    }
  };


    /*
  |--------------------------------------------------------------------------
  | MARK ALL READ
  |--------------------------------------------------------------------------
  */
  const markAllRead = async () => {
    const unreadItems = unreadNotifications;
    if (unreadItems.length === 0) return;

    setNotifications((previous) => previous.map((item) => ({ ...item, isRead: true })));

    const readIds = getReadStorage();
    unreadItems.filter((item) => item.isSynthetic)
      .forEach((item) => readIds.add(String(item.id)));
    saveReadStorage(readIds);

    const serverIds = unreadItems
      .filter((item) => !item.isSynthetic && item.id)
      .map((item) => item.id);

    if (serverIds.length > 0) {
      try {
        await apiPatch("notifications/read", { ids: serverIds, is_read: true });
      } catch {
        console.warn("Status baca semua notifikasi tidak dapat disimpan.");
      }
    }
  };


    /*
  |--------------------------------------------------------------------------
  | VIEW ALL
  |--------------------------------------------------------------------------
  */
  const handleViewAllTickets =
    () => {
      setShowNotifications(
        false
      );

      const targetRoute = userRole === "admin" ? "/admin/semua-tiket" : "/tiket-saya";
      if (typeof onNavigate === "function") {
        onNavigate(targetRoute);
      } else {
        router.visit(targetRoute);
      }
    };


  /*
  |--------------------------------------------------------------------------
  | USER DISPLAY
  |--------------------------------------------------------------------------
  */
  const displayName =
    currentUser?.full_name ||
    currentUser?.username ||
    "Administrator";

  const displayRole =
    String(
      currentUser?.role ||
        "admin"
    ).toLowerCase() ===
    "admin"
      ? "Administrator"
      : currentUser?.jabatan ||
        "IT Helpdesk";


  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */
  return (
    <header className="top-header">
      <style>{`
        @media (max-width: 768px) {
          .top-header {
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 8px !important;
            width: 100% !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
          }

          .top-header .header-left {
            flex: 1 1 auto !important;
            min-width: 0 !important;
            width: auto !important;
            /* Beri ruang di kiri agar logo dan identitas portal tidak
               tertutup tombol hamburger sidebar pada layar mobile. */
            padding-left: 50px !important;
            box-sizing: border-box !important;
          }

          .top-header .header-title-wrapper {
            min-width: 0 !important;
            gap: 8px !important;
          }

          .top-header .header-title-wrapper > div:last-child {
            min-width: 0 !important;
          }

          .top-header .header-title {
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            white-space: nowrap !important;
          }

          .top-header .header-subtitle {
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            white-space: nowrap !important;
          }

          .top-header .header-right {
            display: flex !important;
            flex: 0 0 auto !important;
            align-items: center !important;
            justify-content: flex-end !important;
            gap: 8px !important;
            min-width: 0 !important;
            width: auto !important;
          }

          /* Tampilan profil & logout pada mobile: profil dapat diklik membuka dropdown logout */
          .top-header .header-user-container {
            display: flex !important;
            position: relative !important;
          }

          .top-header .header-user {
            display: flex !important;
            align-items: center !important;
            cursor: pointer !important;
            padding: 4px 6px !important;
            border-radius: 6px !important;
            background: #f8fafc !important;
            border: 1px solid #e2e8f0 !important;
          }

          .top-header .header-user-info {
            display: none !important;
          }

          .top-header .logout-button.desktop-only {
            display: none !important;
          }

          .top-header .notification-wrapper {
            position: relative !important;
            flex: 0 0 auto !important;
          }

          .top-header .notification-dropdown {
            position: absolute !important;
            top: calc(100% + 10px) !important;
            right: 0 !important;
            left: auto !important;
            width: min(340px, calc(100vw - 24px)) !important;
            max-width: calc(100vw - 24px) !important;
            box-sizing: border-box !important;
            z-index: 1500 !important;
          }
        }

        @media (max-width: 380px) {
          .top-header {
            gap: 5px !important;
            padding-left: 10px !important;
            padding-right: 10px !important;
          }

          .top-header .header-title {
            font-size: 13px !important;
          }

          .top-header .header-subtitle {
            font-size: 9px !important;
          }

          .top-header .logout-button {
            min-width: 58px !important;
            min-height: 36px !important;
            padding: 0 7px !important;
            font-size: 11px !important;
          }

          .top-header .notification-button {
            width: 36px !important;
            height: 36px !important;
          }
        }
      `}</style>

      <div className="header-left">

        <div className="header-title-wrapper">

          <div className="header-title-icon">
            🖥️
          </div>

          <div>

            <h1 className="header-title">
              Portal Helpdesk IT
            </h1>

            <p className="header-subtitle">
              PT Bumi Siak Pusako
            </p>

          </div>

        </div>

      </div>


      <div className="header-right">

        <div
          className="notification-wrapper"
          ref={
            notificationRef
          }
        >

          <button
            type="button"
            className={`notification-button ${
              showNotifications
                ? "notification-active"
                : ""
            } ${
              unreadCount > 0
                ? "has-notification"
                : ""
            }`}
            onClick={() =>
              setShowNotifications(
                (previous) =>
                  !previous
              )
            }
            aria-label="Notifikasi"
            aria-expanded={
              showNotifications
            }
            title="Notifikasi"
          >

            <span className="notification-bell">
              🔔
            </span>

            {unreadCount >
              0 && (
              <span className="notification-badge">
                {unreadCount >
                99
                  ? "99+"
                  : unreadCount}
              </span>
            )}

          </button>


          {showNotifications && (
            <div className="notification-dropdown">

              <div className="notification-dropdown-header">

                <div>

                  <h3>
                    🔔 Notifikasi
                  </h3>

                  <p>
                    {loadingNotifications
                      ? "Memeriksa tiket..."
                      : unreadCount >
                        0
                      ? `${unreadCount} notifikasi belum dibaca`
                      : "Semua notifikasi sudah dibaca"}
                  </p>

                </div>

                {unreadCount >
                  0 && (
                  <button
                    type="button"
                    className="mark-read-button"
                    onClick={
                      markAllRead
                    }
                  >
                    ✓ Tandai dibaca
                  </button>
                )}

              </div>


              {!loadingNotifications &&
                notifications.length >
                  0 && (
                  <div className="notification-mini-summary">

                    <span className="notification-mini-total">
                      🔔{" "}
                      {
                        notifications.length
                      }
                    </span>

                    {urgentCount >
                      0 && (
                      <span className="notification-mini-urgent">
                        🚨{" "}
                        {
                          urgentCount
                        }{" "}
                        urgent
                      </span>
                    )}

                    {warningCount >
                      0 && (
                      <span className="notification-mini-warning">
                        ⚠️{" "}
                        {
                          warningCount
                        }{" "}
                        warning
                      </span>
                    )}

                  </div>
                )}


              {notificationError && (
                <div className="notification-error">
                  ⚠️{" "}
                  {
                    notificationError
                  }
                </div>
              )}


              <div className="notification-list">

                {loadingNotifications ? (
                  <div className="notification-empty">

                    <div className="notification-empty-icon">
                      ⏳
                    </div>

                    <h4>
                      Memuat notifikasi
                    </h4>

                    <p>
                      Sedang memeriksa
                      kondisi tiket terbaru.
                    </p>

                  </div>
                ) : notifications.length ===
                  0 ? (
                  <div className="notification-empty">

                    <div className="notification-empty-icon">
                      🎉
                    </div>

                    <h4>
                      Semua aman!
                    </h4>

                    <p>
                      Tidak ada tiket aktif berusia 3 hari atau lebih,
                      dan tidak ada notifikasi sistem baru.
                    </p>

                  </div>
                ) : (
                  notifications.map(
                    (
                      notification
                    ) => (
                      <button
                        type="button"
                        key={
                          notification.id
                        }
                        className={`notification-item ${
                          notification.type
                        } ${
                          notification.isRead
                            ? "read"
                            : "unread"
                        }`}
                        onClick={() =>
                          markNotificationRead(
                            notification
                          )
                        }
                      >

                        <div className="notification-item-icon">
                          {
                            notification.icon
                          }
                        </div>


                        <div className="notification-item-content">

                          <div className="notification-item-top">

                            <strong>
                              {
                                notification.title
                              }
                            </strong>

                            <span className="notification-age">
                              {
                                formatAge(
                                  notification.createdAt
                                )
                              }
                            </span>

                          </div>


                          <p>
                            {
                              notification.message
                            }
                          </p>


                          <div className="notification-item-footer">

                            <span>
                              👨‍💻{" "}
                              {
                                getTechnicianLabel(notification.technician)
                              }
                            </span>

                            <span>
                              🎫{" "}
                              {
                                notification.ticketCode
                              }
                            </span>

                          </div>


                          <div className="notification-item-meta">

                            {notification.status && (
                              <span>
                                Status:{" "}
                                <strong>
                                  {
                                    notification.status
                                  }
                                </strong>
                              </span>
                            )}

                            {notification.priority && (
                              <span>
                                Prioritas:{" "}
                                <strong>
                                  {String(
                                    notification.priority
                                  ).toUpperCase()}
                                </strong>
                              </span>
                            )}

                          </div>

                        </div>

                      </button>
                    )
                  )
                )}

              </div>


              <div className="notification-dropdown-footer">

                <button
                  type="button"
                  onClick={
                    handleViewAllTickets
                  }
                >

                  <span>
                    📋 Lihat Semua Tiket
                  </span>

                  <span>
                    →
                  </span>

                </button>

              </div>

            </div>
          )}

        </div>


        <div className="header-user-container" ref={mobileUserDropdownRef}>
          <div
            className="header-user"
            onClick={() => setShowMobileUserDropdown((prev) => !prev)}
            role="button"
            tabIndex={0}
            title={`${displayName} - Klik untuk menu akun & logout`}
            aria-label="Menu akun pengguna"
          >
            <div className="header-user-avatar">
              👨‍💻
            </div>

            <div className="header-user-info">
              <strong>
                {displayName}
              </strong>

              <span>
                {displayRole}
              </span>
            </div>
          </div>

          {showMobileUserDropdown && (
            <div
              className="mobile-user-dropdown"
              style={{
                position: "absolute",
                top: "calc(100% + 8px)",
                right: 0,
                width: "220px",
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
                padding: "8px",
                zIndex: 1600,
              }}
            >
              <div style={{ padding: "8px 10px", borderBottom: "1px solid #f1f5f9", marginBottom: "4px" }}>
                <strong style={{ display: "block", fontSize: "13px", color: "#0f172a" }}>
                  {displayName}
                </strong>
                <span style={{ display: "block", fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                  {displayRole}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowMobileUserDropdown(false);
                  if (typeof onLogout === "function") {
                    onLogout();
                  } else {
                    router.post("/logout");
                  }
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 10px",
                  border: "none",
                  borderRadius: "6px",
                  background: "#fef2f2",
                  color: "#b91c1c",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <span>↪</span>
                <span>Keluar (Logout)</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className="logout-button desktop-only"
          onClick={() => {
            if (typeof onLogout === "function") {
              onLogout();
            } else {
              router.post("/logout");
            }
          }}
          aria-label="Logout"
          title="Logout"
        >
          <span>
            ↪
          </span>

          <span>
            Logout
          </span>
        </button>

      </div>

    </header>
  );
}

export default Header;