import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { supabase } from "../../lib/supabaseClient";

function LogPhone() {
  const [month, setMonth] = useState("Semua Bulan");
  const [year, setYear] = useState("2026");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [phoneLogs, setPhoneLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);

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
  // AMBIL DATA LOG TELEPON DARI SUPABASE
  // ============================================================

  const fetchPhoneLogs = async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("phone_logs")
      .select(`
        id,
        log_date,
        log_time,
        caller,
        caller_number,
        destination,
        destination_number,
        description,
        officer_id,
        created_at
      `)
      .order("log_date", { ascending: false })
      .order("log_time", { ascending: false });

    if (error) {
      console.error(
        "Gagal mengambil data log telepon:",
        error
      );

      setError(
        "Gagal mengambil data log telepon dari database. " +
          error.message
      );

      setPhoneLogs([]);
      setFilteredLogs([]);
      setLoading(false);

      return;
    }

    setPhoneLogs(data || []);
    setFilteredLogs(data || []);
    setLoading(false);
  };

  // ============================================================
  // LOAD DATA SAAT HALAMAN DIBUKA
  // ============================================================

  useEffect(() => {
    fetchPhoneLogs();
  }, []);

  // ============================================================
  // FILTER
  // ============================================================

  const applyFilter = () => {
    const result = phoneLogs.filter((log) => {
      const date = new Date(`${log.log_date}T00:00:00`);

      if (Number.isNaN(date.getTime())) {
        return false;
      }

      if (
        year &&
        year !== "Semua Tahun" &&
        date.getFullYear() !== Number(year)
      ) {
        return false;
      }

      if (
        month !== "Semua Bulan" &&
        date.getMonth() !== monthMap[month]
      ) {
        return false;
      }

      if (
        startDate &&
        log.log_date < startDate
      ) {
        return false;
      }

      if (
        endDate &&
        log.log_date > endDate
      ) {
        return false;
      }

      return true;
    });

    setFilteredLogs(result);
  };

  // ============================================================
  // RESET FILTER
  // ============================================================

  const resetFilter = () => {
    setMonth("Semua Bulan");
    setYear("2026");
    setStartDate("");
    setEndDate("");
    setFilteredLogs(phoneLogs);
  };

  // ============================================================
  // FORMAT TANGGAL
  // ============================================================

  const formatDate = (date) => {
    if (!date) {
      return "-";
    }

    const value = new Date(`${date}T00:00:00`);

    if (Number.isNaN(value.getTime())) {
      return date;
    }

    return value.toLocaleDateString("id-ID");
  };

  // ============================================================
  // FORMAT JAM
  // ============================================================

  const formatTime = (time) => {
    if (!time) {
      return "-";
    }

    return String(time).substring(0, 5);
  };

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    const data = filteredLogs.map(
      (log, index) => ({
        No: index + 1,
        Tanggal: log.log_date || "",
        Jam: formatTime(log.log_time),
        Penelepon: log.caller || "",
        "No Penelepon": log.caller_number || "",
        Tujuan: log.destination || "",
        "No Tujuan": log.destination_number || "",
        Keterangan: log.description || "",
        "ID Petugas": log.officer_id || "",
      })
    );

    const worksheet =
      XLSX.utils.json_to_sheet(data);

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Log Telepon"
    );

    XLSX.writeFile(
      workbook,
      "Log-Telepon.xlsx"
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
      "Log Telepon - IT Helpdesk",
      14,
      15
    );

    doc.setFontSize(10);

    doc.text(
      `Total data: ${filteredLogs.length}`,
      14,
      22
    );

    autoTable(doc, {
      startY: 28,

      head: [[
        "No",
        "Tanggal",
        "Jam",
        "Penelepon",
        "No Penelepon",
        "Tujuan",
        "No Tujuan",
        "Keterangan",
        "ID Petugas",
      ]],

      body: filteredLogs.map(
        (log, index) => [
          index + 1,
          log.log_date || "-",
          formatTime(log.log_time),
          log.caller || "-",
          log.caller_number || "-",
          log.destination || "-",
          log.destination_number || "-",
          log.description || "-",
          log.officer_id || "-",
        ]
      ),

      styles: {
        fontSize: 7,
      },
    });

    doc.save("Log-Telepon.pdf");
  };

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
            PHONEBOOK
          </div>

          <h1>📋 Log Telepon</h1>

          <p>
            Riwayat seluruh aktivitas telepon.
          </p>
        </div>

        <div className="action-group">

          <button
            type="button"
            className="excel-button"
            onClick={exportExcel}
            disabled={loading || filteredLogs.length === 0}
          >
            📊 Export Excel
          </button>

          <button
            type="button"
            className="pdf-button"
            onClick={exportPDF}
            disabled={loading || filteredLogs.length === 0}
          >
            📄 Export PDF
          </button>

        </div>
      </div>

      {/* ======================================================
          ERROR DATABASE
      ====================================================== */}

      {error && (
        <div className="login-error">
          ⚠️ {error}
        </div>
      )}

      {/* ======================================================
          FILTER
      ====================================================== */}

      <section className="content-card">

        <div className="filter-header">
          <h3>🔎 Filter Log Telepon</h3>
        </div>

        <div className="filter-grid">

          <div className="form-group">
            <label>Bulan</label>

            <select
              value={month}
              onChange={(e) =>
                setMonth(e.target.value)
              }
            >
              <option>Semua Bulan</option>
              <option>Januari</option>
              <option>Februari</option>
              <option>Maret</option>
              <option>April</option>
              <option>Mei</option>
              <option>Juni</option>
              <option>Juli</option>
              <option>Agustus</option>
              <option>September</option>
              <option>Oktober</option>
              <option>November</option>
              <option>Desember</option>
            </select>
          </div>

          <div className="form-group">
            <label>Tahun</label>

            <select
              value={year}
              onChange={(e) =>
                setYear(e.target.value)
              }
            >
              <option>Semua Tahun</option>
              <option>2026</option>
              <option>2025</option>
              <option>2024</option>
            </select>
          </div>

          <div className="form-group">
            <label>Start Date</label>

            <input
              type="date"
              value={startDate}
              onChange={(e) =>
                setStartDate(e.target.value)
              }
            />
          </div>

          <div className="form-group">
            <label>End Date</label>

            <input
              type="date"
              value={endDate}
              onChange={(e) =>
                setEndDate(e.target.value)
              }
            />
          </div>

          <button
            type="button"
            className="primary-button filter-button"
            onClick={applyFilter}
          >
            🔍 Filter
          </button>

          <button
            type="button"
            className="secondary-button filter-button"
            onClick={resetFilter}
          >
            ↻ Reset
          </button>

        </div>
      </section>

      {/* ======================================================
          DATA
      ====================================================== */}

      <section className="content-card">

        <div className="card-heading">

          <div>
            <h2>📞 Data Log Telepon</h2>

            <p>
              {loading
                ? "Memuat data..."
                : `${filteredLogs.length} data ditemukan`}
            </p>
          </div>

        </div>

        <div className="table-wrapper">

          <table>

            <thead>
              <tr>
                <th>No</th>
                <th>Tanggal</th>
                <th>Jam</th>
                <th>Penelepon</th>
                <th>No Penelepon</th>
                <th>Tujuan</th>
                <th>No Tujuan</th>
                <th>Keterangan</th>
                <th>Petugas</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td
                    colSpan="9"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Memuat data log telepon...
                  </td>
                </tr>

              ) : filteredLogs.length === 0 ? (

                <tr>
                  <td
                    colSpan="9"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada data ditemukan.
                  </td>
                </tr>

              ) : (

                filteredLogs.map(
                  (log, index) => (

                    <tr key={log.id}>

                      <td>
                        {index + 1}
                      </td>

                      <td>
                        {formatDate(log.log_date)}
                      </td>

                      <td>
                        {formatTime(log.log_time)}
                      </td>

                      <td>
                        {log.caller || "-"}
                      </td>

                      <td>
                        {log.caller_number || "-"}
                      </td>

                      <td>
                        {log.destination || "-"}
                      </td>

                      <td>
                        {log.destination_number || "-"}
                      </td>

                      <td>
                        {log.description || "-"}
                      </td>

                      <td>
                        {log.officer_id || "-"}
                      </td>

                    </tr>

                  )
                )

              )}

            </tbody>

          </table>

        </div>

      </section>

    </div>
  );
}

export default LogPhone;