import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { apiGet } from "@/Services/api";

const MONTH_MAP = {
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

function unwrapRows(response, resourceName) {
  if (Array.isArray(response)) return response;

  const candidates = [
    response?.[resourceName],
    response?.data,
    response?.data?.[resourceName],
    response?.data?.data,
    response?.[resourceName]?.data,
  ];

  return candidates.find(Array.isArray) || [];
}

function formatDate(date) {
  if (!date) return "-";
  const value = new Date(`${date}T00:00:00`);
  if (Number.isNaN(value.getTime())) return String(date);
  return value.toLocaleDateString("id-ID");
}

function formatTime(time) {
  return time ? String(time).substring(0, 5) : "-";
}

function getPersonName(person) {
  if (!person) return "";

  if (typeof person === "string" || typeof person === "number") {
    return String(person);
  }

  if (typeof person === "object") {
    return (
      person.full_name ||
      person.employee_name ||
      person.name ||
      person.nama ||
      person.username ||
      person.employee?.full_name ||
      person.employee?.name ||
      person.employees?.name ||
      ""
    );
  }

  return "";
}

function getOfficerName(log, employeesById) {
  if (log?.officer_name) return String(log.officer_name);

  // Utamakan relasi petugas yang mungkin sudah disertakan oleh API phone-logs.
  const relatedOfficer =
    log.officer ||
    log.user ||
    log.employee ||
    log.created_by_user ||
    log.createdBy ||
    null;

  const relatedName = getPersonName(relatedOfficer);
  if (relatedName) return relatedName;

  // Jika API hanya mengirim officer_id (UUID), cocokkan dengan daftar pegawai.
  const officerId = log.officer_id ?? log.user_id ?? log.employee_id;
  if (officerId !== null && officerId !== undefined && officerId !== "") {
    const employee = employeesById.get(String(officerId));
    const employeeName = getPersonName(employee);
    if (employeeName) return employeeName;
  }

  // Jangan tampilkan UUID panjang di tabel maupun hasil ekspor.
  return officerId ? "Nama petugas tidak ditemukan" : "-";
}

function LogPhone({
  phoneLogs: initialPhoneLogs = [],
  employees: initialEmployees = [],
}) {
  const [month, setMonth] = useState("Semua Bulan");
  const [year, setYear] = useState("2026");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [phoneLogs, setPhoneLogs] = useState(initialPhoneLogs);
  const [filteredLogs, setFilteredLogs] = useState(initialPhoneLogs);
  const [employees, setEmployees] = useState(initialEmployees);
  const [loading, setLoading] = useState(initialPhoneLogs.length === 0);
  const [error, setError] = useState("");

  const employeesById = useMemo(() => {
    const map = new Map();

    employees.forEach((employee) => {
      if (employee?.id !== null && employee?.id !== undefined) {
        map.set(String(employee.id), employee);
      }
    });

    return map;
  }, [employees]);

  const fetchPhoneLogs = async () => {
    setLoading(true);
    setError("");

    try {
      const [phoneLogsResult, employeesResult] = await Promise.all([
        apiGet("phone-logs"),
        apiGet("employees"),
      ]);

      if (phoneLogsResult?.success === false) {
        throw new Error(
          phoneLogsResult?.message || "Gagal mengambil data log telepon."
        );
      }

      const rows = unwrapRows(phoneLogsResult, "phone_logs");
      const employeeRows =
        employeesResult?.success === false
          ? []
          : unwrapRows(employeesResult, "employees");

      rows.sort((a, b) => {
        const dateA = `${a.log_date || ""} ${a.log_time || ""}`;
        const dateB = `${b.log_date || ""} ${b.log_time || ""}`;
        return dateB.localeCompare(dateA);
      });

      setEmployees(employeeRows);
      setPhoneLogs(rows);
      setFilteredLogs(rows);
    } catch (err) {
      console.error("Gagal mengambil data log telepon:", err);
      setPhoneLogs([]);
      setFilteredLogs([]);
      setEmployees([]);
      setError(
        `Gagal mengambil data log telepon dari Laravel API. ${
          err instanceof Error
            ? err.message
            : "Periksa koneksi backend dan route phone-logs."
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPhoneLogs();
  }, []);

  const applyFilter = () => {
    const result = phoneLogs.filter((log) => {
      const date = new Date(`${log.log_date}T00:00:00`);
      if (Number.isNaN(date.getTime())) return false;

      if (
        year &&
        year !== "Semua Tahun" &&
        date.getFullYear() !== Number(year)
      ) {
        return false;
      }

      if (
        month !== "Semua Bulan" &&
        date.getMonth() !== MONTH_MAP[month]
      ) {
        return false;
      }

      if (startDate && log.log_date < startDate) return false;
      if (endDate && log.log_date > endDate) return false;

      return true;
    });

    setFilteredLogs(result);
  };

  const resetFilter = () => {
    setMonth("Semua Bulan");
    setYear("2026");
    setStartDate("");
    setEndDate("");
    setFilteredLogs(phoneLogs);
  };

  const exportExcel = () => {
    if (!filteredLogs.length) {
      window.alert("Tidak ada data log telepon yang dapat diekspor.");
      return;
    }

    const data = filteredLogs.map((log, index) => ({
      No: index + 1,
      Tanggal: log.log_date || "",
      Jam: formatTime(log.log_time),
      Penelepon: log.caller || "",
      "No Penelepon": log.caller_number || "",
      Tujuan: log.destination || "",
      "No Tujuan": log.destination_number || "",
      Keterangan: log.description || "",
      Petugas: getOfficerName(log, employeesById),
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Log Telepon");
    XLSX.writeFile(workbook, "Log-Telepon.xlsx");
  };

  const exportPDF = () => {
    if (!filteredLogs.length) {
      window.alert("Tidak ada data log telepon yang dapat diekspor.");
      return;
    }

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    doc.setFontSize(16);
    doc.text("Log Telepon - IT Helpdesk", 14, 15);
    doc.setFontSize(10);
    doc.text(`Total data: ${filteredLogs.length}`, 14, 22);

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
        "Petugas",
      ]],
      body: filteredLogs.map((log, index) => [
        index + 1,
        log.log_date || "-",
        formatTime(log.log_time),
        log.caller || "-",
        log.caller_number || "-",
        log.destination || "-",
        log.destination_number || "-",
        log.description || "-",
        getOfficerName(log, employeesById),
      ]),
      styles: { fontSize: 7 },
    });

    doc.save("Log-Telepon.pdf");
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">PHONEBOOK</div>
          <h1>Log Telepon</h1>
          <p>Riwayat seluruh aktivitas telepon.</p>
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

      {error && <div className="login-error">⚠️ {error}</div>}

      <section className="content-card">
        <div className="filter-header">
          <h3>🔎 Filter Log Telepon</h3>
        </div>

        <div className="filter-grid">
          <div className="form-group">
            <label>Bulan</label>
            <select
              value={month}
              onChange={(event) => setMonth(event.target.value)}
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
              onChange={(event) => setYear(event.target.value)}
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
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>

          <div className="form-group">
            <label>End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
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
                  <td colSpan="9" style={{ textAlign: "center", padding: "30px" }}>
                    Memuat data log telepon...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center", padding: "30px" }}>
                    Tidak ada data ditemukan.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, index) => (
                  <tr key={log.id ?? `${log.log_date}-${index}`}>
                    <td>{index + 1}</td>
                    <td>{formatDate(log.log_date)}</td>
                    <td>{formatTime(log.log_time)}</td>
                    <td>{log.caller || "-"}</td>
                    <td>{log.caller_number || "-"}</td>
                    <td>{log.destination || "-"}</td>
                    <td>{log.destination_number || "-"}</td>
                    <td>{log.description || "-"}</td>
                    <td>{getOfficerName(log, employeesById)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default LogPhone;
