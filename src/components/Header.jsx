import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";

/*
|--------------------------------------------------------------------------
| KONFIGURASI NOTIFIKASI
|--------------------------------------------------------------------------
*/

const WARNING_AGE_DAYS = 3;
const URGENT_AGE_DAYS = 4;

const NEW_TICKET_HOURS = 24;

const ACTIVE_STATUSES = [
  "Pending",
  "Open",
  "Assigned",
  "Progress",
];

/*
|--------------------------------------------------------------------------
| HEADER
|--------------------------------------------------------------------------
*/

function Header({
  onLogout,
  onNavigate,
}) {
  /*
  |--------------------------------------------------------------------------
  | STATE
  |--------------------------------------------------------------------------
  */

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

  /*
  |--------------------------------------------------------------------------
  | READ NOTIFICATIONS
  |--------------------------------------------------------------------------
  |
  | ID notifikasi yang sudah dibaca disimpan di localStorage.
  |
  */

  const [
    readNotificationIds,
    setReadNotificationIds,
  ] = useState(() => {
    try {
      const saved =
        localStorage.getItem(
          "helpdesk_read_notifications"
        );

      if (!saved) {
        return [];
      }

      const parsed =
        JSON.parse(saved);

      return Array.isArray(parsed)
        ? parsed
        : [];
    } catch {
      return [];
    }
  });

  /*
  |--------------------------------------------------------------------------
  | REF
  |--------------------------------------------------------------------------
  */

  const notificationRef =
    useRef(null);

  /*
  |--------------------------------------------------------------------------
  | HELPER
  |--------------------------------------------------------------------------
  */

  const getAgeInDays = (
    createdAt
  ) => {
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

    const now =
      new Date();

    return Math.max(
      0,
      Math.floor(
        (
          now.getTime() -
          created.getTime()
        ) /
          (1000 * 60 * 60 * 24)
      )
    );
  };

  /*
  |--------------------------------------------------------------------------
  | AGE IN HOURS
  |--------------------------------------------------------------------------
  */

  const getAgeInHours = (
    createdAt
  ) => {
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

    const now =
      new Date();

    return Math.max(
      0,
      (
        now.getTime() -
        created.getTime()
      ) /
        (1000 * 60 * 60)
    );
  };

  /*
  |--------------------------------------------------------------------------
  | FORMAT AGE
  |--------------------------------------------------------------------------
  */

  const formatAge = (
    createdAt
  ) => {
    if (!createdAt) {
      return "-";
    }

    const hours =
      getAgeInHours(
        createdAt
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

    if (days === 1) {
      return "1 hari";
    }

    return `${days} hari`;
  };

  /*
  |--------------------------------------------------------------------------
  | PRIORITY LABEL
  |--------------------------------------------------------------------------
  */

  const getPriorityLabel = (
    priority
  ) => {
    if (!priority) {
      return "";
    }

    return String(
      priority
    ).toUpperCase();
  };

  /*
  |--------------------------------------------------------------------------
  | TECHNICIAN NAME
  |--------------------------------------------------------------------------
  */

  const getTechnicianName = (
    ticket,
    technicians
  ) => {
    if (
      !ticket?.technician_id
    ) {
      return "Belum ditugaskan";
    }

    const technician =
      technicians.find(
        (item) =>
          String(
            item.id
          ) ===
          String(
            ticket.technician_id
          )
      );

    return (
      technician?.employees
        ?.name ||
      "Teknisi tidak ditemukan"
    );
  };

  /*
  |--------------------------------------------------------------------------
  | CREATE NOTIFICATION
  |--------------------------------------------------------------------------
  */

  const createNotification = ({
    ticket,
    technicians,
    type,
    icon,
    title,
    message,
    eventKey,
  }) => {
    const technicianName =
      getTechnicianName(
        ticket,
        technicians
      );

    const ageDays =
      getAgeInDays(
        ticket.created_at
      );

    /*
    |--------------------------------------------------------------------------
    | ID HARUS STABIL
    |--------------------------------------------------------------------------
    |
    | updated_at digunakan supaya ketika tiket berubah,
    | notifikasi event lama dapat dianggap event baru.
    |
    */

    const notificationId =
      [
        ticket.id,
        eventKey,
        ticket.updated_at ||
          ticket.created_at ||
          "",
      ].join("-");

    return {
      id: notificationId,

      ticketId:
        ticket.id,

      ticketCode:
        ticket.code,

      title,

      message,

      type,

      icon,

      technician:
        technicianName,

      age:
        formatAge(
          ticket.created_at
        ),

      ageDays,

      status:
        ticket.status,

      priority:
        ticket.priority,

      eventKey,

      createdAt:
        ticket.created_at,

      updatedAt:
        ticket.updated_at,
    };
  };

  /*
  |--------------------------------------------------------------------------
  | BUILD NOTIFICATIONS
  |--------------------------------------------------------------------------
  */

  const buildNotifications = (
    tickets,
    technicians
  ) => {
    const result = [];

    const now =
      new Date();

    tickets.forEach(
      (ticket) => {
        if (!ticket) {
          return;
        }

        const status =
          ticket.status;

        const ageDays =
          getAgeInDays(
            ticket.created_at
          );

        const ageHours =
          getAgeInHours(
            ticket.created_at
          );

        /*
        |--------------------------------------------------------------------------
        | CLOSE
        |--------------------------------------------------------------------------
        |
        | Tiket Close tidak perlu masuk notifikasi aktif.
        |
        */

        if (
          status === "Close"
        ) {
          return;
        }

        /*
        |--------------------------------------------------------------------------
        | 1. TIKET BARU
        |--------------------------------------------------------------------------
        */

        if (
          ageHours <=
            NEW_TICKET_HOURS &&
          ageHours >= 0
        ) {
          result.push(
            createNotification({
              ticket,
              technicians,

              type: "info",

              icon: "🆕",

              title:
                "Tiket baru masuk",

              message:
                `${ticket.code} baru dibuat dan perlu segera diperiksa.`,

              eventKey:
                "new-ticket",
            })
          );
        }

        /*
        |--------------------------------------------------------------------------
        | 2. BELUM ADA TEKNISI
        |--------------------------------------------------------------------------
        |
        | Pending/Open tanpa teknisi perlu perhatian.
        |
        */

        if (
          [
            "Pending",
            "Open",
          ].includes(
            status
          ) &&
          !ticket.technician_id
        ) {
          result.push(
            createNotification({
              ticket,
              technicians,

              type: "warning",

              icon: "👨‍💻",

              title:
                "Tiket belum memiliki teknisi",

              message:
                `${ticket.code} masih berstatus ${status} dan belum memiliki teknisi yang ditugaskan.`,

              eventKey:
                "unassigned",
            })
          );
        }

        /*
        |--------------------------------------------------------------------------
        | 3. TEKNISI DITUGASKAN
        |--------------------------------------------------------------------------
        */

        if (
          status ===
            "Assigned" &&
          ticket.technician_id
        ) {
          const technicianName =
            getTechnicianName(
              ticket,
              technicians
            );

          result.push(
            createNotification({
              ticket,
              technicians,

              type: "info",

              icon: "👨‍💻",

              title:
                "Teknisi ditugaskan",

              message:
                `${ticket.code} telah ditugaskan kepada ${technicianName}.`,

              eventKey:
                "assigned",
            })
          );
        }

        /*
        |--------------------------------------------------------------------------
        | 4. STATUS PROGRESS
        |--------------------------------------------------------------------------
        */

        if (
          status ===
          "Progress"
        ) {
          result.push(
            createNotification({
              ticket,
              technicians,

              type: "info",

              icon: "⚙️",

              title:
                "Tiket sedang dikerjakan",

              message:
                `${ticket.code} sedang dalam proses penanganan oleh teknisi.`,

              eventKey:
                "progress",
            })
          );
        }

        /*
        |--------------------------------------------------------------------------
        | 5. STATUS DONE
        |--------------------------------------------------------------------------
        */

        if (
          status ===
          "Done"
        ) {
          result.push(
            createNotification({
              ticket,
              technicians,

              type: "success",

              icon: "✅",

              title:
                "Tiket selesai ditangani",

              message:
                `${ticket.code} telah berstatus Done dan menunggu proses penutupan.`,

              eventKey:
                "done",
            })
          );
        }

        /*
        |--------------------------------------------------------------------------
        | 6. WARNING SLA
        |--------------------------------------------------------------------------
        */

        if (
          ACTIVE_STATUSES.includes(
            status
          ) &&
          ageDays >=
            WARNING_AGE_DAYS &&
          ageDays <
            URGENT_AGE_DAYS
        ) {
          result.push(
            createNotification({
              ticket,
              technicians,

              type: "warning",

              icon: "⚠️",

              title:
                "Tiket mendekati batas SLA",

              message:
                `${ticket.code} sudah berjalan ${ageDays} hari dan perlu segera ditindaklanjuti.`,

              eventKey:
                "sla-warning",
            })
          );
        }

        /*
        |--------------------------------------------------------------------------
        | 7. URGENT SLA
        |--------------------------------------------------------------------------
        */

        if (
          ACTIVE_STATUSES.includes(
            status
          ) &&
          ageDays >=
            URGENT_AGE_DAYS
        ) {
          result.push(
            createNotification({
              ticket,
              technicians,

              type: "urgent",

              icon: "🚨",

              title:
                "Tiket melewati batas SLA",

              message:
                `${ticket.code} sudah berumur ${ageDays} hari dan masih berstatus ${status}. Segera ditindaklanjuti.`,

              eventKey:
                "sla-urgent",
            })
          );
        }
      }
    );

    /*
    |--------------------------------------------------------------------------
    | PRIORITAS NOTIFIKASI
    |--------------------------------------------------------------------------
    */

    const priorityOrder = {
      urgent: 1,
      warning: 2,
      info: 3,
      success: 4,
    };

    result.sort(
      (a, b) => {
        const priorityDifference =
          (
            priorityOrder[
              a.type
            ] || 99
          ) -
          (
            priorityOrder[
              b.type
            ] || 99
          );

        if (
          priorityDifference !==
          0
        ) {
          return priorityDifference;
        }

        return (
          b.ageDays -
          a.ageDays
        );
      }
    );

    /*
    |--------------------------------------------------------------------------
    | BATASI AGAR DROPDOWN TIDAK TERLALU PANJANG
    |--------------------------------------------------------------------------
    */

    return result.slice(
      0,
      50
    );
  };

  /*
  |--------------------------------------------------------------------------
  | FETCH NOTIFICATIONS
  |--------------------------------------------------------------------------
  */

  const fetchNotifications =
    async () => {
      setLoadingNotifications(
        true
      );

      setNotificationError(
        ""
      );

      try {
        /*
        |--------------------------------------------------------------------------
        | FETCH TICKETS
        |--------------------------------------------------------------------------
        */

        const {
          data: tickets,
          error:
            ticketError,
        } = await supabase
          .from("tickets")
          .select(`
            id,
            code,
            title,
            technician_id,
            priority,
            status,
            created_at,
            updated_at
          `)
          .order(
            "created_at",
            {
              ascending:
                false,
            }
          );

        if (ticketError) {
          throw ticketError;
        }

        /*
        |--------------------------------------------------------------------------
        | FETCH TECHNICIANS
        |--------------------------------------------------------------------------
        */

        const {
          data: technicians,
          error:
            technicianError,
        } = await supabase
          .from("technicians")
          .select(`
            id,
            employee_id,
            is_active,
            employees (
              id,
              name,
              badge
            )
          `)
          .eq(
            "is_active",
            true
          );

        if (
          technicianError
        ) {
          throw technicianError;
        }

        /*
        |--------------------------------------------------------------------------
        | BUILD
        |--------------------------------------------------------------------------
        */

        const generated =
          buildNotifications(
            tickets || [],
            technicians || []
          );

        setNotifications(
          generated
        );
      } catch (error) {
        console.error(
          "Gagal mengambil notifikasi:",
          error
        );

        setNotificationError(
          error?.message ||
            "Gagal memuat notifikasi."
        );

        setNotifications(
          []
        );
      } finally {
        setLoadingNotifications(
          false
        );
      }
    };

  /*
  |--------------------------------------------------------------------------
  | INITIAL LOAD
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    fetchNotifications();
  }, []);

  /*
  |--------------------------------------------------------------------------
  | REFRESH UMUR TIKET
  |--------------------------------------------------------------------------
  |
  | Setiap 1 menit.
  |
  */

  useEffect(() => {
    const interval =
      setInterval(
        () => {
          fetchNotifications();
        },
        60 * 1000
      );

    return () => {
      clearInterval(
        interval
      );
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | SUPABASE REALTIME
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const channel =
      supabase
        .channel(
          "header-ticket-notifications"
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "tickets",
          },
          () => {
            fetchNotifications();
          }
        )
        .subscribe();

    return () => {
      supabase.removeChannel(
        channel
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
  | SAVE READ NOTIFICATIONS
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    try {
      localStorage.setItem(
        "helpdesk_read_notifications",
        JSON.stringify(
          readNotificationIds
        )
      );
    } catch {
      // Tidak perlu menghentikan aplikasi.
    }
  }, [
    readNotificationIds,
  ]);

  /*
  |--------------------------------------------------------------------------
  | CLEAN OLD READ IDS
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const currentIds =
      notifications.map(
        (notification) =>
          notification.id
      );

    setReadNotificationIds(
      (previous) =>
        previous.filter(
          (id) =>
            currentIds.includes(
              id
            )
        )
    );
  }, [
    notifications,
  ]);

  /*
  |--------------------------------------------------------------------------
  | UNREAD NOTIFICATIONS
  |--------------------------------------------------------------------------
  */

  const unreadNotifications =
    useMemo(() => {
      return notifications.filter(
        (notification) =>
          !readNotificationIds.includes(
            notification.id
          )
      );
    }, [
      notifications,
      readNotificationIds,
    ]);

  const unreadCount =
    unreadNotifications.length;

  /*
  |--------------------------------------------------------------------------
  | NOTIFICATION TYPE COUNT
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
  | CLICK NOTIFICATION
  |--------------------------------------------------------------------------
  */

  const handleNotificationClick =
    (notification) => {
      setReadNotificationIds(
        (previous) => {
          if (
            previous.includes(
              notification.id
            )
          ) {
            return previous;
          }

          return [
            ...previous,
            notification.id,
          ];
        }
      );

      setShowNotifications(
        false
      );

      if (onNavigate) {
        onNavigate(
          "semua-tiket"
        );
      }
    };

  /*
  |--------------------------------------------------------------------------
  | MARK ALL READ
  |--------------------------------------------------------------------------
  */

  const handleMarkAllRead =
    () => {
      setReadNotificationIds(
        notifications.map(
          (notification) =>
            notification.id
        )
      );
    };

  /*
  |--------------------------------------------------------------------------
  | VIEW ALL TICKETS
  |--------------------------------------------------------------------------
  */

  const handleViewAllTickets =
    () => {
      setShowNotifications(
        false
      );

      if (onNavigate) {
        onNavigate(
          "semua-tiket"
        );
      }
    };

  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <header className="top-header">

      {/* =====================================================
          LEFT
      ===================================================== */}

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

      {/* =====================================================
          RIGHT
      ===================================================== */}

      <div className="header-right">

        {/* =================================================
            NOTIFICATION
        ================================================= */}

        <div
          className="notification-wrapper"
          ref={
            notificationRef
          }
        >

          {/* BUTTON */}

          <button
            type="button"
            className={`notification-button ${
              showNotifications
                ? "notification-active"
                : ""
            } ${
              unreadCount >
              0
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

          {/* =================================================
              DROPDOWN
          ================================================= */}

          {showNotifications && (
            <div className="notification-dropdown">

              {/* =================================================
                  HEADER
              ================================================= */}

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
                      handleMarkAllRead
                    }
                  >
                    ✓ Tandai dibaca
                  </button>
                )}

              </div>

              {/* =================================================
                  SUMMARY MINI
              ================================================= */}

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

              {/* =================================================
                  ERROR
              ================================================= */}

              {notificationError && (
                <div className="notification-error">
                  ⚠️{" "}
                  {
                    notificationError
                  }
                </div>
              )}

              {/* =================================================
                  LIST
              ================================================= */}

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
                      kondisi tiket
                      terbaru.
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
                      Tidak ada tiket
                      yang membutuhkan
                      perhatian khusus
                      saat ini.
                    </p>

                  </div>
                ) : (
                  notifications.map(
                    (
                      notification
                    ) => {
                      const isRead =
                        readNotificationIds.includes(
                          notification.id
                        );

                      return (
                        <button
                          type="button"
                          key={
                            notification.id
                          }
                          className={`notification-item ${
                            notification.type
                          } ${
                            isRead
                              ? "read"
                              : "unread"
                          }`}
                          onClick={() =>
                            handleNotificationClick(
                              notification
                            )
                          }
                        >

                          {/* ICON */}

                          <div className="notification-item-icon">
                            {
                              notification.icon
                            }
                          </div>

                          {/* CONTENT */}

                          <div className="notification-item-content">

                            <div className="notification-item-top">

                              <strong>
                                {
                                  notification.title
                                }
                              </strong>

                              <span className="notification-age">
                                {
                                  notification.age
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
                                  notification.technician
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
                                    {
                                      getPriorityLabel(
                                        notification.priority
                                      )
                                    }
                                  </strong>
                                </span>
                              )}

                            </div>

                          </div>

                        </button>
                      );
                    }
                  )
                )}

              </div>

              {/* =================================================
                  FOOTER
              ================================================= */}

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

        {/* =================================================
            USER
        ================================================= */}

        <div className="header-user">

          <div className="header-user-avatar">
            👨‍💻
          </div>

          <div className="header-user-info">

            <strong>
              Administrator
            </strong>

            <span>
              IT Helpdesk
            </span>

          </div>

        </div>

        {/* =================================================
            LOGOUT
        ================================================= */}

        <button
          type="button"
          className="logout-button"
          onClick={
            onLogout
          }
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