import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { router } from "@inertiajs/react";

import { apiGet } from "@/Services/api";

/* ============================================================
   KONSTANTA
============================================================ */

const READ_STORAGE_KEY = "ticketing_inbox_read_ids";

const ACTIONABLE_STATUS = ["Open", "Assigned", "Progress", "Done"];

/* ============================================================
   ICON
============================================================ */

function BellIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M18 8C18 4.686 15.314 2 12 2C8.686 2 6 4.686 6 8C6 14 3.5 14 3.5 17H20.5C20.5 14 18 14 18 8Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 20C10.1 21.2 10.9 22 12 22C13.1 22 13.9 21.2 14.5 20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function EyeIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M2.5 12C2.5 12 6 5.5 12 5.5C18 5.5 21.5 12 21.5 12C21.5 12 18 18.5 12 18.5C6 18.5 2.5 12 2.5 12Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function CheckIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12.5L9.2 16.5L19 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function ArrowRightIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12H19M13 6L19 12L13 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RefreshIcon({ size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 11C19.5 7.1 16.2 4 12 4C7.6 4 4 7.6 4 12C4 16.4 7.6 20 12 20C15.2 20 18 18.1 19.3 15.4M20 5V11H14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ============================================================
   HELPER
============================================================ */

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getActionLabel(action) {
  switch (String(action || "").toUpperCase()) {
    case "CREATE":
      return "Tiket dibuat";
    case "STATUS_CHANGE":
      return "Perubahan status";
    case "TECHNICIAN_CHANGE":
      return "Perubahan teknisi";
    case "UPDATE":
      return "Tiket diperbarui";
    case "DELETE":
      return "Tiket dihapus";
    default:
      return action || "Aktivitas tiket";
  }
}

function getActionClass(action) {
  switch (String(action || "").toUpperCase()) {
    case "CREATE":
      return "create";
    case "STATUS_CHANGE":
      return "status";
    case "TECHNICIAN_CHANGE":
      return "technician";
    default:
      return "default";
  }
}

function isActionableLog(log) {
  if (!log) return false;

  const action = String(log.action || "").toUpperCase();
  if (action === "CREATE" || action === "TECHNICIAN_CHANGE") return true;

  return action === "STATUS_CHANGE" && ACTIONABLE_STATUS.includes(log.new_status);
}

function getNotificationMessage(log) {
  if (!log) return "Terdapat aktivitas baru pada tiket.";

  const action = String(log.action || "").toUpperCase();
  if (action === "CREATE") {
    return "Tiket baru telah dibuat dan masuk ke sistem helpdesk.";
  }
  if (action === "TECHNICIAN_CHANGE") {
    return "Teknisi pada tiket mengalami perubahan penugasan.";
  }
  if (action === "STATUS_CHANGE") {
    if (log.old_status && log.new_status) {
      return `Status tiket berubah dari ${log.old_status} menjadi ${log.new_status}.`;
    }
    return `Status tiket sekarang ${log.new_status || "-"}.`;
  }
  return "Terdapat aktivitas baru pada tiket.";
}

function getStatusClass(status) {
  return String(status || "").toLowerCase().replace(/\s+/g, "-");
}

function readStoredIds() {
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredIds(ids) {
  try {
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Abaikan jika localStorage tidak tersedia.
  }
}

function getTicketTechnician(ticket) {
  return (
    ticket?.technician?.employee?.name ||
    ticket?.technician?.employee_name ||
    ticket?.technician_name ||
    ""
  );
}

/* ============================================================
   COMPONENT
============================================================ */

function Inbox({ setCurrentPage }) {
  const [tickets, setTickets] = useState([]);
  const [readIds, setReadIds] = useState(() => readStoredIds());
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  /* ==========================================================
     LOAD TICKETS + LOGS FROM LARAVEL
     GET /api/tickets mengembalikan tickets bersama relasi logs.
  ========================================================== */

  const loadInbox = useCallback(async ({ silent = false } = {}) => {
    setError("");
    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      const response = await apiGet("tickets");

      if (response?.success === false) {
        throw new Error(response?.message || "Gagal memuat data tiket.");
      }

      const rows = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : [];

      setTickets(rows);
    } catch (loadError) {
      console.error("Gagal memuat Inbox dari Laravel:", loadError);
      setTickets([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Data Inbox tidak dapat dimuat. Periksa koneksi API Laravel dan sesi login."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadInbox();
  }, [loadInbox]);

  /* ==========================================================
     BUILD INBOX NOTIFICATIONS FROM TICKET LOGS
     Tampilkan satu aktivitas terbaru yang actionable per tiket.
  ========================================================== */

  const notifications = useMemo(() => {
    const allLogs = [];

    for (const ticket of tickets) {
      const ticketLogs = Array.isArray(ticket?.logs) ? ticket.logs : [];

      for (const log of ticketLogs) {
        allLogs.push({
          ...log,
          ticket_id: log.ticket_id || ticket.id,
          tickets: ticket,
        });
      }
    }

    allLogs.sort((a, b) => {
      const aTime = new Date(a.created_at || 0).getTime();
      const bTime = new Date(b.created_at || 0).getTime();
      return bTime - aTime;
    });

    const seenTickets = new Set();
    const result = [];

    for (const log of allLogs) {
      if (!isActionableLog(log)) continue;

      const ticketId = log.ticket_id || log.tickets?.id;
      if (!ticketId || seenTickets.has(String(ticketId))) continue;

      seenTickets.add(String(ticketId));
      result.push(log);

      if (result.length >= 30) break;
    }

    return result;
  }, [tickets]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !readIds.includes(item.id)).length,
    [notifications, readIds]
  );

  const displayedNotifications = useMemo(() => {
    if (!showUnreadOnly) return notifications;
    return notifications.filter((item) => !readIds.includes(item.id));
  }, [notifications, readIds, showUnreadOnly]);

  /* ==========================================================
     READ / UNREAD (LOCAL BROWSER STORAGE)
  ========================================================== */

  const markAsRead = (notificationId) => {
    if (!notificationId) return;

    setReadIds((current) => {
      if (current.includes(notificationId)) return current;
      const next = [...current, notificationId];
      saveStoredIds(next);
      return next;
    });
  };

  const markAsUnread = (notificationId) => {
    if (!notificationId) return;

    setReadIds((current) => {
      const next = current.filter((id) => id !== notificationId);
      saveStoredIds(next);
      return next;
    });
  };

  const markAllAsRead = () => {
    const ids = notifications.map((item) => item.id).filter(Boolean);
    setReadIds((current) => {
      const merged = Array.from(new Set([...current, ...ids]));
      saveStoredIds(merged);
      return merged;
    });
  };

  /* ==========================================================
     DETAIL + NAVIGATION
  ========================================================== */

  const openTicketDetail = (notification) => {
    if (!notification) return;
    markAsRead(notification.id);
    setSelectedNotification(notification);
  };

  const closeTicketDetail = () => setSelectedNotification(null);

  const openAllTickets = () => {
    setSelectedNotification(null);
    if (typeof setCurrentPage === "function") {
      setCurrentPage("semua-tiket");
    } else {
      router.visit("/admin/semua-tiket");
    }
  };

  useEffect(() => {
    if (!selectedNotification) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeTicketDetail();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNotification]);

  /* ============================================================
     STYLES
  ============================================================ */

  const styles = `
    .bsp-inbox-page{width:100%;max-width:1480px;margin:0 auto;color:#172033}
    .bsp-inbox-page *{box-sizing:border-box}
    .bsp-inbox-header{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-bottom:24px}
    .bsp-inbox-eyebrow{display:block;margin-bottom:7px;color:#1769aa;font-size:11px;font-weight:800;letter-spacing:.13em;text-transform:uppercase}
    .bsp-inbox-title{margin:0;color:#14213d;font-size:clamp(26px,3vw,34px);line-height:1.12;letter-spacing:-.025em}
    .bsp-inbox-subtitle{max-width:680px;margin:9px 0 0;color:#667085;font-size:14px;line-height:1.65}
    .bsp-inbox-header-actions{display:flex;align-items:center;gap:9px;flex-shrink:0}
    .bsp-inbox-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 14px;border:1px solid #d7dee8;border-radius:8px;background:#fff;color:#344054;font:inherit;font-size:13px;font-weight:700;cursor:pointer;transition:all .18s ease}
    .bsp-inbox-button:hover{border-color:#9eb7d0;background:#f8fafc}
    .bsp-inbox-button:active{transform:translateY(1px)}
    .bsp-inbox-button.primary{border-color:#1769aa;background:#1769aa;color:#fff}
    .bsp-inbox-button.primary:hover{border-color:#12588e;background:#12588e}
    .bsp-inbox-button:disabled{opacity:.55;cursor:not-allowed;transform:none}
    .bsp-inbox-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:18px}
    .bsp-inbox-summary-card{min-height:92px;padding:18px 20px;border:1px solid #e3e8ef;border-radius:10px;background:#fff;box-shadow:0 2px 10px rgba(15,35,60,.035)}
    .bsp-inbox-summary-label{display:block;margin-bottom:8px;color:#667085;font-size:12px;font-weight:700}
    .bsp-inbox-summary-value{display:block;color:#14213d;font-size:25px;line-height:1;font-weight:800}
    .bsp-inbox-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:13px 16px;margin-bottom:12px;border:1px solid #e3e8ef;border-radius:9px;background:#f8fafc}
    .bsp-inbox-filter{display:inline-flex;align-items:center;gap:8px;color:#475467;font-size:13px;font-weight:700;cursor:pointer;user-select:none}
    .bsp-inbox-filter input{width:16px;height:16px;accent-color:#1769aa;cursor:pointer}
    .bsp-inbox-toolbar-count{color:#667085;font-size:12px;font-weight:600}
    .bsp-inbox-error{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:13px 15px;margin-bottom:12px;border:1px solid #f0c5c5;border-radius:9px;background:#fff7f7;color:#a52d2d;font-size:13px;line-height:1.5}
    .bsp-inbox-list{display:flex;flex-direction:column;gap:10px}
    .bsp-inbox-item{position:relative;display:grid;grid-template-columns:4px minmax(0,1fr) auto;gap:0;overflow:hidden;border:1px solid #e1e7ef;border-radius:10px;background:#fff;box-shadow:0 2px 10px rgba(15,35,60,.025);transition:all .18s ease}
    .bsp-inbox-item:hover{border-color:#c6d4e2;box-shadow:0 6px 18px rgba(15,35,60,.055);transform:translateY(-1px)}
    .bsp-inbox-item.unread{border-color:#c8dced;background:#fbfdff}
    .bsp-inbox-item-accent{background:#cbd5e1}
    .bsp-inbox-item.unread .bsp-inbox-item-accent{background:#1769aa}
    .bsp-inbox-item-main{min-width:0;padding:17px 18px}
    .bsp-inbox-item-top{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:9px}
    .bsp-inbox-item-meta{display:flex;align-items:center;flex-wrap:wrap;gap:7px;min-width:0}
    .bsp-inbox-action{display:inline-flex;align-items:center;min-height:25px;padding:0 8px;border-radius:5px;background:#eef4f8;color:#315d7e;font-size:10px;font-weight:800;letter-spacing:.035em;text-transform:uppercase}
    .bsp-inbox-action.create{background:#edf7f2;color:#24724e}
    .bsp-inbox-action.status{background:#eef5fb;color:#1c5f8d}
    .bsp-inbox-action.technician{background:#f3f0fa;color:#604a8d}
    .bsp-inbox-code{color:#1769aa;font-size:12px;font-weight:800}
    .bsp-inbox-time{flex-shrink:0;color:#98a2b3;font-size:11px;white-space:nowrap}
    .bsp-inbox-item-title{margin:0 0 5px;color:#172033;font-size:15px;line-height:1.4;font-weight:750}
    .bsp-inbox-message{max-width:900px;margin:0;color:#667085;font-size:13px;line-height:1.55}
    .bsp-inbox-item-info{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:12px}
    .bsp-inbox-status{display:inline-flex;align-items:center;min-height:24px;padding:0 8px;border:1px solid #e0e6ed;border-radius:5px;background:#f8fafc;color:#475467;font-size:11px;font-weight:750}
    .bsp-inbox-status.status-open{border-color:#c8dced;background:#f1f7fc;color:#1e628f}
    .bsp-inbox-status.status-assigned{border-color:#d7d0eb;background:#f7f4fc;color:#604a8d}
    .bsp-inbox-status.status-progress{border-color:#c9dfef;background:#eff7fb;color:#286b8e}
    .bsp-inbox-status.status-done{border-color:#c6dfd0;background:#f0f8f3;color:#287249}
    .bsp-inbox-status.status-close{border-color:#c6dfd0;background:#f0f8f3;color:#287249}
    .bsp-inbox-priority{color:#667085;font-size:11px;font-weight:650}
    .bsp-inbox-item-actions{display:flex;align-items:center;justify-content:center;padding:12px;border-left:1px solid #edf0f4;background:#fcfdfe}
    .bsp-inbox-view-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:36px;padding:0 12px;border:1px solid #cad8e5;border-radius:7px;background:#fff;color:#1769aa;font:inherit;font-size:12px;font-weight:750;white-space:nowrap;cursor:pointer;transition:all .18s ease}
    .bsp-inbox-view-button:hover{border-color:#1769aa;background:#f1f7fb}
    .bsp-inbox-read-button{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;margin-left:6px;border:1px solid #d7dee8;border-radius:7px;background:#fff;color:#667085;cursor:pointer}
    .bsp-inbox-read-button:hover{border-color:#aab9c8;background:#f8fafc;color:#344054}
    .bsp-inbox-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:310px;padding:40px 24px;border:1px dashed #d5dde7;border-radius:10px;background:#fff;text-align:center}
    .bsp-inbox-empty-icon{display:flex;align-items:center;justify-content:center;width:54px;height:54px;margin-bottom:15px;border-radius:50%;background:#f1f5f9;color:#64748b}
    .bsp-inbox-empty h3{margin:0 0 6px;color:#344054;font-size:16px}
    .bsp-inbox-empty p{max-width:480px;margin:0;color:#98a2b3;font-size:13px;line-height:1.6}
    .bsp-inbox-loading{display:flex;align-items:center;justify-content:center;min-height:300px;color:#667085;font-size:13px}
    .bsp-inbox-spinner{width:18px;height:18px;margin-right:9px;border:2px solid #d9e3ec;border-top-color:#1769aa;border-radius:50%;animation:bspInboxSpin .75s linear infinite}
    @keyframes bspInboxSpin{to{transform:rotate(360deg)}}
    .bsp-inbox-modal-backdrop{position:fixed;z-index:9999;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(15,23,42,.52);backdrop-filter:blur(2px)}
    .bsp-inbox-modal{width:min(760px,100%);max-height:min(780px,calc(100vh - 48px));overflow:hidden;border:1px solid #dbe3ec;border-radius:12px;background:#fff;box-shadow:0 24px 70px rgba(15,23,42,.22)}
    .bsp-inbox-modal-header{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;padding:20px 22px;border-bottom:1px solid #e7ebf0}
    .bsp-inbox-modal-eyebrow{display:block;margin-bottom:6px;color:#1769aa;font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
    .bsp-inbox-modal-title{margin:0;color:#172033;font-size:20px;line-height:1.35}
    .bsp-inbox-modal-code{display:inline-block;margin-top:5px;color:#667085;font-size:12px;font-weight:700}
    .bsp-inbox-modal-close{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;flex-shrink:0;border:1px solid #d9e1ea;border-radius:7px;background:#fff;color:#667085;cursor:pointer}
    .bsp-inbox-modal-close:hover{background:#f8fafc;color:#344054}
    .bsp-inbox-modal-body{max-height:calc(100vh - 250px);overflow-y:auto;padding:22px}
    .bsp-inbox-modal-status-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:20px}
    .bsp-inbox-modal-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
    .bsp-inbox-detail-field{min-width:0;padding:13px 14px;border:1px solid #e5e9ef;border-radius:8px;background:#fbfcfd}
    .bsp-inbox-detail-field.full{grid-column:1/-1}
    .bsp-inbox-detail-label{display:block;margin-bottom:5px;color:#98a2b3;font-size:10px;font-weight:800;letter-spacing:.05em;text-transform:uppercase}
    .bsp-inbox-detail-value{color:#344054;font-size:13px;line-height:1.5;font-weight:650;overflow-wrap:anywhere}
    .bsp-inbox-description{white-space:pre-wrap;font-weight:500}
    .bsp-inbox-modal-footer{display:flex;align-items:center;justify-content:flex-end;gap:9px;padding:15px 22px;border-top:1px solid #e7ebf0;background:#fafbfc}
    @media(max-width:900px){.bsp-inbox-header{align-items:flex-start;flex-direction:column}.bsp-inbox-header-actions{width:100%}.bsp-inbox-header-actions .bsp-inbox-button{flex:1}.bsp-inbox-summary{grid-template-columns:1fr}}
    @media(max-width:700px){.bsp-inbox-toolbar{align-items:flex-start;flex-direction:column}.bsp-inbox-item{grid-template-columns:4px minmax(0,1fr)}.bsp-inbox-item-actions{grid-column:2;justify-content:flex-start;padding:0 16px 15px;border-top:0;border-left:0;background:transparent}.bsp-inbox-modal-grid{grid-template-columns:1fr}.bsp-inbox-detail-field.full{grid-column:auto}}
    @media(max-width:520px){.bsp-inbox-header-actions{flex-direction:column}.bsp-inbox-header-actions .bsp-inbox-button{width:100%;flex:none}.bsp-inbox-item-top{align-items:flex-start;flex-direction:column;gap:7px}.bsp-inbox-time{white-space:normal}.bsp-inbox-modal-backdrop{padding:10px}.bsp-inbox-modal{max-height:calc(100vh - 20px)}.bsp-inbox-modal-header,.bsp-inbox-modal-body,.bsp-inbox-modal-footer{padding-left:16px;padding-right:16px}}
    @media(prefers-reduced-motion:reduce){.bsp-inbox-item,.bsp-inbox-button,.bsp-inbox-view-button{transition:none}.bsp-inbox-spinner{animation:none}}
  `;

  /* ============================================================
     RENDER
  ============================================================ */

  return (
    <>
      <style>{styles}</style>

      <section className="bsp-inbox-page">
        <header className="bsp-inbox-header">
          <div>
            <span className="bsp-inbox-eyebrow">TICKETING</span>
            <h1 className="bsp-inbox-title">Inbox</h1>
            <p className="bsp-inbox-subtitle">
              Pusat notifikasi untuk aktivitas tiket yang membutuhkan perhatian. Inbox menampilkan notifikasi ringkas, bukan riwayat audit lengkap.
            </p>
          </div>

          <div className="bsp-inbox-header-actions">
            <button
              type="button"
              className="bsp-inbox-button"
              onClick={() => loadInbox({ silent: true })}
              disabled={loading || refreshing}
            >
              <RefreshIcon />
              {refreshing ? "Memuat..." : "Muat Ulang"}
            </button>

            <button
              type="button"
              className="bsp-inbox-button primary"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              <CheckIcon />
              Tandai Semua Dibaca
            </button>
          </div>
        </header>

        <div className="bsp-inbox-summary">
          <div className="bsp-inbox-summary-card">
            <span className="bsp-inbox-summary-label">Notifikasi</span>
            <strong className="bsp-inbox-summary-value">{loading ? "—" : notifications.length}</strong>
          </div>
          <div className="bsp-inbox-summary-card">
            <span className="bsp-inbox-summary-label">Belum Dibaca</span>
            <strong className="bsp-inbox-summary-value">{loading ? "—" : unreadCount}</strong>
          </div>
          <div className="bsp-inbox-summary-card">
            <span className="bsp-inbox-summary-label">Tampilan Saat Ini</span>
            <strong className="bsp-inbox-summary-value" style={{ fontSize: "18px", lineHeight: 1.2, paddingTop: "3px" }}>
              {showUnreadOnly ? "Belum Dibaca" : "Semua Notifikasi"}
            </strong>
          </div>
        </div>

        <div className="bsp-inbox-toolbar">
          <label className="bsp-inbox-filter">
            <input
              type="checkbox"
              checked={showUnreadOnly}
              onChange={(event) => setShowUnreadOnly(event.target.checked)}
            />
            Tampilkan hanya yang belum dibaca
          </label>
          <span className="bsp-inbox-toolbar-count">
            {displayedNotifications.length} notifikasi ditampilkan
          </span>
        </div>

        {error && (
          <div className="bsp-inbox-error">
            <span>{error}</span>
            <button type="button" className="bsp-inbox-button" onClick={() => loadInbox()}>
              Coba Lagi
            </button>
          </div>
        )}

        {loading ? (
          <div className="bsp-inbox-loading">
            <span className="bsp-inbox-spinner" />
            Memuat notifikasi tiket...
          </div>
        ) : displayedNotifications.length === 0 ? (
          <div className="bsp-inbox-empty">
            <div className="bsp-inbox-empty-icon"><BellIcon size={22} /></div>
            <h3>{showUnreadOnly ? "Tidak ada notifikasi belum dibaca" : "Tidak ada notifikasi"}</h3>
            <p>
              {showUnreadOnly
                ? "Semua notifikasi yang tersedia sudah dibaca."
                : "Belum terdapat aktivitas tiket yang membutuhkan perhatian pada Inbox."}
            </p>
          </div>
        ) : (
          <div className="bsp-inbox-list">
            {displayedNotifications.map((notification) => {
              const ticket = notification.tickets || {};
              const isUnread = !readIds.includes(notification.id);
              const status = notification.new_status || ticket.status || "-";
              const technicianName = getTicketTechnician(ticket);

              return (
                <article key={notification.id} className={`bsp-inbox-item ${isUnread ? "unread" : ""}`}>
                  <div className="bsp-inbox-item-accent" />
                  <div className="bsp-inbox-item-main">
                    <div className="bsp-inbox-item-top">
                      <div className="bsp-inbox-item-meta">
                        <span className={`bsp-inbox-action ${getActionClass(notification.action)}`}>
                          {getActionLabel(notification.action)}
                        </span>
                        <span className="bsp-inbox-code">{ticket.code || "Tiket"}</span>
                        {isUnread && (
                          <span style={{ display: "inline-flex", alignItems: "center", minHeight: "22px", padding: "0 7px", borderRadius: "4px", background: "#e8f2fa", color: "#1769aa", fontSize: "10px", fontWeight: 800 }}>
                            BELUM DIBACA
                          </span>
                        )}
                      </div>
                      <time className="bsp-inbox-time">{formatDateTime(notification.created_at)}</time>
                    </div>

                    <h2 className="bsp-inbox-item-title">{ticket.title || "Tanpa judul tiket"}</h2>
                    <p className="bsp-inbox-message">{getNotificationMessage(notification)}</p>

                    <div className="bsp-inbox-item-info">
                      <span
                        className="bsp-inbox-priority"
                        title="Tanggal tiket pertama kali dibuat"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          padding: "4px 8px",
                          border: "1px solid #dbe7f2",
                          borderRadius: "5px",
                          background: "#f3f8fc",
                          color: "#315d7e",
                          fontWeight: 750,
                        }}
                      >
                        📅 Tanggal masuk: {formatDateTime(ticket.created_at)}
                      </span>
                      <span className={`bsp-inbox-status status-${getStatusClass(status)}`}>{status}</span>
                      {ticket.priority && <span className="bsp-inbox-priority">Prioritas: {ticket.priority}</span>}
                      {ticket.department && <span className="bsp-inbox-priority">Department: {ticket.department}</span>}
                      {technicianName && <span className="bsp-inbox-priority">Teknisi: {technicianName}</span>}
                    </div>
                  </div>

                  <div className="bsp-inbox-item-actions">
                    <button type="button" className="bsp-inbox-view-button" onClick={() => openTicketDetail(notification)}>
                      <EyeIcon /> Lihat Tiket <ArrowRightIcon size={15} />
                    </button>
                    <button
                      type="button"
                      className="bsp-inbox-read-button"
                      title={isUnread ? "Tandai sudah dibaca" : "Tandai belum dibaca"}
                      onClick={() => isUnread ? markAsRead(notification.id) : markAsUnread(notification.id)}
                    >
                      <CheckIcon />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {selectedNotification && (
        <div
          className="bsp-inbox-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeTicketDetail();
          }}
        >
          <div className="bsp-inbox-modal" role="dialog" aria-modal="true" aria-labelledby="inbox-ticket-detail-title">
            {(() => {
              const ticket = selectedNotification.tickets || {};
              const status = ticket.status || selectedNotification.new_status || "-";
              const technicianName = getTicketTechnician(ticket);

              return (
                <>
                  <div className="bsp-inbox-modal-header">
                    <div>
                      <span className="bsp-inbox-modal-eyebrow">DETAIL TIKET</span>
                      <h2 id="inbox-ticket-detail-title" className="bsp-inbox-modal-title">
                        {ticket.title || "Tanpa judul tiket"}
                      </h2>
                      <span className="bsp-inbox-modal-code">{ticket.code || "Kode tiket tidak tersedia"}</span>
                    </div>
                    <button type="button" className="bsp-inbox-modal-close" onClick={closeTicketDetail} aria-label="Tutup detail tiket">
                      <CloseIcon />
                    </button>
                  </div>

                  <div className="bsp-inbox-modal-body">
                    <div className="bsp-inbox-modal-status-row">
                      <span className={`bsp-inbox-status status-${getStatusClass(status)}`}>{status}</span>
                      {ticket.priority && <span className="bsp-inbox-status">Prioritas: {ticket.priority}</span>}
                      <span className={`bsp-inbox-action ${getActionClass(selectedNotification.action)}`}>
                        {getActionLabel(selectedNotification.action)}
                      </span>
                    </div>

                    <div className="bsp-inbox-modal-grid">
                      <div className="bsp-inbox-detail-field">
                        <span className="bsp-inbox-detail-label">Pelapor</span>
                        <div className="bsp-inbox-detail-value">{ticket.reporter || "-"}</div>
                      </div>
                      <div className="bsp-inbox-detail-field">
                        <span className="bsp-inbox-detail-label">Department</span>
                        <div className="bsp-inbox-detail-value">{ticket.department || "-"}</div>
                      </div>
                      <div className="bsp-inbox-detail-field">
                        <span className="bsp-inbox-detail-label">Area</span>
                        <div className="bsp-inbox-detail-value">{ticket.area || "-"}</div>
                      </div>
                      <div className="bsp-inbox-detail-field">
                        <span className="bsp-inbox-detail-label">Teknisi</span>
                        <div className="bsp-inbox-detail-value">{technicianName || (ticket.technician_id ? "Teknisi ditugaskan" : "Belum ditugaskan")}</div>
                      </div>
                      <div className="bsp-inbox-detail-field">
                        <span className="bsp-inbox-detail-label">Dibuat</span>
                        <div className="bsp-inbox-detail-value">{formatDateTime(ticket.created_at)}</div>
                      </div>
                      <div className="bsp-inbox-detail-field">
                        <span className="bsp-inbox-detail-label">Diperbarui</span>
                        <div className="bsp-inbox-detail-value">{formatDateTime(ticket.updated_at)}</div>
                      </div>
                      <div className="bsp-inbox-detail-field full">
                        <span className="bsp-inbox-detail-label">Deskripsi / Keluhan</span>
                        <div className="bsp-inbox-detail-value bsp-inbox-description">{ticket.description || "Tidak ada deskripsi."}</div>
                      </div>
                      <div className="bsp-inbox-detail-field full">
                        <span className="bsp-inbox-detail-label">Aktivitas Terakhir</span>
                        <div className="bsp-inbox-detail-value">{getNotificationMessage(selectedNotification)}</div>
                      </div>
                      <div className="bsp-inbox-detail-field">
                        <span className="bsp-inbox-detail-label">Status Sebelumnya</span>
                        <div className="bsp-inbox-detail-value">{selectedNotification.old_status || "-"}</div>
                      </div>
                      <div className="bsp-inbox-detail-field">
                        <span className="bsp-inbox-detail-label">Status Baru</span>
                        <div className="bsp-inbox-detail-value">{selectedNotification.new_status || status || "-"}</div>
                      </div>
                      <div className="bsp-inbox-detail-field full">
                        <span className="bsp-inbox-detail-label">Catatan</span>
                        <div className="bsp-inbox-detail-value bsp-inbox-description">{selectedNotification.notes || "Tidak ada catatan."}</div>
                      </div>
                      <div className="bsp-inbox-detail-field full">
                        <span className="bsp-inbox-detail-label">Waktu Aktivitas</span>
                        <div className="bsp-inbox-detail-value">{formatDateTime(selectedNotification.created_at)}</div>
                      </div>
                    </div>
                  </div>

                  <div className="bsp-inbox-modal-footer">
                    <button type="button" className="bsp-inbox-button" onClick={closeTicketDetail}>Tutup</button>
                    <button type="button" className="bsp-inbox-button primary" onClick={openAllTickets}>
                      Buka Semua Tiket <ArrowRightIcon />
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </>
  );
}

export default Inbox;
