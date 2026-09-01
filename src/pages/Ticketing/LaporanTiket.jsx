import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";

function LaporanTiket() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("Semua Status");
  const [technician, setTechnician] =
    useState("Semua Teknisi");
  const [priority, setPriority] =
    useState("Semua Prioritas");
  const [department, setDepartment] =
    useState("Semua Department");

  const [copied, setCopied] = useState(false);

  /*
   * =========================================================
   * AMBIL DATA TICKET DARI SUPABASE
   * =========================================================
   */
  useEffect(() => {
    let mounted = true;

    const fetchTickets = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const { data, error } = await supabase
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

        if (mounted) {
          setTickets(data || []);
        }
      } catch (error) {
        console.error(
          "Gagal mengambil data laporan tiket:",
          error
        );

        if (mounted) {
          setErrorMessage(
            error?.message ||
              "Gagal mengambil data laporan tiket dari database."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchTickets();

    return () => {
      mounted = false;
    };
  }, []);

  /*
   * =========================================================
   * FORMAT TANGGAL
   * =========================================================
   */
  const formatDate = (value) => {
    if (!value) {
      return "-";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  /*
   * =========================================================
   * FORMAT TANGGAL UNTUK FILTER
   * =========================================================
   */
  const getDateOnly = (value) => {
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
  };

  /*
   * =========================================================
   * NORMALISASI NILAI
   * =========================================================
   */
  const normalize = (value) => {
    if (
      value === null ||
      value === undefined
    ) {
      return "";
    }

    return String(value).trim();
  };

  /*
   * =========================================================
   * DATA PILIHAN FILTER
   * =========================================================
   */
  const statusOptions = useMemo(() => {
    const values = tickets
      .map((ticket) =>
        normalize(ticket.status)
      )
      .filter(Boolean);

    return [...new Set(values)];
  }, [tickets]);

  const technicianOptions = useMemo(() => {
    const values = tickets
      .map((ticket) =>
        normalize(ticket.technician_id)
      )
      .filter(Boolean);

    return [...new Set(values)];
  }, [tickets]);

  const priorityOptions = useMemo(() => {
    const values = tickets
      .map((ticket) =>
        normalize(ticket.priority)
      )
      .filter(Boolean);

    return [...new Set(values)];
  }, [tickets]);

  const departmentOptions = useMemo(() => {
    const values = tickets
      .map((ticket) =>
        normalize(ticket.department)
      )
      .filter(Boolean);

    return [...new Set(values)];
  }, [tickets]);

  /*
   * =========================================================
   * FILTER TICKET
   * =========================================================
   */
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const ticketDate = getDateOnly(
        ticket.created_at
      );

      if (
        startDate &&
        ticketDate &&
        ticketDate < startDate
      ) {
        return false;
      }

      if (
        endDate &&
        ticketDate &&
        ticketDate > endDate
      ) {
        return false;
      }

      if (
        status !== "Semua Status" &&
        normalize(ticket.status) !== status
      ) {
        return false;
      }

      if (
        technician !== "Semua Teknisi" &&
        normalize(ticket.technician_id) !==
          technician
      ) {
        return false;
      }

      if (
        priority !== "Semua Prioritas" &&
        normalize(ticket.priority) !==
          priority
      ) {
        return false;
      }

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
  ]);

  /*
   * =========================================================
   * REKAP LAPORAN
   * =========================================================
   */
  const summary = useMemo(() => {
    const total = filteredTickets.length;

    const pending = filteredTickets.filter(
      (ticket) =>
        normalize(ticket.status).toLowerCase() ===
        "pending"
    ).length;

    const open = filteredTickets.filter(
      (ticket) =>
        normalize(ticket.status).toLowerCase() ===
        "open"
    ).length;

    const assigned = filteredTickets.filter(
      (ticket) =>
        normalize(ticket.status).toLowerCase() ===
        "assigned"
    ).length;

    const progress = filteredTickets.filter(
      (ticket) =>
        normalize(ticket.status).toLowerCase() ===
        "progress"
    ).length;

    const done = filteredTickets.filter(
      (ticket) =>
        normalize(ticket.status).toLowerCase() ===
        "done"
    ).length;

    const close = filteredTickets.filter(
      (ticket) =>
        normalize(ticket.status).toLowerCase() ===
        "close"
    ).length;

    return {
      total,
      pending,
      open,
      assigned,
      progress,
      done,
      close,
    };
  }, [filteredTickets]);

  /*
   * =========================================================
   * TEMPLATE EMAIL OTOMATIS
   * =========================================================
   */
  const reportEmail = useMemo(() => {
    let period = "Semua Periode";

    if (startDate && endDate) {
      period = `${startDate} s/d ${endDate}`;
    } else if (startDate) {
      period = `Mulai ${startDate}`;
    } else if (endDate) {
      period = `Sampai ${endDate}`;
    }

    const subject =
      `Laporan Tiket Helpdesk - ${period}`;

    const body = `Yth. Manajemen,

Berikut adalah laporan tiket helpdesk untuk periode ${period}.

RINGKASAN TIKET
-------------------------
Total Tiket : ${summary.total}
Pending     : ${summary.pending}
Open        : ${summary.open}
Assigned    : ${summary.assigned}
Progress    : ${summary.progress}
Done        : ${summary.done}
Close       : ${summary.close}

Laporan ini dibuat berdasarkan data tiket yang tersedia pada sistem IT Helpdesk.

Demikian laporan ini disampaikan.

Terima kasih.`;

    return {
      subject,
      body,
    };
  }, [
    startDate,
    endDate,
    summary,
  ]);

  /*
   * =========================================================
   * COPY EMAIL
   * =========================================================
   */
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(
        `Subject: ${reportEmail.subject}\n\n${reportEmail.body}`
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error(
        "Gagal menyalin email:",
        error
      );

      alert("Gagal menyalin email.");
    }
  };

  /*
   * =========================================================
   * RESET FILTER
   * =========================================================
   */
  const resetFilter = () => {
    setStartDate("");
    setEndDate("");
    setStatus("Semua Status");
    setTechnician("Semua Teknisi");
    setPriority("Semua Prioritas");
    setDepartment("Semua Department");
  };

  /*
   * =========================================================
   * STATUS CLASS
   * =========================================================
   */
  const getStatusClass = (value) => {
    const normalized = normalize(value)
      .toLowerCase()
      .replace(/\s+/g, "-");

    return `ticket-status status-${normalized}`;
  };

  /*
   * =========================================================
   * RENDER
   * =========================================================
   */
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            TICKETING
          </div>

          <h1>📨 Laporan Tiket</h1>

          <p>
            Rekap dan template laporan tiket
            helpdesk berdasarkan data database.
          </p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={copyEmail}
          disabled={loading}
        >
          {copied
            ? "✓ Berhasil Disalin"
            : "📋 Copy Email"}
        </button>
      </div>

      {errorMessage && (
        <section className="content-card">
          <div
            style={{
              color: "#b42318",
              background: "#fef3f2",
              border: "1px solid #fecdca",
              borderRadius: "8px",
              padding: "14px",
            }}
          >
            <strong>
              Gagal mengambil data laporan
            </strong>

            <p
              style={{
                marginBottom: 0,
              }}
            >
              {errorMessage}
            </p>
          </div>
        </section>
      )}

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>🔎 Filter Laporan</h2>

            <p>
              Gunakan filter untuk membuat laporan
              berdasarkan data tiket.
            </p>
          </div>
        </div>

        <div className="filter-grid ticket-filter">
          <div className="form-group">
            <label>Dari Tanggal</label>

            <input
              type="date"
              value={startDate}
              onChange={(e) =>
                setStartDate(e.target.value)
              }
            />
          </div>

          <div className="form-group">
            <label>Sampai Tanggal</label>

            <input
              type="date"
              value={endDate}
              onChange={(e) =>
                setEndDate(e.target.value)
              }
            />
          </div>

          <div className="form-group">
            <label>Status</label>

            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value)
              }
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

          <div className="form-group">
            <label>Teknisi</label>

            <select
              value={technician}
              onChange={(e) =>
                setTechnician(e.target.value)
              }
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

          <div className="form-group">
            <label>Prioritas</label>

            <select
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value)
              }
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

          <div className="form-group">
            <label>Department</label>

            <select
              value={department}
              onChange={(e) =>
                setDepartment(e.target.value)
              }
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

          <button
            type="button"
            className="secondary-button filter-button"
            onClick={resetFilter}
          >
            ↻ Reset
          </button>
        </div>
      </section>

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>📊 Ringkasan Laporan</h2>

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
          <div className="content-card">
            <strong>Total</strong>
            <h2>{summary.total}</h2>
          </div>

          <div className="content-card">
            <strong>Pending</strong>
            <h2>{summary.pending}</h2>
          </div>

          <div className="content-card">
            <strong>Open</strong>
            <h2>{summary.open}</h2>
          </div>

          <div className="content-card">
            <strong>Assigned</strong>
            <h2>{summary.assigned}</h2>
          </div>

          <div className="content-card">
            <strong>Progress</strong>
            <h2>{summary.progress}</h2>
          </div>

          <div className="content-card">
            <strong>Done</strong>
            <h2>{summary.done}</h2>
          </div>

          <div className="content-card">
            <strong>Close</strong>
            <h2>{summary.close}</h2>
          </div>
        </div>
      </section>

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>📋 Data Laporan Tiket</h2>

            <p>
              {loading
                ? "Memuat data tiket..."
                : `${filteredTickets.length} tiket`}
            </p>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Kode</th>
                <th>Judul</th>
                <th>Pelapor</th>
                <th>Department</th>
                <th>Area</th>
                <th>Teknisi ID</th>
                <th>Prioritas</th>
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
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Memuat data tiket...
                  </td>
                </tr>
              ) : filteredTickets.length ===
                0 ? (
                <tr>
                  <td
                    colSpan="10"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada tiket yang
                    sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredTickets.map(
                  (ticket, index) => (
                    <tr key={ticket.id}>
                      <td>{index + 1}</td>

                      <td>
                        <strong className="code-text">
                          {ticket.code ||
                            "-"}
                        </strong>
                      </td>

                      <td>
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

                      <td>
                        {ticket.technician_id ||
                          "-"}
                      </td>

                      <td>
                        {ticket.priority ||
                          "-"}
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

                      <td>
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

      <section className="email-layout">
        <div className="content-card email-card">
          <div className="email-header">
            <div className="email-icon">
              📧
            </div>

            <div>
              <h2>
                Template Email Laporan
              </h2>

              <p>
                Template otomatis berdasarkan
                hasil laporan yang sedang
                ditampilkan.
              </p>
            </div>
          </div>

          <div className="email-field">
            <label>Subject</label>

            <div className="email-input">
              {reportEmail.subject}
            </div>
          </div>

          <div className="email-field">
            <label>Isi Email</label>

            <textarea
              value={reportEmail.body}
              readOnly
              rows="16"
            />
          </div>

          <div className="email-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={copyEmail}
            >
              {copied
                ? "✓ Berhasil Disalin"
                : "📋 Copy Email"}
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={() =>
                alert(
                  "Fitur pengiriman email belum dikonfigurasi. Untuk saat ini gunakan tombol Copy Email."
                )
              }
            >
              📤 Kirim Email
            </button>
          </div>
        </div>

        <div className="content-card">
          <h3>💡 Informasi</h3>

          <div className="info-list">
            <div>
              <span>📊</span>

              <p>
                Laporan menggunakan data tiket
                langsung dari database Supabase.
              </p>
            </div>

            <div>
              <span>🔎</span>

              <p>
                Gunakan filter tanggal, status,
                teknisi, prioritas, dan
                department untuk mempersempit
                laporan.
              </p>
            </div>

            <div>
              <span>📨</span>

              <p>
                Gunakan tombol Copy Email untuk
                menyalin subject dan isi laporan
                ke aplikasi email.
              </p>
            </div>

            <div>
              <span>🚀</span>

              <p>
                Pengiriman email otomatis dapat
                ditambahkan setelah SMTP atau
                layanan email backend dikonfigurasi.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default LaporanTiket;