import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { supabase } from "../../lib/supabaseClient";

function LaporanTiket() {
  // =========================================================
  // STATE
  // =========================================================

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [sendError, setSendError] = useState("");
  const [sendSuccess, setSendSuccess] = useState("");

  // =========================================================
  // VIEW
  // =========================================================
  // report = halaman laporan
  // email  = halaman kirim laporan email
  const [activeView, setActiveView] = useState("report");

  // =========================================================
  // FILTER
  // =========================================================

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("Semua Status");
  const [technician, setTechnician] = useState("Semua Teknisi");
  const [priority, setPriority] = useState("Semua Prioritas");
  const [department, setDepartment] =
    useState("Semua Department");

  // =========================================================
  // EMAIL
  // =========================================================

  const [recipientEmail, setRecipientEmail] =
    useState("");

  const [copied, setCopied] = useState(false);
  const [sendingEmail, setSendingEmail] =
    useState(false);

  // =========================================================
  // LAST REFRESH
  // =========================================================

  const [lastUpdated, setLastUpdated] =
    useState(null);

  // =========================================================
  // CONSTANT
  // =========================================================

  const MAX_GMAIL_URL_LENGTH = 12000;

  const GMAIL_COMPOSE_URL =
    "https://mail.google.com/mail/?view=cm&fs=1";

  // =========================================================
  // NORMALIZE
  // =========================================================

  const normalize = useCallback((value) => {
    if (
      value === null ||
      value === undefined
    ) {
      return "";
    }

    return String(value).trim();
  }, []);

  // =========================================================
  // FORMAT TANGGAL
  // =========================================================

  const formatDate = useCallback((value) => {
    if (!value) {
      return "-";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, []);

  // =========================================================
  // FORMAT TANGGAL SINGKAT
  // =========================================================

  const formatDateOnly = useCallback(
    (value) => {
      if (!value) {
        return "-";
      }

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        return String(value);
      }

      return date.toLocaleDateString(
        "id-ID",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }
      );
    },
    []
  );

  // =========================================================
  // DATE ONLY UNTUK FILTER
  // =========================================================

  const getDateOnly = useCallback(
    (value) => {
      if (!value) {
        return "";
      }

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        return "";
      }

      const year = date.getFullYear();

      const month = String(
        date.getMonth() + 1
      ).padStart(2, "0");

      const day = String(
        date.getDate()
      ).padStart(2, "0");

      return `${year}-${month}-${day}`;
    },
    []
  );

  // =========================================================
  // FETCH TICKETS
  // =========================================================

  const fetchTickets = useCallback(
    async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        setSendError("");
        setSendSuccess("");

        const {
          data,
          error,
        } = await supabase
          .from("tickets")
          .select(`
            id,
            code,
            title,
            reporter,
            reporter_employee_id,
            department,
            area,
            technician_id,
            priority,
            status,
            description,
            created_at,
            updated_at,
            closed_at
          `)
          .order("created_at", {
            ascending: false,
          });

        if (error) {
          throw error;
        }

        setTickets(data || []);
        setLastUpdated(new Date());
      } catch (error) {
        console.error(
          "Gagal mengambil data laporan tiket:",
          error
        );

        setErrorMessage(
          "Gagal mengambil data laporan tiket dari database. Silakan coba lagi."
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  // =========================================================
  // FILTER OPTIONS
  // =========================================================

  const statusOptions = useMemo(() => {
    const values = tickets
      .map((ticket) =>
        normalize(ticket.status)
      )
      .filter(Boolean);

    return [
      ...new Set(values),
    ].sort();
  }, [tickets, normalize]);

  const technicianOptions = useMemo(() => {
    const values = tickets
      .map((ticket) =>
        normalize(ticket.technician_id)
      )
      .filter(Boolean);

    return [
      ...new Set(values),
    ];
  }, [tickets, normalize]);

  const priorityOptions = useMemo(() => {
    const values = tickets
      .map((ticket) =>
        normalize(ticket.priority)
      )
      .filter(Boolean);

    return [
      ...new Set(values),
    ].sort();
  }, [tickets, normalize]);

  const departmentOptions = useMemo(() => {
    const values = tickets
      .map((ticket) =>
        normalize(ticket.department)
      )
      .filter(Boolean);

    return [
      ...new Set(values),
    ].sort();
  }, [tickets, normalize]);

  // =========================================================
  // VALIDASI RANGE TANGGAL
  // =========================================================

  const invalidDateRange = useMemo(() => {
    return Boolean(
      startDate &&
        endDate &&
        startDate > endDate
    );
  }, [startDate, endDate]);

  // =========================================================
  // FILTER TICKETS
  // =========================================================

  const filteredTickets = useMemo(() => {
    if (invalidDateRange) {
      return [];
    }

    return tickets.filter((ticket) => {
      const ticketDate =
        getDateOnly(ticket.created_at);

      // START DATE
      if (
        startDate &&
        ticketDate &&
        ticketDate < startDate
      ) {
        return false;
      }

      // END DATE
      if (
        endDate &&
        ticketDate &&
        ticketDate > endDate
      ) {
        return false;
      }

      // STATUS
      if (
        status !== "Semua Status" &&
        normalize(ticket.status) !== status
      ) {
        return false;
      }

      // TECHNICIAN
      if (
        technician !== "Semua Teknisi" &&
        normalize(
          ticket.technician_id
        ) !== technician
      ) {
        return false;
      }

      // PRIORITY
      if (
        priority !== "Semua Prioritas" &&
        normalize(ticket.priority) !==
          priority
      ) {
        return false;
      }

      // DEPARTMENT
      if (
        department !== "Semua Department" &&
        normalize(ticket.department) !==
          department
      ) {
        return false;
      }

      return true;
    });
  }, [
    tickets,
    startDate,
    endDate,
    status,
    technician,
    priority,
    department,
    invalidDateRange,
    getDateOnly,
    normalize,
  ]);

  // =========================================================
  // SUMMARY
  // =========================================================

  const summary = useMemo(() => {
    const getCount = (targetStatus) => {
      return filteredTickets.filter(
        (ticket) =>
          normalize(ticket.status)
            .toLowerCase() ===
          targetStatus.toLowerCase()
      ).length;
    };

    return {
      total: filteredTickets.length,
      pending: getCount("Pending"),
      open: getCount("Open"),
      assigned: getCount("Assigned"),
      progress: getCount("Progress"),
      done: getCount("Done"),
      close: getCount("Close"),
    };
  }, [
    filteredTickets,
    normalize,
  ]);

  // =========================================================
  // REPORT PERIOD
  // =========================================================

  const reportPeriod = useMemo(() => {
    if (
      startDate &&
      endDate
    ) {
      return `${formatDateOnly(
        `${startDate}T00:00:00`
      )} s/d ${formatDateOnly(
        `${endDate}T00:00:00`
      )}`;
    }

    if (startDate) {
      return `Mulai ${formatDateOnly(
        `${startDate}T00:00:00`
      )}`;
    }

    if (endDate) {
      return `Sampai ${formatDateOnly(
        `${endDate}T00:00:00`
      )}`;
    }

    return "Semua Periode";
  }, [
    startDate,
    endDate,
    formatDateOnly,
  ]);

  // =========================================================
  // EMAIL SUBJECT
  // =========================================================

  const emailSubject = useMemo(() => {
    return `Laporan Tiket Helpdesk IT BSP | ${reportPeriod}`;
  }, [reportPeriod]);

  // =========================================================
  // EMAIL BODY
  // =========================================================

  const emailBody = useMemo(() => {
    const lines = [];

    lines.push("Yth. Bapak/Ibu,");
    lines.push("");
    lines.push("Dengan hormat,");
    lines.push("");

    lines.push(
      "Berikut kami sampaikan laporan tiket IT Helpdesk PT Bumi Siak Pusako berdasarkan periode dan filter laporan yang dipilih pada sistem."
    );

    lines.push("");

    // -------------------------------------------------------
    // INFORMASI LAPORAN
    // -------------------------------------------------------

    lines.push("INFORMASI LAPORAN");
    lines.push(
      "========================================"
    );

    lines.push(
      `Periode      : ${reportPeriod}`
    );

    lines.push(
      `Status       : ${status}`
    );

    lines.push(
      `Teknisi      : ${technician}`
    );

    lines.push(
      `Prioritas    : ${priority}`
    );

    lines.push(
      `Department   : ${department}`
    );

    lines.push("");

    // -------------------------------------------------------
    // RINGKASAN
    // -------------------------------------------------------

    lines.push("RINGKASAN TIKET");

    lines.push(
      "========================================"
    );

    lines.push(
      `Total Tiket  : ${summary.total}`
    );

    lines.push(
      `Pending      : ${summary.pending}`
    );

    lines.push(
      `Open         : ${summary.open}`
    );

    lines.push(
      `Assigned     : ${summary.assigned}`
    );

    lines.push(
      `Progress     : ${summary.progress}`
    );

    lines.push(
      `Done         : ${summary.done}`
    );

    lines.push(
      `Close        : ${summary.close}`
    );

    lines.push("");

    // -------------------------------------------------------
    // DETAIL TIKET
    // -------------------------------------------------------

    lines.push("DAFTAR TIKET");

    lines.push(
      "========================================"
    );

    if (
      filteredTickets.length === 0
    ) {
      lines.push(
        "Tidak ada tiket yang sesuai dengan filter yang dipilih."
      );
    } else {
      filteredTickets.forEach(
        (ticket, index) => {
          lines.push(
            `${index + 1}. ${
              ticket.code || "-"
            }`
          );

          lines.push(
            `   Judul       : ${
              ticket.title || "-"
            }`
          );

          lines.push(
            `   Pelapor     : ${
              ticket.reporter || "-"
            }`
          );

          lines.push(
            `   Department  : ${
              ticket.department || "-"
            }`
          );

          lines.push(
            `   Area        : ${
              ticket.area || "-"
            }`
          );

          lines.push(
            `   Teknisi ID  : ${
              ticket.technician_id || "-"
            }`
          );

          lines.push(
            `   Prioritas   : ${
              ticket.priority || "-"
            }`
          );

          lines.push(
            `   Status      : ${
              ticket.status || "-"
            }`
          );

          lines.push(
            `   Dibuat      : ${formatDate(
              ticket.created_at
            )}`
          );

          if (ticket.closed_at) {
            lines.push(
              `   Ditutup     : ${formatDate(
                ticket.closed_at
              )}`
            );
          }

          if (ticket.description) {
            lines.push(
              `   Keluhan     : ${ticket.description}`
            );
          }

          lines.push("");
        }
      );
    }

    lines.push(
      "========================================"
    );

    lines.push("");

    lines.push(
      "Laporan ini dibuat secara otomatis berdasarkan data yang tersedia pada sistem IT Helpdesk."
    );

    lines.push("");

    lines.push(
      "Demikian laporan ini kami sampaikan."
    );

    lines.push("");

    lines.push(
      "Terima kasih atas perhatian dan kerja samanya."
    );

    lines.push("");

    lines.push("Hormat kami,");
    lines.push("IT Helpdesk");
    lines.push("PT Bumi Siak Pusako");

    return lines.join("\n");
  }, [
    reportPeriod,
    status,
    technician,
    priority,
    department,
    summary,
    filteredTickets,
    formatDate,
  ]);

  // =========================================================
  // REPORT EMAIL OBJECT
  // =========================================================

  const reportEmail = useMemo(() => {
    return {
      subject: emailSubject,
      body: emailBody,
    };
  }, [
    emailSubject,
    emailBody,
  ]);

  // =========================================================
  // COPY TO CLIPBOARD
  // =========================================================

  const copyTextToClipboard =
    async (text) => {
      if (
        navigator.clipboard &&
        typeof navigator.clipboard
          .writeText === "function"
      ) {
        await navigator.clipboard.writeText(
          text
        );

        return;
      }

      const textarea =
        document.createElement(
          "textarea"
        );

      textarea.value = text;

      textarea.style.position =
        "fixed";

      textarea.style.left =
        "-9999px";

      textarea.style.top = "0";

      document.body.appendChild(
        textarea
      );

      textarea.focus();
      textarea.select();

      const successful =
        document.execCommand(
          "copy"
        );

      document.body.removeChild(
        textarea
      );

      if (!successful) {
        throw new Error(
          "Clipboard tidak tersedia."
        );
      }
    };

  // =========================================================
  // COPY EMAIL
  // =========================================================

  const copyEmail = async () => {
    setSendError("");
    setSendSuccess("");

    try {
      const text =
        `To: ${
          normalize(
            recipientEmail
          ) || "(belum diisi)"
        }\n\n` +
        `Subject: ${reportEmail.subject}\n\n` +
        reportEmail.body;

      await copyTextToClipboard(
        text
      );

      setCopied(true);

      setSendSuccess(
        "Subject dan isi email berhasil disalin ke clipboard."
      );

      window.setTimeout(() => {
        setCopied(false);
      }, 2500);

      window.setTimeout(() => {
        setSendSuccess("");
      }, 4000);
    } catch (error) {
      console.error(
        "Gagal menyalin email:",
        error
      );

      setSendError(
        "Gagal menyalin email. Silakan coba lagi atau salin isi email secara manual."
      );
    }
  };

  // =========================================================
  // VALIDATE EMAIL
  // =========================================================

  const isValidEmail = (email) => {
    const value =
      normalize(email);

    if (!value) {
      return false;
    }

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return emailRegex.test(value);
  };

  // =========================================================
  // SEND EMAIL VIA GMAIL WEB
  // =========================================================

  const sendEmail = () => {
    setSendError("");
    setSendSuccess("");

    const email =
      normalize(recipientEmail);

    // -------------------------------------------------------
    // VALIDASI EMAIL KOSONG
    // -------------------------------------------------------

    if (!email) {
      setSendError(
        "Silakan masukkan alamat email penerima terlebih dahulu."
      );

      return;
    }

    // -------------------------------------------------------
    // VALIDASI FORMAT EMAIL
    // -------------------------------------------------------

    if (!isValidEmail(email)) {
      setSendError(
        "Alamat email penerima tidak valid. Contoh: nama@bsp.co.id"
      );

      return;
    }

    // -------------------------------------------------------
    // VALIDASI TANGGAL
    // -------------------------------------------------------

    if (invalidDateRange) {
      setSendError(
        "Tanggal mulai tidak boleh lebih besar dari tanggal akhir."
      );

      return;
    }

    // -------------------------------------------------------
    // JIKA TIDAK ADA TIKET
    // -------------------------------------------------------

    if (
      filteredTickets.length === 0
    ) {
      const confirmed =
        window.confirm(
          "Tidak ada tiket yang sesuai dengan filter.\n\nTetap buka Gmail dengan laporan kosong?"
        );

      if (!confirmed) {
        return;
      }
    }

    // -------------------------------------------------------
    // SIAPKAN GMAIL WEB COMPOSE
    // -------------------------------------------------------

    const gmailUrl =
      `${GMAIL_COMPOSE_URL}` +
      `&to=${encodeURIComponent(
        email
      )}` +
      `&su=${encodeURIComponent(
        reportEmail.subject
      )}` +
      `&body=${encodeURIComponent(
        reportEmail.body
      )}`;

    // -------------------------------------------------------
    // CEK PANJANG URL
    // -------------------------------------------------------

    if (
      gmailUrl.length >
      MAX_GMAIL_URL_LENGTH
    ) {
      setSendError(
        "Isi laporan terlalu panjang untuk dibuka langsung di Gmail Web. Gunakan tombol Copy Email, lalu paste ke Gmail."
      );

      return;
    }

    // -------------------------------------------------------
    // BUKA GMAIL WEB
    // -------------------------------------------------------

    try {
      setSendingEmail(true);

      const gmailWindow =
        window.open(
          gmailUrl,
          "_blank",
          "noopener,noreferrer"
        );

      if (!gmailWindow) {
        setSendError(
          "Gmail Web tidak dapat dibuka karena popup diblokir browser. Izinkan pop-up untuk alamat aplikasi Helpdesk ini lalu klik Kirim Email lagi."
        );

        return;
      }

      setSendSuccess(
        `Gmail Web dibuka untuk ${email}. Subject dan isi laporan sudah disiapkan. Periksa akun Gmail yang sedang login, lalu tekan Kirim.`
      );
    } catch (error) {
      console.error(
        "Gagal membuka Gmail Web:",
        error
      );

      setSendError(
        "Gagal membuka Gmail Web. Pastikan komputer terhubung ke internet dan coba lagi."
      );
    } finally {
      window.setTimeout(() => {
        setSendingEmail(false);
      }, 800);
    }
  };

  // =========================================================
  // RESET FILTER
  // =========================================================

  const resetFilter = () => {
    setStartDate("");
    setEndDate("");
    setStatus("Semua Status");
    setTechnician("Semua Teknisi");
    setPriority("Semua Prioritas");
    setDepartment("Semua Department");

    setSendError("");
    setSendSuccess("");
  };

  // =========================================================
  // CHANGE VIEW
  // =========================================================

  const openReportView = () => {
    setSendError("");
    setSendSuccess("");

    setActiveView("report");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const openEmailView = () => {
    setSendError("");
    setSendSuccess("");

    setActiveView("email");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // =========================================================
  // STATUS CLASS
  // =========================================================

  const getStatusClass = (
    value
  ) => {
    const normalized =
      normalize(value)
        .toLowerCase()
        .replace(
          /\s+/g,
          "-"
        );

    return `ticket-status status-${normalized}`;
  };

  // =========================================================
  // PRIORITY STYLE
  // =========================================================

  const getPriorityStyle = (
    value
  ) => {
    const normalized =
      normalize(value)
        .toLowerCase();

    if (
      normalized === "critical"
    ) {
      return {
        fontWeight: 700,
        color: "#b42318",
      };
    }

    if (
      normalized === "high"
    ) {
      return {
        fontWeight: 700,
        color: "#d97706",
      };
    }

    if (
      normalized === "medium"
    ) {
      return {
        fontWeight: 600,
        color: "#2563eb",
      };
    }

    if (
      normalized === "low"
    ) {
      return {
        fontWeight: 600,
        color: "#667085",
      };
    }

    return {};
  };

  // =========================================================
  // ACTIVE FILTER COUNT
  // =========================================================

  const activeFilterCount =
    [
      startDate,
      endDate,
      status !== "Semua Status",
      technician !== "Semua Teknisi",
      priority !== "Semua Prioritas",
      department !== "Semua Department",
    ].filter(Boolean).length;

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="page">

      {/* ===================================================
          PAGE HEADER
      =================================================== */}

      <div className="page-heading">

        <div>
          <div className="eyebrow">
            TICKETING
          </div>

          <h1>
            Laporan Tiket
          </h1>

          <p>
            Rekap, filter, dan siapkan
            laporan tiket IT Helpdesk
            berdasarkan data database.
          </p>

          {lastUpdated &&
            !loading && (
              <small
                style={{
                  display: "block",
                  marginTop: "6px",
                  color: "#667085",
                }}
              >
                Data terakhir diperbarui:{" "}
                {formatDate(
                  lastUpdated
                )}
              </small>
            )}
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >

          {/* REFRESH */}

          <button
            type="button"
            className="secondary-button"
            onClick={fetchTickets}
            disabled={loading}
          >
            {loading
              ? "⏳ Memuat..."
              : "↻ Refresh Data"}
          </button>

          {/* EMAIL CTA */}

          {activeView ===
            "report" && (
            <button
              type="button"
              className="primary-button"
              onClick={
                openEmailView
              }
            >
              📧 Kirim Laporan Email
            </button>
          )}

          {activeView ===
            "email" && (
            <button
              type="button"
              className="secondary-button"
              onClick={
                openReportView
              }
            >
              ← Kembali ke Laporan
            </button>
          )}

        </div>
      </div>

      {/* ===================================================
          VIEW NAVIGATION
      =================================================== */}

      <div
        className="content-card"
        style={{
          marginBottom: "18px",
          padding: "10px",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(2, minmax(0, 1fr))",
            gap: "8px",
          }}
        >

          <button
            type="button"
            onClick={
              openReportView
            }
            style={{
              border: "none",
              borderRadius: "10px",
              padding:
                "13px 16px",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: "14px",
              background:
                activeView ===
                "report"
                  ? "#0b5cab"
                  : "#f3f6fa",
              color:
                activeView ===
                "report"
                  ? "#ffffff"
                  : "#475467",
              transition:
                "all 0.2s ease",
            }}
          >
            📊 Laporan Tiket
          </button>

          <button
            type="button"
            onClick={
              openEmailView
            }
            style={{
              border: "none",
              borderRadius: "10px",
              padding:
                "13px 16px",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: "14px",
              background:
                activeView ===
                "email"
                  ? "#0b5cab"
                  : "#f3f6fa",
              color:
                activeView ===
                "email"
                  ? "#ffffff"
                  : "#475467",
              transition:
                "all 0.2s ease",
            }}
          >
            📧 Kirim Laporan Email
          </button>

        </div>
      </div>

      {/* ===================================================
          DATABASE ERROR
      =================================================== */}

      {errorMessage && (
        <section
          className="content-card"
          style={{
            marginBottom: "16px",
          }}
        >
          <div
            style={{
              color: "#b42318",
              background: "#fef3f2",
              border:
                "1px solid #fecdca",
              borderRadius: "10px",
              padding: "14px",
            }}
          >
            <strong>
              Gagal mengambil data
              laporan
            </strong>

            <p
              style={{
                marginBottom: 0,
                marginTop: "6px",
              }}
            >
              {errorMessage}
            </p>
          </div>
        </section>
      )}

      {/* ===================================================
          SUCCESS MESSAGE
      =================================================== */}

      {sendSuccess && (
        <div
          className="login-success"
          style={{
            marginBottom: "16px",
          }}
        >
          ✅ {sendSuccess}
        </div>
      )}

      {/* ===================================================
          SEND ERROR
      =================================================== */}

      {sendError && (
        <div
          className="login-error"
          style={{
            marginBottom: "16px",
          }}
        >
          ⚠️ {sendError}
        </div>
      )}

      {/* ===================================================
          REPORT VIEW
      =================================================== */}

      {activeView ===
        "report" && (
        <>
          {/* ===============================================
              FILTER
          =============================================== */}

          <section className="content-card">

            <div className="card-heading">
              <div>
                <h2>
                  🔎 Filter Laporan
                </h2>

                <p>
                  Tentukan periode dan
                  kriteria tiket yang ingin
                  dimasukkan ke dalam laporan.
                </p>
              </div>

              {activeFilterCount >
                0 && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems:
                      "center",
                    gap: "6px",
                    padding:
                      "7px 11px",
                    borderRadius:
                      "999px",
                    background:
                      "#eaf4ff",
                    color:
                      "#0b5cab",
                    fontSize:
                      "12px",
                    fontWeight: 700,
                    whiteSpace:
                      "nowrap",
                  }}
                >
                  {activeFilterCount}{" "}
                  Filter Aktif
                </span>
              )}
            </div>

            <div className="filter-grid ticket-filter">

              {/* START DATE */}

              <div className="form-group">
                <label>
                  Dari Tanggal
                </label>

                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(
                      e.target.value
                    );

                    setSendError("");
                    setSendSuccess("");
                  }}
                />
              </div>

              {/* END DATE */}

              <div className="form-group">
                <label>
                  Sampai Tanggal
                </label>

                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(
                      e.target.value
                    );

                    setSendError("");
                    setSendSuccess("");
                  }}
                />
              </div>

              {/* STATUS */}

              <div className="form-group">
                <label>
                  Status
                </label>

                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(
                      e.target.value
                    );

                    setSendError("");
                    setSendSuccess("");
                  }}
                >
                  <option>
                    Semua Status
                  </option>

                  {statusOptions.map(
                    (item) => (
                      <option
                        key={item}
                        value={item}
                      >
                        {item}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* TECHNICIAN */}

              <div className="form-group">
                <label>
                  Teknisi
                </label>

                <select
                  value={technician}
                  onChange={(e) => {
                    setTechnician(
                      e.target.value
                    );

                    setSendError("");
                    setSendSuccess("");
                  }}
                >
                  <option>
                    Semua Teknisi
                  </option>

                  {technicianOptions.map(
                    (item) => (
                      <option
                        key={item}
                        value={item}
                      >
                        {item}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* PRIORITY */}

              <div className="form-group">
                <label>
                  Prioritas
                </label>

                <select
                  value={priority}
                  onChange={(e) => {
                    setPriority(
                      e.target.value
                    );

                    setSendError("");
                    setSendSuccess("");
                  }}
                >
                  <option>
                    Semua Prioritas
                  </option>

                  {priorityOptions.map(
                    (item) => (
                      <option
                        key={item}
                        value={item}
                      >
                        {item}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* DEPARTMENT */}

              <div className="form-group">
                <label>
                  Department
                </label>

                <select
                  value={department}
                  onChange={(e) => {
                    setDepartment(
                      e.target.value
                    );

                    setSendError("");
                    setSendSuccess("");
                  }}
                >
                  <option>
                    Semua Department
                  </option>

                  {departmentOptions.map(
                    (item) => (
                      <option
                        key={item}
                        value={item}
                      >
                        {item}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* RESET */}

              <button
                type="button"
                className="secondary-button filter-button"
                onClick={
                  resetFilter
                }
              >
                ↻ Reset Filter
              </button>

            </div>

            {invalidDateRange && (
              <div
                style={{
                  marginTop: "14px",
                  padding:
                    "12px 14px",
                  borderRadius:
                    "8px",
                  background:
                    "#fffaeb",
                  border:
                    "1px solid #fedf89",
                  color:
                    "#92400e",
                }}
              >
                ⚠️ Tanggal mulai
                tidak boleh lebih
                besar dari tanggal
                akhir.
              </div>
            )}

          </section>

          {/* ===============================================
              SUMMARY
          =============================================== */}

          <section className="content-card">

            <div className="card-heading">

              <div>
                <h2>
                  📊 Ringkasan Laporan
                </h2>

                <p>
                  {loading
                    ? "Mengambil data..."
                    : `${filteredTickets.length} tiket sesuai filter`}
                </p>
              </div>

            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(130px, 1fr))",
                gap: "12px",
              }}
            >

              {[
                [
                  "Total",
                  summary.total,
                ],
                [
                  "Pending",
                  summary.pending,
                ],
                [
                  "Open",
                  summary.open,
                ],
                [
                  "Assigned",
                  summary.assigned,
                ],
                [
                  "Progress",
                  summary.progress,
                ],
                [
                  "Done",
                  summary.done,
                ],
                [
                  "Close",
                  summary.close,
                ],
              ].map(
                ([label, value]) => (
                  <div
                    key={label}
                    style={{
                      border:
                        "1px solid #e5eaf1",
                      borderRadius:
                        "12px",
                      padding:
                        "16px",
                      background:
                        "#ffffff",
                    }}
                  >
                    <strong
                      style={{
                        fontSize:
                          "13px",
                        color:
                          "#475467",
                      }}
                    >
                      {label}
                    </strong>

                    <div
                      style={{
                        marginTop:
                          "8px",
                        fontSize:
                          "26px",
                        fontWeight: 800,
                        color:
                          "#172033",
                      }}
                    >
                      {loading
                        ? "..."
                        : value}
                    </div>
                  </div>
                )
              )}

            </div>

          </section>

          {/* ===============================================
              DATA TABLE
          =============================================== */}

          <section className="content-card">

            <div className="card-heading">

              <div>
                <h2>
                  📋 Data Laporan Tiket
                </h2>

                <p>
                  {loading
                    ? "Memuat data tiket..."
                    : `${filteredTickets.length} tiket ditampilkan`}
                </p>
              </div>

              {!loading &&
                filteredTickets.length >
                  0 && (
                  <div
                    style={{
                      fontSize:
                        "13px",
                      color:
                        "#667085",
                    }}
                  >
                    Periode:{" "}
                    <strong>
                      {reportPeriod}
                    </strong>
                  </div>
                )}

            </div>

            <div className="table-wrapper">

              <table>

                <thead>
                  <tr>
                    <th>No</th>
                    <th>Kode</th>
                    <th>Judul</th>
                    <th>Pelapor</th>
                    <th>
                      Department
                    </th>
                    <th>Area</th>
                    <th>
                      Teknisi ID
                    </th>
                    <th>
                      Prioritas
                    </th>
                    <th>Status</th>
                    <th>Tanggal</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (
                    <tr>
                      <td
                        colSpan="10"
                        style={{
                          textAlign:
                            "center",
                          padding:
                            "30px",
                        }}
                      >
                        ⏳ Memuat data
                        tiket...
                      </td>
                    </tr>
                  ) : filteredTickets.length ===
                    0 ? (
                    <tr>
                      <td
                        colSpan="10"
                        style={{
                          textAlign:
                            "center",
                          padding:
                            "40px",
                        }}
                      >
                        <div
                          style={{
                            fontSize:
                              "30px",
                            marginBottom:
                              "8px",
                          }}
                        >
                          📭
                        </div>

                        <strong>
                          Tidak ada tiket
                        </strong>

                        <div
                          style={{
                            marginTop:
                              "5px",
                            color:
                              "#667085",
                          }}
                        >
                          Tidak ada
                          tiket yang
                          sesuai
                          dengan
                          filter yang
                          dipilih.
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map(
                      (
                        ticket,
                        index
                      ) => (
                        <tr
                          key={
                            ticket.id
                          }
                        >

                          <td>
                            {index + 1}
                          </td>

                          <td>
                            <strong className="code-text">
                              {ticket.code ||
                                "-"}
                            </strong>
                          </td>

                          <td
                            style={{
                              minWidth:
                                "220px",
                            }}
                          >
                            {ticket.title ||
                              "-"}
                          </td>

                          <td>
                            {ticket.reporter ||
                              "-"}
                          </td>

                          <td>
                            {ticket.department ||
                              "-"}
                          </td>

                          <td>
                            {ticket.area ||
                              "-"}
                          </td>

                          <td
                            style={{
                              maxWidth:
                                "180px",
                              wordBreak:
                                "break-all",
                            }}
                          >
                            {ticket.technician_id ||
                              "-"}
                          </td>

                          <td>
                            <span
                              style={getPriorityStyle(
                                ticket.priority
                              )}
                            >
                              {ticket.priority ||
                                "-"}
                            </span>
                          </td>

                          <td>
                            <span
                              className={getStatusClass(
                                ticket.status
                              )}
                            >
                              {ticket.status ||
                                "-"}
                            </span>
                          </td>

                          <td
                            style={{
                              whiteSpace:
                                "nowrap",
                            }}
                          >
                            {formatDate(
                              ticket.created_at
                            )}
                          </td>

                        </tr>
                      )
                    )
                  )}

                </tbody>

              </table>

            </div>

          </section>

        </>
      )}

      {/* ===================================================
          EMAIL VIEW
      =================================================== */}

      {activeView ===
        "email" && (
        <>

          {/* ===============================================
              EMAIL PAGE HEADER
          =============================================== */}

          <section
            className="content-card"
            style={{
              marginBottom:
                "18px",
              background:
                "linear-gradient(135deg, #f7fbff 0%, #eef6ff 100%)",
              border:
                "1px solid #d9eaff",
            }}
          >

            <div
              style={{
                display:
                  "flex",
                alignItems:
                  "flex-start",
                justifyContent:
                  "space-between",
                gap: "20px",
                flexWrap:
                  "wrap",
              }}
            >

              <div
                style={{
                  display:
                    "flex",
                  alignItems:
                    "flex-start",
                  gap: "14px",
                }}
              >

                <div
                  style={{
                    width:
                      "52px",
                    height:
                      "52px",
                    borderRadius:
                      "14px",
                    background:
                      "#ffffff",
                    border:
                      "1px solid #d7e8fb",
                    display:
                      "flex",
                    alignItems:
                      "center",
                    justifyContent:
                      "center",
                    fontSize:
                      "24px",
                    flexShrink: 0,
                  }}
                >
                  📧
                </div>

                <div>

                  <div
                    className="eyebrow"
                    style={{
                      marginBottom:
                        "5px",
                    }}
                  >
                    LAPORAN TIKET
                  </div>

                  <h2
                    style={{
                      margin:
                        "0 0 6px",
                    }}
                  >
                    Kirim Laporan
                    Email
                  </h2>

                  <p
                    style={{
                      margin: 0,
                      color:
                        "#667085",
                      lineHeight:
                        1.6,
                      fontSize:
                        "14px",
                    }}
                  >
                    Siapkan laporan tiket
                    berdasarkan filter
                    yang sedang aktif,
                    lalu buka Gmail
                    untuk mengirimkannya.
                  </p>

                </div>

              </div>

              <button
                type="button"
                className="secondary-button"
                onClick={
                  openReportView
                }
              >
                ← Kembali ke
                Laporan Tiket
              </button>

            </div>

          </section>

          {/* ===============================================
              ACTIVE FILTER SUMMARY
          =============================================== */}

          <section className="content-card">

            <div className="card-heading">

              <div>
                <h2>
                  🎯 Filter Laporan
                  Aktif
                </h2>

                <p>
                  Laporan email akan
                  menggunakan data
                  berdasarkan filter
                  berikut.
                </p>
              </div>

              <span
                style={{
                  display:
                    "inline-flex",
                  alignItems:
                    "center",
                  padding:
                    "7px 11px",
                  borderRadius:
                    "999px",
                  background:
                    "#eaf8ef",
                  color:
                    "#16803c",
                  fontSize:
                    "12px",
                  fontWeight: 700,
                  whiteSpace:
                    "nowrap",
                }}
              >
                {filteredTickets.length}{" "}
                Tiket
              </span>

            </div>

            <div
              style={{
                display:
                  "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "12px",
              }}
            >

              <div
                style={{
                  padding:
                    "13px 14px",
                  border:
                    "1px solid #e5eaf1",
                  borderRadius:
                    "10px",
                  background:
                    "#fafcff",
                }}
              >
                <small
                  style={{
                    color:
                      "#667085",
                  }}
                >
                  Periode
                </small>

                <strong
                  style={{
                    display:
                      "block",
                    marginTop:
                      "4px",
                    color:
                      "#172033",
                  }}
                >
                  {reportPeriod}
                </strong>
              </div>

              <div
                style={{
                  padding:
                    "13px 14px",
                  border:
                    "1px solid #e5eaf1",
                  borderRadius:
                    "10px",
                  background:
                    "#fafcff",
                }}
              >
                <small
                  style={{
                    color:
                      "#667085",
                  }}
                >
                  Status
                </small>

                <strong
                  style={{
                    display:
                      "block",
                    marginTop:
                      "4px",
                    color:
                      "#172033",
                  }}
                >
                  {status}
                </strong>
              </div>

              <div
                style={{
                  padding:
                    "13px 14px",
                  border:
                    "1px solid #e5eaf1",
                  borderRadius:
                    "10px",
                  background:
                    "#fafcff",
                }}
              >
                <small
                  style={{
                    color:
                      "#667085",
                  }}
                >
                  Teknisi
                </small>

                <strong
                  style={{
                    display:
                      "block",
                    marginTop:
                      "4px",
                    color:
                      "#172033",
                    wordBreak:
                      "break-word",
                  }}
                >
                  {technician}
                </strong>
              </div>

              <div
                style={{
                  padding:
                    "13px 14px",
                  border:
                    "1px solid #e5eaf1",
                  borderRadius:
                    "10px",
                  background:
                    "#fafcff",
                }}
              >
                <small
                  style={{
                    color:
                      "#667085",
                  }}
                >
                  Prioritas
                </small>

                <strong
                  style={{
                    display:
                      "block",
                    marginTop:
                      "4px",
                    color:
                      "#172033",
                  }}
                >
                  {priority}
                </strong>
              </div>

              <div
                style={{
                  padding:
                    "13px 14px",
                  border:
                    "1px solid #e5eaf1",
                  borderRadius:
                    "10px",
                  background:
                    "#fafcff",
                }}
              >
                <small
                  style={{
                    color:
                      "#667085",
                  }}
                >
                  Department
                </small>

                <strong
                  style={{
                    display:
                      "block",
                    marginTop:
                      "4px",
                    color:
                      "#172033",
                    wordBreak:
                      "break-word",
                  }}
                >
                  {department}
                </strong>
              </div>

            </div>

          </section>

          {/* ===============================================
              EMAIL AREA
          =============================================== */}

          <section
            className="email-layout"
            style={{
              marginTop:
                "18px",
            }}
          >

            {/* =============================================
                EMAIL CARD
            ============================================= */}

            <div className="content-card email-card">

              <div className="email-header">

                <div className="email-icon">
                  📧
                </div>

                <div>
                  <h2>
                    Kirim Laporan Email
                  </h2>

                  <p>
                    Masukkan alamat email
                    penerima. Subject dan isi
                    laporan akan dibuat otomatis
                    berdasarkan filter aktif.
                  </p>
                </div>

              </div>

              {/* RECIPIENT */}

              <div
                className="email-field"
                style={{
                  marginBottom:
                    "18px",
                }}
              >

                <label>
                  Email Penerima
                </label>

                <input
                  type="email"
                  value={
                    recipientEmail
                  }
                  onChange={(e) => {
                    setRecipientEmail(
                      e.target.value
                    );

                    setSendError("");
                    setSendSuccess("");
                  }}
                  placeholder="contoh: manager@bsp.co.id"
                  disabled={
                    sendingEmail
                  }
                  autoComplete="email"
                  spellCheck="false"
                />

                <small
                  style={{
                    display:
                      "block",
                    marginTop:
                      "7px",
                    color:
                      "#667085",
                    lineHeight:
                      1.5,
                  }}
                >
                  Ketik alamat email
                  penerima secara
                  manual. Alamat email
                  ini tidak disimpan ke
                  database.
                </small>

              </div>

              {/* SUBJECT */}

              <div className="email-field">

                <label>
                  Subject
                </label>

                <div
                  className="email-input"
                  style={{
                    minHeight:
                      "44px",
                    display:
                      "flex",
                    alignItems:
                      "center",
                  }}
                >
                  {reportEmail.subject}
                </div>

              </div>

              {/* BODY */}

              <div className="email-field">

                <label>
                  Isi Email
                </label>

                <textarea
                  value={
                    reportEmail.body
                  }
                  readOnly
                  rows="24"
                  spellCheck="false"
                />

                <small
                  style={{
                    display:
                      "block",
                    marginTop:
                      "7px",
                    color:
                      "#667085",
                  }}
                >
                  Isi email dibuat
                  otomatis berdasarkan
                  data tiket dan filter
                  laporan saat ini.
                </small>

              </div>

              {/* ACTIONS */}

              <div className="email-actions">

                <button
                  type="button"
                  className="secondary-button"
                  onClick={
                    copyEmail
                  }
                  disabled={
                    sendingEmail
                  }
                >
                  {copied
                    ? "✓ Berhasil Disalin"
                    : "📋 Copy Email"}
                </button>

                <button
                  type="button"
                  className="primary-button"
                  onClick={
                    sendEmail
                  }
                  disabled={
                    sendingEmail ||
                    loading ||
                    invalidDateRange
                  }
                >
                  {sendingEmail
                    ? "⏳ Membuka Gmail..."
                    : "📤 Kirim Email"}
                </button>

              </div>

              {/* EMAIL NOTE */}

              <div
                style={{
                  marginTop:
                    "14px",
                  padding:
                    "12px 14px",
                  background:
                    "#f8fafc",
                  border:
                    "1px solid #e2e8f0",
                  borderRadius:
                    "8px",
                  fontSize:
                    "13px",
                  color:
                    "#475467",
                  lineHeight:
                    1.5,
                }}
              >
                <strong>
                  Catatan:
                </strong>{" "}
                tombol{" "}
                <strong>
                  Kirim Email
                </strong>{" "}
                akan membuka Gmail Web
                di tab baru. Penerima,
                subject, dan isi laporan
                sudah diisi otomatis.
                Gmail menggunakan akun
                Google yang sedang login
                di browser sebagai akun
                pengirim. Periksa kembali
                isi email lalu tekan{" "}
                <strong>
                  Kirim
                </strong>.
              </div>

            </div>

            {/* =============================================
                INFORMATION CARD
            ============================================= */}

            <div className="content-card">

              <h3>
                💡 Informasi Laporan
              </h3>

              <div className="info-list">

                <div>
                  <span>
                    📊
                  </span>

                  <p>
                    Laporan menggunakan
                    data tiket langsung
                    dari database
                    Supabase.
                  </p>
                </div>

                <div>
                  <span>
                    🔎
                  </span>

                  <p>
                    Filter yang dipilih
                    pada laporan akan
                    digunakan secara
                    otomatis untuk isi
                    email.
                  </p>
                </div>

                <div>
                  <span>
                    👤
                  </span>

                  <p>
                    Email penerima
                    dimasukkan langsung
                    oleh admin dan tidak
                    disimpan ke database.
                  </p>
                </div>

                <div>
                  <span>
                    📧
                  </span>

                  <p>
                    Subject dan isi
                    laporan dibuat
                    otomatis berdasarkan
                    filter aktif.
                  </p>
                </div>

                <div>
                  <span>
                    🔐
                  </span>

                  <p>
                    Sistem tidak menyimpan
                    password, SMTP
                    credential, atau API
                    key email di browser.
                  </p>
                </div>

                <div>
                  <span>
                    ⚠️
                  </span>

                  <p>
                    Jika laporan terlalu
                    panjang untuk dibuka
                    melalui Gmail Web,
                    gunakan tombol{" "}
                    <strong>
                      Copy Email
                    </strong>.
                  </p>
                </div>

                <div>
                  <span>
                    🚀
                  </span>

                  <p>
                    Pengiriman email dapat
                    dikembangkan menjadi
                    otomatis melalui
                    backend perusahaan
                    pada tahap berikutnya.
                  </p>
                </div>

              </div>

            </div>

          </section>

        </>
      )}

    </div>
  );
}

export default LaporanTiket;