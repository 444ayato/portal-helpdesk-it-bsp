import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";

const NOTIFICATION_CLASS = {
  assigned: "assigned",
  transferred: "transferred",
  reminder: "reminder",
  stale: "reminder",
  done: "done",
  closed: "closed",
};

function formatDateTime(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function InboxUser() {
  const [notifications, setNotifications] =
    useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState("all");

  const loadNotifications = async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: {
          user,
        },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user?.id) {
        throw new Error(
          "Sesi login tidak ditemukan."
        );
      }

      const {
        data,
        error: notificationError,
      } = await supabase
        .from("notifications")
        .select(
          `
          id,
          user_id,
          ticket_id,
          type,
          title,
          message,
          is_read,
          created_at
        `
        )
        .eq("user_id", user.id)
        .order("created_at", {
          ascending: false,
        });

      if (notificationError) {
        throw notificationError;
      }

      setNotifications(data || []);
    } catch (loadError) {
      console.error(
        "Inbox User error:",
        loadError
      );

      setError(
        "Notifikasi belum dapat dimuat. Pastikan tabel notifications sudah dibuat di Supabase."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const unreadCount = useMemo(() => {
    return notifications.filter(
      (item) => !item.is_read
    ).length;
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    if (filter === "unread") {
      return notifications.filter(
        (item) => !item.is_read
      );
    }

    if (filter === "read") {
      return notifications.filter(
        (item) => item.is_read
      );
    }

    return notifications;
  }, [notifications, filter]);

  const markAsRead = async (notification) => {
    if (!notification?.id) return;

    if (notification.is_read) return;

    const {
      error: updateError,
    } = await supabase
      .from("notifications")
      .update({
        is_read: true,
      })
      .eq("id", notification.id);

    if (updateError) {
      console.error(
        "Mark notification error:",
        updateError
      );

      setError(
        "Notifikasi tidak dapat diperbarui."
      );

      return;
    }

    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id
          ? {
              ...item,
              is_read: true,
            }
          : item
      )
    );
  };

  const markAllAsRead = async () => {
    const unread = notifications.filter(
      (item) => !item.is_read
    );

    if (unread.length === 0) return;

    const {
      data: {
        user,
      },
    } = await supabase.auth.getUser();

    if (!user?.id) return;

    const {
      error: updateError,
    } = await supabase
      .from("notifications")
      .update({
        is_read: true,
      })
      .eq("user_id", user.id)
      .eq("is_read", false);

    if (updateError) {
      console.error(
        "Mark all notification error:",
        updateError
      );

      setError(
        "Semua notifikasi belum dapat ditandai dibaca."
      );

      return;
    }

    setNotifications((current) =>
      current.map((item) => ({
        ...item,
        is_read: true,
      }))
    );
  };

  if (loading) {
    return (
      <div className="user-inbox-page">
        <style>{USER_INBOX_STYLES}</style>

        <div className="inbox-loading">
          <div className="inbox-spinner" />

          <div>
            <strong>
              Memuat Inbox
            </strong>

            <p>
              Mengambil notifikasi Anda...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="user-inbox-page">
      <style>{USER_INBOX_STYLES}</style>

      <section className="inbox-page-header">
        <div>
          <div className="inbox-eyebrow">
            USER PORTAL
          </div>

          <h1>Inbox</h1>

          <p>
            Informasi penugasan, transfer, reminder,
            dan perubahan status tiket.
          </p>
        </div>

        <div className="unread-summary">
          <span>Belum dibaca</span>
          <strong>{unreadCount}</strong>
        </div>
      </section>

      {error && (
        <div className="inbox-error">
          <strong>Inbox belum tersedia</strong>
          <span>{error}</span>

          <button
            type="button"
            onClick={loadNotifications}
          >
            Coba Lagi
          </button>
        </div>
      )}

      <section className="inbox-panel">
        <div className="inbox-toolbar">
          <div className="inbox-tabs">
            <button
              type="button"
              className={
                filter === "all"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setFilter("all")
              }
            >
              Semua
            </button>

            <button
              type="button"
              className={
                filter === "unread"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setFilter("unread")
              }
            >
              Belum Dibaca
              {unreadCount > 0 && (
                <span className="tab-count">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              className={
                filter === "read"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setFilter("read")
              }
            >
              Sudah Dibaca
            </button>
          </div>

          <button
            type="button"
            className="mark-all-button"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
          >
            Tandai Semua Dibaca
          </button>
        </div>

        {filteredNotifications.length === 0 ? (
          <div className="inbox-empty">
            <div className="inbox-empty-icon">
              N
            </div>

            <strong>
              Tidak ada notifikasi
            </strong>

            <p>
              Notifikasi tiket Anda akan muncul di
              sini.
            </p>
          </div>
        ) : (
          <div className="notification-list">
            {filteredNotifications.map(
              (notification) => {
                const notificationType =
                  String(
                    notification.type ||
                      "assigned"
                  )
                    .trim()
                    .toLowerCase();

                const notificationClass =
                  NOTIFICATION_CLASS[
                    notificationType
                  ] || "assigned";

                return (
                  <article
                    key={notification.id}
                    className={`notification-item ${
                      notification.is_read
                        ? "read"
                        : "unread"
                    }`}
                    onClick={() =>
                      markAsRead(
                        notification
                      )
                    }
                  >
                    <div
                      className={`notification-icon ${notificationClass}`}
                    >
                      {notificationType ===
                        "assigned" &&
                        "A"}

                      {notificationType ===
                        "transferred" &&
                        "T"}

                      {(notificationType ===
                        "reminder" ||
                        notificationType ===
                          "stale") &&
                        "R"}

                      {notificationType ===
                        "done" &&
                        "D"}

                      {notificationType ===
                        "closed" &&
                        "C"}
                    </div>

                    <div className="notification-body">
                      <div className="notification-top">
                        <strong>
                          {notification.title ||
                            "Notifikasi Tiket"}
                        </strong>

                        {!notification.is_read && (
                          <span className="unread-dot" />
                        )}
                      </div>

                      <p>
                        {notification.message ||
                          "Ada perubahan pada tiket Anda."}
                      </p>

                      <div className="notification-meta">
                        <span>
                          {formatDateTime(
                            notification.created_at
                          )}
                        </span>

                        {notification.ticket_id && (
                          <span>
                            Ticket ID tersedia
                          </span>
                        )}
                      </div>
                    </div>

                    {!notification.is_read && (
                      <button
                        type="button"
                        className="read-button"
                        onClick={(event) => {
                          event.stopPropagation();

                          markAsRead(
                            notification
                          );
                        }}
                      >
                        Tandai dibaca
                      </button>
                    )}
                  </article>
                );
              }
            )}
          </div>
        )}
      </section>
    </div>
  );
}

const USER_INBOX_STYLES = `
  .user-inbox-page {
    width: 100%;
    color: #172033;
  }

  .inbox-page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    margin-bottom: 22px;
  }

  .inbox-eyebrow {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.14em;
    color: #2563eb;
    margin-bottom: 7px;
  }

  .inbox-page-header h1 {
    margin: 0;
    color: #152033;
    font-size: 29px;
    font-weight: 800;
  }

  .inbox-page-header p {
    margin: 7px 0 0;
    color: #6b7280;
    font-size: 13px;
  }

  .unread-summary {
    min-width: 110px;
    padding: 12px 16px;
    border: 1px solid #dbeafe;
    border-radius: 10px;
    background: #eff6ff;
    text-align: center;
  }

  .unread-summary span {
    display: block;
    font-size: 10px;
    color: #4b5563;
  }

  .unread-summary strong {
    display: block;
    margin-top: 3px;
    color: #1d4ed8;
    font-size: 23px;
  }

  .inbox-error {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
    padding: 12px 14px;
    border: 1px solid #fecaca;
    border-radius: 9px;
    background: #fef2f2;
    color: #991b1b;
    font-size: 11px;
  }

  .inbox-error strong {
    font-size: 12px;
  }

  .inbox-error span {
    color: #7f1d1d;
  }

  .inbox-error button {
    margin-left: auto;
    height: 30px;
    padding: 0 10px;
    border: 1px solid #fecaca;
    border-radius: 6px;
    background: #fff;
    color: #991b1b;
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
  }

  .inbox-panel {
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    overflow: hidden;
  }

  .inbox-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    padding: 12px 15px;
    border-bottom: 1px solid #eef0f3;
    background: #fafbfc;
  }

  .inbox-tabs {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .inbox-tabs button {
    min-height: 32px;
    padding: 0 10px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #6b7280;
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
  }

  .inbox-tabs button:hover {
    background: #f1f5f9;
  }

  .inbox-tabs button.active {
    background: #eff6ff;
    color: #1d4ed8;
  }

  .tab-count {
    display: inline-flex;
    min-width: 17px;
    height: 17px;
    align-items: center;
    justify-content: center;
    margin-left: 5px;
    padding: 0 3px;
    border-radius: 9px;
    background: #2563eb;
    color: #fff;
    font-size: 9px;
  }

  .mark-all-button {
    height: 32px;
    padding: 0 10px;
    border: 1px solid #d9dee5;
    border-radius: 6px;
    background: #fff;
    color: #4b5563;
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
  }

  .mark-all-button:hover:not(:disabled) {
    background: #f8fafc;
  }

  .mark-all-button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .notification-list {
    width: 100%;
  }

  .notification-item {
    display: flex;
    align-items: flex-start;
    gap: 13px;
    padding: 16px 18px;
    border-bottom: 1px solid #f0f2f4;
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .notification-item:last-child {
    border-bottom: 0;
  }

  .notification-item:hover {
    background: #fafbfc;
  }

  .notification-item.unread {
    background: #f8fbff;
  }

  .notification-icon {
    flex: 0 0 36px;
    width: 36px;
    height: 36px;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 800;
  }

  .notification-icon.assigned {
    background: #eff6ff;
    color: #2563eb;
  }

  .notification-icon.transferred {
    background: #f5f3ff;
    color: #7c3aed;
  }

  .notification-icon.reminder {
    background: #fff7ed;
    color: #c2410c;
  }

  .notification-icon.done {
    background: #ecfdf5;
    color: #047857;
  }

  .notification-icon.closed {
    background: #f1f5f9;
    color: #334155;
  }

  .notification-body {
    min-width: 0;
    flex: 1;
  }

  .notification-top {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .notification-top strong {
    color: #172033;
    font-size: 12px;
  }

  .unread-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #2563eb;
  }

  .notification-body p {
    margin: 5px 0 7px;
    color: #5f6978;
    font-size: 11px;
    line-height: 1.65;
  }

  .notification-meta {
    display: flex;
    align-items: center;
    gap: 12px;
    color: #8b95a3;
    font-size: 9px;
  }

  .read-button {
    align-self: center;
    min-height: 28px;
    padding: 0 8px;
    border: 1px solid #dbeafe;
    border-radius: 6px;
    background: #eff6ff;
    color: #1d4ed8;
    font-size: 9px;
    font-weight: 700;
    cursor: pointer;
  }

  .inbox-empty {
    padding: 60px 20px;
    text-align: center;
  }

  .inbox-empty-icon {
    width: 42px;
    height: 42px;
    margin: 0 auto 11px;
    border-radius: 10px;
    background: #eff6ff;
    color: #2563eb;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
  }

  .inbox-empty strong {
    display: block;
    color: #172033;
    font-size: 13px;
  }

  .inbox-empty p {
    margin: 5px 0 0;
    color: #7b8494;
    font-size: 11px;
  }

  .inbox-loading {
    min-height: 300px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
  }

  .inbox-spinner {
    width: 23px;
    height: 23px;
    border: 3px solid #e5e7eb;
    border-top-color: #2563eb;
    border-radius: 50%;
    animation: inbox-spin 0.8s linear infinite;
  }

  @keyframes inbox-spin {
    to {
      transform: rotate(360deg);
    }
  }

  .inbox-loading strong {
    display: block;
    color: #172033;
    font-size: 13px;
  }

  .inbox-loading p {
    margin: 4px 0 0;
    color: #7b8494;
    font-size: 11px;
  }

  @media (max-width: 700px) {
    .inbox-page-header {
      align-items: flex-start;
      flex-direction: column;
    }

    .unread-summary {
      width: 100%;
      box-sizing: border-box;
    }

    .inbox-toolbar {
      align-items: flex-start;
      flex-direction: column;
    }

    .inbox-tabs {
      width: 100%;
      overflow-x: auto;
    }

    .mark-all-button {
      width: 100%;
    }

    .notification-item {
      flex-wrap: wrap;
    }

    .read-button {
      margin-left: 49px;
    }
  }
`;

export default InboxUser;