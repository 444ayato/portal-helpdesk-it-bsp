import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { supabase } from "../../lib/supabaseClient";

function LogTicket() {
  // ============================================================
  // STATE
  // ============================================================

  const [logs, setLogs] = useState([]);
  const [technicians, setTechnicians] = useState([]);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [month, setMonth] = useState("Semua Bulan");
  const [technician, setTechnician] =
    useState("Semua Teknisi");

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const monthMap = {
    Januari: 0,
    Februari: 1,
    Maret: 2,
    April: 3,
    Mei: 4,
    Juni: 5,
    Juli: 6,
    Agustus: 7,
    September: 8,
    Oktober: 9,
    November: 10,
    Desember: 11,
  };

  // ============================================================
  // ACTION LABEL
  // ============================================================

  const getActionLabel = (action) => {
    switch (action) {
      case "CREATE":
        return "Tiket Dibuat";

      case "STATUS_CHANGE":
        return "Perubahan Status";

      case "TECHNICIAN_CHANGE":
        return "Perubahan Teknisi";

      case "UPDATE":
        return "Data Tiket Diperbarui";

      default:
        return action || "-";
    }
  };

  // ============================================================
  // ACTION CLASS
  // ============================================================

  const getActionClass = (action) => {
    switch (action) {
      case "CREATE":
        return "create";

      case "STATUS_CHANGE":
        return "status-change";

      case "TECHNICIAN_CHANGE":
        return "technician-change";

      case "UPDATE":
        return "update";

      default:
        return "default";
    }
  };

  // ============================================================
  // FORMAT DATE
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
      timeStyle: "medium",
    });
  };

  // ============================================================
  // GET DATE
  // ============================================================

  const getLogDate = (createdAt) => {
    if (!createdAt) {
      return null;
    }

    const date = new Date(createdAt);

    return Number.isNaN(date.getTime())
      ? null
      : date;
  };

  // ============================================================
  // FETCH TECHNICIANS
  //
  // Digunakan untuk filter teknisi.
  // ============================================================

  const fetchTechnicians = async () => {
    const { data, error } = await supabase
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
      .order("created_at", {
        ascending: true,
      });

    if (error) {
      console.error(
        "Gagal mengambil data teknisi:",
        error
      );

      setError(
        "Gagal mengambil data teknisi. " +
          error.message
      );

      setTechnicians([]);
      return;
    }

    setTechnicians(data || []);
  };

  // ============================================================
  // FETCH LOG TICKET
  //
  // ticket_logs
  //      ↓
  // ticket_id
  //      ↓
  // tickets
  //
  // ============================================================

  const fetchLogs = async () => {
    setError("");

    const { data, error } = await supabase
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
        )
      `)
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      console.error(
        "Gagal mengambil log tiket:",
        error
      );

      setError(
        "Gagal mengambil log tiket dari database. " +
          error.message
      );

      setLogs([]);
      return;
    }

    setLogs(data || []);
  };

  // ============================================================
  // LOAD DATA
  // ============================================================

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError("");

      await Promise.all([
        fetchLogs(),
        fetchTechnicians(),
      ]);

      setLoading(false);
    };

    loadData();
  }, []);

  // ============================================================
  // GET TECHNICIAN NAME
  // ============================================================

  const getTechnicianName = (technicianId) => {
    if (!technicianId) {
      return "-";
    }

    const technician = technicians.find(
      (item) =>
        String(item.id) ===
        String(technicianId)
    );

    if (!technician) {
      return "-";
    }

    return (
      technician.employees?.name ||
      "-"
    );
  };

  // ============================================================
  // GET PERFORMER
  //
  // Untuk sekarang performed_by adalah UUID auth user.
  //
  // Kalau nanti sudah ada relasi profiles/users,
  // fungsi ini bisa dikembangkan agar menampilkan
  // nama user.
  // ============================================================

  const getPerformer = (performedBy) => {
    if (!performedBy) {
      return "-";
    }

    return String(performedBy);
  };

  // ============================================================
  // FILTER LOG
  // ============================================================

  const filteredLogs = useMemo(() => {
    const keyword = search
      .trim()
      .toLowerCase();

    return logs.filter((log) => {
      // --------------------------------------------------------
      // DATE
      // --------------------------------------------------------

      const date = getLogDate(
        log.created_at
      );

      if (startDate && date) {
        const start =
          new Date(startDate);

        start.setHours(
          0,
          0,
          0,
          0
        );

        if (date < start) {
          return false;
        }
      }

      if (endDate && date) {
        const end =
          new Date(endDate);

        end.setHours(
          23,
          59,
          59,
          999
        );

        if (date > end) {
          return false;
        }
      }

      // --------------------------------------------------------
      // MONTH
      // --------------------------------------------------------

      if (
        month !== "Semua Bulan" &&
        date &&
        date.getMonth() !==
          monthMap[month]
      ) {
        return false;
      }

      // --------------------------------------------------------
      // TECHNICIAN
      // --------------------------------------------------------

      if (
        technician !==
        "Semua Teknisi"
      ) {
        const ticketTechnicianId =
          log.tickets?.technician_id;

        if (
          String(
            ticketTechnicianId
          ) !==
          String(technician)
        ) {
          return false;
        }
      }

      // --------------------------------------------------------
      // SEARCH
      // --------------------------------------------------------

      if (keyword) {
        const searchableText = [
          log.tickets?.code,
          log.tickets?.title,
          log.tickets?.reporter,
          log.tickets?.department,
          log.tickets?.area,
          log.tickets?.priority,
          log.tickets?.status,
          log.action,
          getActionLabel(
            log.action
          ),
          log.old_status,
          log.new_status,
          log.notes,
          log.performed_by,
          getTechnicianName(
            log.tickets?.technician_id
          ),
        ]
          .map((value) =>
            value === null ||
            value === undefined
              ? ""
              : String(value)
          )
          .join(" ")
          .toLowerCase();

        if (
          !searchableText.includes(
            keyword
          )
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    logs,
    startDate,
    endDate,
    month,
    technician,
    search,
    technicians,
  ]);

  // ============================================================
  // RESET FILTER
  // ============================================================

  const resetFilter = () => {
    setStartDate("");
    setEndDate("");
    setMonth("Semua Bulan");
    setTechnician("Semua Teknisi");
    setSearch("");
  };

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    const data = filteredLogs.map(
      (log, index) => ({
        No: index + 1,

        "Kode Tiket":
          log.tickets?.code || "-",

        "Judul Tiket":
          log.tickets?.title || "-",

        Aktivitas:
          getActionLabel(
            log.action
          ),

        Action:
          log.action || "-",

        "Status Lama":
          log.old_status || "-",

        "Status Baru":
          log.new_status || "-",

        Teknisi:
          getTechnicianName(
            log.tickets?.technician_id
          ),

        Pelapor:
          log.tickets?.reporter || "-",

        Department:
          log.tickets?.department ||
          "-",

        Area:
          log.tickets?.area || "-",

        Prioritas:
          log.tickets?.priority || "-",

        Catatan:
          log.notes || "-",

        "Dilakukan Oleh":
          getPerformer(
            log.performed_by
          ),

        "Tanggal Aktivitas":
          formatDateTime(
            log.created_at
          ),
      })
    );

    const worksheet =
      XLSX.utils.json_to_sheet(
        data
      );

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Log Ticket"
    );

    XLSX.writeFile(
      workbook,
      "Log-Ticket.xlsx"
    );
  };

  // ============================================================
  // EXPORT PDF
  // ============================================================

  const exportPDF = () => {
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    doc.setFontSize(16);

    doc.text(
      "Log Ticket - IT Helpdesk",
      14,
      15
    );

    doc.setFontSize(10);

    doc.text(
      `Total aktivitas: ${filteredLogs.length}`,
      14,
      22
    );

    autoTable(doc, {
      startY: 28,

      head: [[
        "No",
        "Kode",
        "Judul",
        "Aktivitas",
        "Status Lama",
        "Status Baru",
        "Teknisi",
        "Tanggal",
      ]],

      body: filteredLogs.map(
        (log, index) => [
          index + 1,

          log.tickets?.code ||
            "-",

          log.tickets?.title ||
            "-",

          getActionLabel(
            log.action
          ),

          log.old_status ||
            "-",

          log.new_status ||
            "-",

          getTechnicianName(
            log.tickets
              ?.technician_id
          ),

          formatDateTime(
            log.created_at
          ),
        ]
      ),

      styles: {
        fontSize: 7,
      },

      headStyles: {
        fontStyle: "bold",
      },
    });

    doc.save(
      "Log-Ticket.pdf"
    );
  };

  // ============================================================
  // SUMMARY
  // ============================================================

  const createCount =
    filteredLogs.filter(
      (log) =>
        log.action === "CREATE"
    ).length;

  const statusChangeCount =
    filteredLogs.filter(
      (log) =>
        log.action ===
        "STATUS_CHANGE"
    ).length;

  const technicianChangeCount =
    filteredLogs.filter(
      (log) =>
        log.action ===
        "TECHNICIAN_CHANGE"
    ).length;

  const updateCount =
    filteredLogs.filter(
      (log) =>
        log.action === "UPDATE"
    ).length;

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
            📝 Log Ticket
          </h1>

          <p>
            Riwayat seluruh aktivitas tiket helpdesk.
          </p>

        </div>

        <div className="action-group">

          <button
            type="button"
            className="excel-button"
            onClick={
              exportExcel
            }
            disabled={
              loading ||
              filteredLogs.length === 0
            }
          >
            📊 Export Excel
          </button>

          <button
            type="button"
            className="pdf-button"
            onClick={
              exportPDF
            }
            disabled={
              loading ||
              filteredLogs.length === 0
            }
          >
            📄 Export PDF
          </button>

        </div>

      </div>

      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && (
        <div className="login-error">
          ⚠️ {error}
        </div>
      )}

      {/* ======================================================
          SUMMARY
      ====================================================== */}

      <div className="ticket-summary-grid">

        <div className="ticket-summary-card blue">

          <div className="summary-icon">
            📝
          </div>

          <div>
            <strong>
              {filteredLogs.length}
            </strong>

            <span>
              Total Aktivitas
            </span>
          </div>

        </div>

        <div className="ticket-summary-card green">

          <div className="summary-icon">
            🎫
          </div>

          <div>
            <strong>
              {createCount}
            </strong>

            <span>
              Tiket Dibuat
            </span>
          </div>

        </div>

        <div className="ticket-summary-card orange">

          <div className="summary-icon">
            🔄
          </div>

          <div>
            <strong>
              {statusChangeCount}
            </strong>

            <span>
              Perubahan Status
            </span>
          </div>

        </div>

        <div className="ticket-summary-card purple">

          <div className="summary-icon">
            👤
          </div>

          <div>
            <strong>
              {technicianChangeCount}
            </strong>

            <span>
              Perubahan Teknisi
            </span>
          </div>

        </div>

        <div className="ticket-summary-card gray">

          <div className="summary-icon">
            ✏️
          </div>

          <div>
            <strong>
              {updateCount}
            </strong>

            <span>
              Update Data
            </span>
          </div>

        </div>

      </div>

      {/* ======================================================
          FILTER
      ====================================================== */}

      <section className="content-card">

        <div className="filter-grid ticket-filter">

          {/* --------------------------------------------------
              SEARCH
          -------------------------------------------------- */}

          <div
            className="form-group"
            style={{
              gridColumn:
                "1 / -1",
            }}
          >

            <label>
              Cari Aktivitas
            </label>

            <input
              type="text"
              placeholder="Cari kode tiket, judul, teknisi, aktivitas, catatan..."
              value={search}
              onChange={(e) =>
                setSearch(
                  e.target.value
                )
              }
            />

          </div>

          {/* --------------------------------------------------
              START DATE
          -------------------------------------------------- */}

          <div className="form-group">

            <label>
              Dari Tanggal
            </label>

            <input
              type="date"
              value={startDate}
              onChange={(e) =>
                setStartDate(
                  e.target.value
                )
              }
            />

          </div>

          {/* --------------------------------------------------
              END DATE
          -------------------------------------------------- */}

          <div className="form-group">

            <label>
              Sampai Tanggal
            </label>

            <input
              type="date"
              value={endDate}
              onChange={(e) =>
                setEndDate(
                  e.target.value
                )
              }
            />

          </div>

          {/* --------------------------------------------------
              MONTH
          -------------------------------------------------- */}

          <div className="form-group">

            <label>
              Bulan
            </label>

            <select
              value={month}
              onChange={(e) =>
                setMonth(
                  e.target.value
                )
              }
            >

              <option>
                Semua Bulan
              </option>

              <option>
                Januari
              </option>

              <option>
                Februari
              </option>

              <option>
                Maret
              </option>

              <option>
                April
              </option>

              <option>
                Mei
              </option>

              <option>
                Juni
              </option>

              <option>
                Juli
              </option>

              <option>
                Agustus
              </option>

              <option>
                September
              </option>

              <option>
                Oktober
              </option>

              <option>
                November
              </option>

              <option>
                Desember
              </option>

            </select>

          </div>

          {/* --------------------------------------------------
              TECHNICIAN
          -------------------------------------------------- */}

          <div className="form-group">

            <label>
              Teknisi
            </label>

            <select
              value={
                technician
              }
              onChange={(e) =>
                setTechnician(
                  e.target.value
                )
              }
            >

              <option value="Semua Teknisi">
                Semua Teknisi
              </option>

              {technicians.map(
                (tech) => (
                  <option
                    key={
                      tech.id
                    }
                    value={
                      tech.id
                    }
                  >
                    {tech.employees
                      ?.name ||
                      "Teknisi"}

                    {tech.employees
                      ?.badge
                      ? ` — ${tech.employees.badge}`
                      : ""}
                  </option>
                )
              )}

            </select>

          </div>

          {/* --------------------------------------------------
              FILTER BUTTON
          -------------------------------------------------- */}

          <button
            type="button"
            className="primary-button filter-button"
            onClick={() => {
              // Filter berjalan otomatis melalui useMemo.
              // Tombol ini sengaja tidak melakukan query ulang.
              setSearch(
                (value) =>
                  value
              );
            }}
          >
            🔍 Filter
          </button>

          {/* --------------------------------------------------
              RESET BUTTON
          -------------------------------------------------- */}

          <button
            type="button"
            className="secondary-button filter-button"
            onClick={
              resetFilter
            }
          >
            ↻ Reset
          </button>

        </div>

      </section>

      {/* ======================================================
          TABLE
      ====================================================== */}

      <section className="content-card">

        <div className="card-heading">

          <div>

            <h2>
              📋 Riwayat Aktivitas Tiket
            </h2>

            <p>
              {loading
                ? "Memuat data..."
                : `${filteredLogs.length} aktivitas ditemukan`}
            </p>

          </div>

        </div>

        <div className="table-wrapper">

          <table>

            <thead>

              <tr>

                <th>
                  No
                </th>

                <th>
                  Kode
                </th>

                <th>
                  Judul
                </th>

                <th>
                  Aktivitas
                </th>

                <th>
                  Status Lama
                </th>

                <th>
                  Status Baru
                </th>

                <th>
                  Teknisi
                </th>

                <th>
                  Catatan
                </th>

                <th>
                  Dilakukan Oleh
                </th>

                <th>
                  Tanggal
                </th>

              </tr>

            </thead>

            <tbody>

              {/* ------------------------------------------------
                  LOADING
              ------------------------------------------------ */}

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
                    Memuat log tiket...
                  </td>

                </tr>

              ) : filteredLogs.length ===
                0 ? (

                /* ----------------------------------------------
                   EMPTY
                ---------------------------------------------- */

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
                    Tidak ada aktivitas tiket
                    ditemukan.
                  </td>

                </tr>

              ) : (

                /* ----------------------------------------------
                   DATA
                ---------------------------------------------- */

                filteredLogs.map(
                  (log, index) => {

                    const actionClass =
                      getActionClass(
                        log.action
                      );

                    return (
                      <tr
                        key={
                          log.id
                        }
                      >

                        {/* NO */}

                        <td>
                          {index + 1}
                        </td>

                        {/* KODE */}

                        <td>

                          <strong className="code-text">
                            {log.tickets
                              ?.code ||
                              "-"}
                          </strong>

                        </td>

                        {/* JUDUL */}

                        <td>

                          <strong>
                            {log.tickets
                              ?.title ||
                              "-"}
                          </strong>

                        </td>

                        {/* AKTIVITAS */}

                        <td>

                          <span
                            className={`ticket-log-action action-${actionClass}`}
                          >
                            {getActionLabel(
                              log.action
                            )}
                          </span>

                        </td>

                        {/* OLD STATUS */}

                        <td>

                          {log.old_status ? (

                            <span
                              className={`ticket-status status-${String(
                                log.old_status
                              )
                                .toLowerCase()
                                .replace(
                                  /\s+/g,
                                  "-"
                                )}`}
                            >
                              {
                                log.old_status
                              }
                            </span>

                          ) : (
                            "-"
                          )}

                        </td>

                        {/* NEW STATUS */}

                        <td>

                          {log.new_status ? (

                            <span
                              className={`ticket-status status-${String(
                                log.new_status
                              )
                                .toLowerCase()
                                .replace(
                                  /\s+/g,
                                  "-"
                                )}`}
                            >
                              {
                                log.new_status
                              }
                            </span>

                          ) : (
                            "-"
                          )}

                        </td>

                        {/* TEKNISI */}

                        <td>
                          {getTechnicianName(
                            log.tickets
                              ?.technician_id
                          )}
                        </td>

                        {/* CATATAN */}

                        <td>
                          {log.notes ||
                            "-"}
                        </td>

                        {/* PERFORMED BY */}

                        <td>

                          <span
                            title={
                              log.performed_by ||
                              ""
                            }
                          >
                            {getPerformer(
                              log.performed_by
                            )}
                          </span>

                        </td>

                        {/* DATE */}

                        <td>
                          {formatDateTime(
                            log.created_at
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

export default LogTicket;