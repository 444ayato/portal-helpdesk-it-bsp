import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";

function Inbox() {
  // ============================================================
  // STATE
  // ============================================================

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Menyimpan ID log yang sudah dibaca
  // Hanya di browser/localStorage karena saat ini
  // ticket_logs belum memiliki kolom read/unread.
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem(
        "ticketing_inbox_read_ids"
      );

      return saved
        ? JSON.parse(saved)
        : [];
    } catch (err) {
      console.error(
        "Gagal membaca status inbox:",
        err
      );

      return [];
    }
  });

  // ============================================================
  // SIMPAN STATUS READ KE LOCAL STORAGE
  // ============================================================

  useEffect(() => {
    try {
      localStorage.setItem(
        "ticketing_inbox_read_ids",
        JSON.stringify(readIds)
      );
    } catch (err) {
      console.error(
        "Gagal menyimpan status inbox:",
        err
      );
    }
  }, [readIds]);

  // ============================================================
  // FORMAT ACTION
  // ============================================================

  const getActionTitle = (action) => {
    switch (action) {
      case "CREATE":
        return "Tiket Baru Dibuat";

      case "STATUS_CHANGE":
        return "Status Tiket Berubah";

      case "TECHNICIAN_CHANGE":
        return "Teknisi Tiket Berubah";

      case "UPDATE":
        return "Data Tiket Diperbarui";

      case "DELETE":
        return "Tiket Dihapus";

      default:
        return "Aktivitas Tiket";
    }
  };

  // ============================================================
  // FORMAT MESSAGE
  // ============================================================

  const getMessage = (log) => {
    const ticketCode =
      log?.tickets?.code ||
      "Tiket";

    const ticketTitle =
      log?.tickets?.title ||
      "";

    switch (log.action) {
      case "CREATE":
        return `Tiket ${ticketCode} berhasil dibuat${
          ticketTitle
            ? ` dengan judul "${ticketTitle}"`
            : ""
        }.`;

      case "STATUS_CHANGE":
        return `Status tiket ${ticketCode} berubah dari ${
          log.old_status || "-"
        } menjadi ${
          log.new_status || "-"
        }.`;

      case "TECHNICIAN_CHANGE":
        return `Teknisi untuk tiket ${ticketCode} mengalami perubahan.`;

      case "UPDATE":
        return `Data tiket ${ticketCode} diperbarui.`;

      case "DELETE":
        return `Tiket ${ticketCode} dihapus.`;

      default:
        return (
          log.notes ||
          `Aktivitas pada tiket ${ticketCode}.`
        );
    }
  };

  // ============================================================
  // FORMAT WAKTU
  // ============================================================

  const formatDateTime = (value) => {
    if (!value) {
      return "-";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    return date.toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // ============================================================
  // ICON ACTION
  // ============================================================

  const getActionIcon = (action) => {
    switch (action) {
      case "CREATE":
        return "🎫";

      case "STATUS_CHANGE":
        return "🔄";

      case "TECHNICIAN_CHANGE":
        return "👨‍🔧";

      case "UPDATE":
        return "✏️";

      case "DELETE":
        return "🗑️";

      default:
        return "🔔";
    }
  };

  // ============================================================
  // AMBIL DATA TICKET LOGS
  // ============================================================

  const fetchMessages = async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data,
        error: fetchError,
      } = await supabase
        .from("ticket_logs")
        .select(`
          id,
          ticket_id,
          action,
          old_status,
          new_status,
          notes,
          performed_by,
          created_at,
          tickets (
            id,
            code,
            title,
            reporter,
            department,
            area,
            technician_id,
            priority,
            status
          )
        `)
        .order("created_at", {
          ascending: false,
        })
        .limit(100);

      if (fetchError) {
        console.error(
          "Gagal mengambil inbox:",
          fetchError
        );

        setError(
          "Gagal mengambil notifikasi tiket dari database. " +
            fetchError.message
        );

        setMessages([]);
        return;
      }

      setMessages(data || []);
    } catch (err) {
      console.error(
        "ERROR FETCH INBOX:",
        err
      );

      setError(
        "Terjadi kesalahan saat mengambil inbox. " +
          (err?.message || "")
      );

      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // INITIAL LOAD
  // ============================================================

  useEffect(() => {
    fetchMessages();
  }, []);

  // ============================================================
  // JUMLAH BELUM DIBACA
  // ============================================================

  const unread = useMemo(() => {
    return messages.filter(
      (message) =>
        !readIds.includes(message.id)
    ).length;
  }, [messages, readIds]);

  // ============================================================
  // TANDAI SATU SUDAH DIBACA
  // ============================================================

  const markRead = (id) => {
    if (!id) {
      return;
    }

    setReadIds((prev) => {
      if (prev.includes(id)) {
        return prev;
      }

      return [
        ...prev,
        id,
      ];
    });
  };

  // ============================================================
  // TANDAI SEMUA SUDAH DIBACA
  // ============================================================

  const markAllRead = () => {
    const ids = messages.map(
      (message) => message.id
    );

    setReadIds((prev) => {
      return Array.from(
        new Set([
          ...prev,
          ...ids,
        ])
      );
    });
  };

  // ============================================================
  // HAPUS STATUS READ UNTUK DATA YANG SUDAH TIDAK ADA
  // ============================================================

  useEffect(() => {
    if (!messages.length) {
      return;
    }

    const currentIds = new Set(
      messages.map(
        (message) => message.id
      )
    );

    setReadIds((prev) => {
      const cleaned = prev.filter(
        (id) =>
          currentIds.has(id)
      );

      if (
        cleaned.length ===
        prev.length
      ) {
        return prev;
      }

      return cleaned;
    });
  }, [messages]);

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="page">

      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className="page-heading">

        <div>
          <div className="eyebrow">
            TICKETING
          </div>

          <h1>
            📥 Inbox
          </h1>

          <p>
            Notifikasi dan aktivitas terbaru tiket helpdesk.
          </p>
        </div>

        <div className="inbox-count">
          🔔 {unread} belum dibaca
        </div>

      </div>

      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && (
        <div
          className="login-error"
          style={{
            marginBottom: "16px",
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* ======================================================
          CONTENT
      ====================================================== */}

      <section className="content-card">

        {/* ====================================================
            HEADER CARD
        ==================================================== */}

        <div className="card-heading">

          <div>
            <h2>
              🔔 Aktivitas Tiket
            </h2>

            <p>
              {messages.length} aktivitas terbaru
            </p>
          </div>

          <div
            style={{
              display: "flex",
              gap: "10px",
            }}
          >

            <button
              type="button"
              className="secondary-button"
              onClick={fetchMessages}
              disabled={loading}
            >
              {loading
                ? "⏳ Memuat..."
                : "↻ Refresh"}
            </button>

            {unread > 0 && (
              <button
                type="button"
                className="primary-button"
                onClick={markAllRead}
              >
                ✓ Tandai Semua Dibaca
              </button>
            )}

          </div>

        </div>

        {/* ====================================================
            TABLE
        ==================================================== */}

        <div className="table-wrapper">

          <table>

            <thead>

              <tr>
                <th>No</th>
                <th>Aktivitas</th>
                <th>Tiket</th>
                <th>Pesan</th>
                <th>Status</th>
                <th>Waktu</th>
                <th>Aksi</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>

                  <td
                    colSpan="7"
                    style={{
                      textAlign:
                        "center",
                      padding:
                        "30px",
                    }}
                  >
                    ⏳ Memuat aktivitas tiket...
                  </td>

                </tr>

              ) : messages.length === 0 ? (

                <tr>

                  <td
                    colSpan="7"
                    style={{
                      textAlign:
                        "center",
                      padding:
                        "30px",
                    }}
                  >
                    Tidak ada aktivitas tiket.
                  </td>

                </tr>

              ) : (

                messages.map(
                  (message, index) => {

                    const isRead =
                      readIds.includes(
                        message.id
                      );

                    const ticket =
                      message.tickets;

                    return (
                      <tr
                        key={
                          message.id
                        }
                        className={
                          !isRead
                            ? "unread-row"
                            : ""
                        }
                      >

                        {/* NO */}

                        <td>
                          {index + 1}
                        </td>

                        {/* AKTIVITAS */}

                        <td>

                          <strong>
                            {getActionIcon(
                              message.action
                            )}{" "}
                            {getActionTitle(
                              message.action
                            )}
                          </strong>

                        </td>

                        {/* TIKET */}

                        <td>

                          <strong
                            className="code-text"
                          >
                            {ticket?.code ||
                              "-"}
                          </strong>

                          {ticket?.title && (
                            <div
                              style={{
                                marginTop:
                                  "4px",
                                fontSize:
                                  "10px",
                                color:
                                  "var(--muted)",
                              }}
                            >
                              {
                                ticket.title
                              }
                            </div>
                          )}

                        </td>

                        {/* PESAN */}

                        <td>
                          {getMessage(
                            message
                          )}
                        </td>

                        {/* STATUS */}

                        <td>

                          <span
                            className={`ticket-status status-${(
                              message.new_status ||
                              ticket?.status ||
                              ""
                            )
                              .toLowerCase()
                              .replace(
                                /\s+/g,
                                "-"
                              )}`}
                          >
                            {message.new_status ||
                              ticket?.status ||
                              "-"}
                          </span>

                        </td>

                        {/* WAKTU */}

                        <td>
                          {formatDateTime(
                            message.created_at
                          )}
                        </td>

                        {/* AKSI */}

                        <td>

                          {!isRead ? (

                            <button
                              type="button"
                              className="detail-button"
                              onClick={() =>
                                markRead(
                                  message.id
                                )
                              }
                              title="Tandai sudah dibaca"
                            >
                              ✓ Baca
                            </button>

                          ) : (

                            <span
                              className="status-pill success"
                            >
                              ✓ Dibaca
                            </span>

                          )}

                        </td>

                      </tr>
                    );
                  }
                )

              )}

            </tbody>

          </table>

        </div>

      </section>

    </div>
  );
}

export default Inbox;