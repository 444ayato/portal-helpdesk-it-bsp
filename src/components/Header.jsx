import { useEffect, useRef, useState } from "react";

/*
|--------------------------------------------------------------------------
| DATA NOTIFIKASI SEMENTARA
|--------------------------------------------------------------------------
|
| Nanti data ini bisa diambil dari database.
|
*/

const notificationData = [
  {
    id: 1,
    type: "urgent",
    icon: "🚨",
    title: "Tiket perlu segera ditutup",
    message:
      "TKT-2026-0015 sudah lebih dari 3 hari dan masih belum berstatus Close.",
    technician: "Andi Saputra",
    age: "4 hari",
    ticketCode: "TKT-2026-0015",
  },

  {
    id: 2,
    type: "warning",
    icon: "⚠️",
    title: "Tiket hampir melewati batas",
    message:
      "TKT-2026-0012 sudah berjalan selama 3 hari dan perlu segera ditindaklanjuti.",
    technician: "Budi Santoso",
    age: "3 hari",
    ticketCode: "TKT-2026-0012",
  },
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
  ] = useState(notificationData);


  /*
  |--------------------------------------------------------------------------
  | REF
  |--------------------------------------------------------------------------
  */

  const notificationRef =
    useRef(null);


  /*
  |--------------------------------------------------------------------------
  | CLOSE DROPDOWN WHEN CLICK OUTSIDE
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(
          event.target
        )
      ) {
        setShowNotifications(false);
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
  | NOTIFICATION COUNT
  |--------------------------------------------------------------------------
  */

  const unreadCount =
    notifications.length;


  /*
  |--------------------------------------------------------------------------
  | OPEN NOTIFICATION
  |--------------------------------------------------------------------------
  */

  const handleNotificationClick = (
    notification
  ) => {
    console.log(
      "Membuka tiket:",
      notification.ticketCode
    );

    /*
    | Tutup dropdown
    */

    setShowNotifications(false);


    /*
    | Pindah ke halaman Semua Tiket
    */

    if (onNavigate) {
      onNavigate("semua-tiket");
    }
  };


  /*
  |--------------------------------------------------------------------------
  | MARK ALL READ
  |--------------------------------------------------------------------------
  */

  const handleMarkAllRead = () => {
    setNotifications([]);
  };


  /*
  |--------------------------------------------------------------------------
  | VIEW ALL TICKETS
  |--------------------------------------------------------------------------
  */

  const handleViewAllTickets = () => {
    setShowNotifications(false);

    if (onNavigate) {
      onNavigate("semua-tiket");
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
          ref={notificationRef}
        >

          {/* BUTTON */}

          <button
            type="button"
            className={`notification-button ${
              showNotifications
                ? "notification-active"
                : ""
            }`}
            onClick={() => {
              setShowNotifications(
                (previous) =>
                  !previous
              );
            }}
            aria-label="Notifikasi"
            aria-expanded={
              showNotifications
            }
            title="Notifikasi"
          >

            <span className="notification-bell">
              🔔
            </span>


            {/* BADGE */}

            {unreadCount > 0 && (

              <span className="notification-badge">
                {unreadCount > 9
                  ? "9+"
                  : unreadCount}
              </span>

            )}

          </button>


          {/* =================================================
              DROPDOWN
          ================================================= */}

          {showNotifications && (

            <div className="notification-dropdown">

              {/* ================================
                  DROPDOWN HEADER
              ================================= */}

              <div className="notification-dropdown-header">

                <div>

                  <h3>
                    🔔 Notifikasi
                  </h3>

                  <p>
                    {unreadCount > 0
                      ? `${unreadCount} notifikasi perlu diperhatikan`
                      : "Tidak ada notifikasi baru"}
                  </p>

                </div>


                {/* MARK READ */}

                {unreadCount > 0 && (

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


              {/* ================================
                  NOTIFICATION LIST
              ================================= */}

              <div className="notification-list">

                {notifications.length === 0 ? (

                  <div className="notification-empty">

                    <div className="notification-empty-icon">
                      🎉
                    </div>

                    <h4>
                      Semua aman!
                    </h4>

                    <p>
                      Tidak ada tiket yang
                      membutuhkan perhatian
                      khusus saat ini.
                    </p>

                  </div>

                ) : (

                  notifications.map(
                    (notification) => (

                      <button
                        type="button"
                        key={
                          notification.id
                        }
                        className={`notification-item ${notification.type}`}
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

                        </div>

                      </button>

                    )
                  )

                )}

              </div>


              {/* ================================
                  FOOTER
              ================================= */}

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
          onClick={onLogout}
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