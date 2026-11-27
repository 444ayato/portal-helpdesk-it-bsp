import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import Modal from "@/Components/Modal";
import { useToast } from "@/Components/Toast";
import { apiGet, apiPost, apiPut } from "@/Services/api";

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCurrentTime() {
  const date = new Date();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function unwrapRows(response, resourceName = "phone_logs") {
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

function getEmployeeName(employee) {
  if (!employee) return "";

  if (typeof employee === "string" || typeof employee === "number") {
    return String(employee);
  }

  return (
    employee.full_name ||
    employee.employee_name ||
    employee.name ||
    employee.nama ||
    employee.username ||
    employee.user?.name ||
    employee.user?.full_name ||
    ""
  );
}

// phone_logs.officer_id di database adalah profiles.id (foreign key).
// Form dropdown menggunakan employees.id, jadi gunakan employee_id dari API
// atau cocokkan nama petugas untuk mendapatkan employees.id saat edit.
function getLogOfficerId(log, employees = []) {
  const directEmployeeId =
    log?.employee_id ??
    log?.employee?.id ??
    log?.officer?.employee_id ??
    "";

  if (directEmployeeId !== "") {
    return String(directEmployeeId);
  }

  const officerName =
    log?.officer_name ||
    getEmployeeName(log?.officer) ||
    getEmployeeName(log?.employee) ||
    getEmployeeName(log?.user);

  if (officerName) {
    const normalizedOfficerName = officerName.trim().toLowerCase();
    const matchedEmployee = employees.find(
      (employee) =>
        getEmployeeName(employee).trim().toLowerCase() ===
        normalizedOfficerName
    );

    if (matchedEmployee?.id !== null && matchedEmployee?.id !== undefined) {
      return String(matchedEmployee.id);
    }
  }

  // Kompatibilitas untuk respons API lama yang sudah mengirim employee ID.
  const legacyId = log?.officer_id ?? log?.user_id ?? "";
  if (
    legacyId !== "" &&
    employees.some((employee) => String(employee.id) === String(legacyId))
  ) {
    return String(legacyId);
  }

  return "";
}

function getLogOfficerName(log, employeesById) {
  if (log?.officer_name) return String(log.officer_name);

  const relatedName =
    getEmployeeName(log.officer) ||
    getEmployeeName(log.employee) ||
    getEmployeeName(log.user);

  if (relatedName) return relatedName;

  const employeeId =
    log?.employee_id ??
    log?.employee?.id ??
    log?.officer?.employee_id ??
    "";

  if (employeeId !== "") {
    const employee = employeesById.get(String(employeeId));
    return getEmployeeName(employee) || "Nama petugas tidak ditemukan";
  }

  // Fallback untuk data lama yang officer_id-nya memang employees.id.
  const legacyEmployeeId = log?.officer_id ?? "";
  if (legacyEmployeeId !== "") {
    const employee = employeesById.get(String(legacyEmployeeId));
    if (employee) return getEmployeeName(employee);
  }

  return "-";
}

function getErrorMessage(error, fallback) {
  return error instanceof Error && error.message
    ? error.message
    : fallback;
}

function PhoneInOut({
  phoneLogs: initialPhoneLogs = [],
  employees: initialEmployees = [],
}) {
  const toast = useToast();

  const [tab, setTab] = useState("incoming");
  const [phoneLogs, setPhoneLogs] = useState(initialPhoneLogs);
  const [employees, setEmployees] = useState(initialEmployees);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingLog, setEditingLog] = useState(null);
  const [loading, setLoading] = useState(initialPhoneLogs.length === 0);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const getDefaultForm = (type = "incoming") => ({
    type,
    log_date: getToday(),
    log_time: getCurrentTime(),
    name: "",
    number: "",
    description: "",
    officer_id: "",
  });

  const [form, setForm] = useState(() => getDefaultForm("incoming"));

  const employeesById = useMemo(() => {
    const map = new Map();

    employees.forEach((employee) => {
      if (employee?.id !== null && employee?.id !== undefined) {
        map.set(String(employee.id), employee);
      }
    });

    return map;
  }, [employees]);

  // Mengambil data telepon dan daftar petugas dari Laravel API.
  const fetchPhoneLogs = async () => {
    setLoading(true);
    setEmployeesLoading(true);
    setError("");

    try {
      const [response, employeeResponse] = await Promise.all([
        apiGet("phone-logs"),
        apiGet("employees").catch((employeeError) => {
          console.warn("Gagal mengambil daftar petugas:", employeeError);
          return null;
        }),
      ]);

      if (response?.success === false) {
        throw new Error(
          response?.message || "Gagal mengambil data telepon."
        );
      }

      const rows = unwrapRows(response, "phone_logs");
      const employeeRows =
        employeeResponse?.success === false
          ? []
          : unwrapRows(employeeResponse, "employees");

      setEmployees(employeeRows);

      rows.sort((a, b) => {
        const dateA = `${a.log_date || ""} ${a.log_time || ""}`;
        const dateB = `${b.log_date || ""} ${b.log_time || ""}`;
        return dateB.localeCompare(dateA);
      });

      setPhoneLogs(rows);
      return true;
    } catch (err) {
      console.error("Gagal mengambil data phone logs:", err);
      setPhoneLogs([]);

      setError(
        `Gagal mengambil data telepon dari Laravel API. ${getErrorMessage(
          err,
          "Periksa koneksi backend dan route phone-logs."
        )}`
      );

      return false;
    } finally {
      setLoading(false);
      setEmployeesLoading(false);
    }
  };

  useEffect(() => {
    fetchPhoneLogs();
  }, []);

  const incomingLogs = useMemo(
    () =>
      phoneLogs.filter(
        (phone) => phone.caller !== null && phone.caller !== ""
      ),
    [phoneLogs]
  );

  const outgoingLogs = useMemo(
    () =>
      phoneLogs.filter(
        (phone) =>
          phone.destination !== null && phone.destination !== ""
      ),
    [phoneLogs]
  );

  const currentLogs =
    tab === "incoming" ? incomingLogs : outgoingLogs;

  const filteredLogs = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return currentLogs;

    return currentLogs.filter((phone) =>
      [
        phone.log_date,
        phone.log_time,
        phone.caller,
        phone.caller_number,
        phone.destination,
        phone.destination_number,
        phone.description,
        getLogOfficerName(phone, employeesById),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [currentLogs, search, employeesById]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const openAddModal = () => {
    setEditingLog(null);
    setForm(getDefaultForm(tab));
    setError("");
    setShowModal(true);
  };

  const openEditModal = (phone) => {
    const isIncoming =
      phone.caller !== null && phone.caller !== "";

    setEditingLog(phone);

    setForm({
      type: isIncoming ? "incoming" : "outgoing",
      log_date: phone.log_date || getToday(),
      log_time: phone.log_time
        ? String(phone.log_time).substring(0, 5)
        : getCurrentTime(),
      name: isIncoming
        ? phone.caller || ""
        : phone.destination || "",
      number: isIncoming
        ? phone.caller_number || ""
        : phone.destination_number || "",
      description: phone.description || "",
      officer_id: getLogOfficerId(phone, employees),
    });

    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingLog(null);
    setForm(getDefaultForm(tab));
    setError("");
  };

  const handleSubmit = async () => {
    if (saving) return;

    setError("");

    if (!form.log_date) {
      setError("Tanggal wajib diisi.");
      return;
    }

    if (!form.log_time) {
      setError("Jam wajib diisi.");
      return;
    }

    if (!form.name.trim()) {
      setError("Nama penelepon/tujuan wajib diisi.");
      return;
    }

    if (!form.officer_id) {
      setError("Petugas wajib dipilih.");
      return;
    }

    const isEditing = Boolean(editingLog);

    const payload = {
      log_date: form.log_date,
      log_time: form.log_time,
      caller:
        form.type === "incoming" ? form.name.trim() : null,
      caller_number:
        form.type === "incoming"
          ? form.number.trim() || null
          : null,
      destination:
        form.type === "outgoing" ? form.name.trim() : null,
      destination_number:
        form.type === "outgoing"
          ? form.number.trim() || null
          : null,
      description: form.description.trim() || null,
      officer_id: form.officer_id,
    };

    setSaving(true);

    try {
      if (isEditing) {
        await apiPut(
          `phone-logs/${encodeURIComponent(editingLog.id)}`,
          payload
        );
      } else {
        // officer_id diisi oleh Laravel dari sesi user yang login.
        await apiPost("phone-logs", payload);
      }

      const refreshed = await fetchPhoneLogs();

      if (!refreshed) {
        toast.warning(
          "Data berhasil disimpan, tetapi daftar telepon gagal diperbarui."
        );
      } else {
        toast.success(
          isEditing
            ? "Data telepon berhasil diperbarui."
            : "Data telepon berhasil disimpan."
        );
      }

      setForm(getDefaultForm(tab));
      setEditingLog(null);
      setShowModal(false);
      setError("");
    } catch (err) {
      console.error("Gagal menyimpan phone log:", err);

      const message = `Gagal ${
        isEditing ? "mengubah" : "menambah"
      } data telepon. ${getErrorMessage(
        err,
        "Silakan periksa koneksi Laravel API."
      )}`;

      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (phone) => {
    if (deleting) return;

    const name =
      phone.caller || phone.destination || "telepon ini";

    if (
      !window.confirm(
        `Apakah kamu yakin ingin menghapus log telepon "${name}"?`
      )
    ) {
      return;
    }

    setError("");
    setDeleting(true);

    try {
      // Route POST khusus ini dipakai agar tetap kompatibel
      // dengan helper apiPost yang sudah ada.
      await apiPost(
        `phone-logs/${encodeURIComponent(phone.id)}/delete`,
        {}
      );

      const refreshed = await fetchPhoneLogs();

      if (!refreshed) {
        toast.warning(
          "Data berhasil dihapus, tetapi daftar telepon gagal diperbarui."
        );
      } else {
        toast.success("Data telepon berhasil dihapus.");
      }
    } catch (err) {
      console.error("Gagal menghapus phone log:", err);

      const message = `Gagal menghapus data telepon. ${getErrorMessage(
        err,
        "Silakan coba lagi."
      )}`;

      setError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const exportExcel = () => {
    if (filteredLogs.length === 0) {
      toast.warning("Tidak ada data telepon yang dapat diekspor.");
      return;
    }

    const data = filteredLogs.map((phone, index) => ({
      No: index + 1,
      Tanggal: phone.log_date || "",
      Jam: phone.log_time
        ? String(phone.log_time).substring(0, 5)
        : "",
      Jenis: phone.caller
        ? "Telepon Masuk"
        : "Telepon Keluar",
      Nama: phone.caller || phone.destination || "",
      "No Telp / Ext":
        phone.caller_number || phone.destination_number || "",
      Keterangan: phone.description || "",
      Petugas: getLogOfficerName(phone, employeesById),
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Phone In Out"
    );

    XLSX.writeFile(
      workbook,
      tab === "incoming"
        ? "Data-Telepon-Masuk.xlsx"
        : "Data-Telepon-Keluar.xlsx"
    );

    toast.success("Data telepon berhasil diekspor ke Excel.");
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">PHONEBOOK</div>
          <h1>Phone In / Out</h1>
          <p>
            Pencatatan telepon masuk dan telepon keluar.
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
            className="primary-button"
            onClick={openAddModal}
            disabled={loading}
          >
            + Catat Telepon
          </button>
        </div>
      </div>

      {error && !showModal && (
        <div className="login-error">
          ⚠️ {error}
        </div>
      )}

      <div className="stat-grid small">
        <div className="mini-stat incoming">
          <span>📥</span>
          <div>
            <strong>{incomingLogs.length}</strong>
            <small>Telepon Masuk</small>
          </div>
        </div>

        <div className="mini-stat outgoing">
          <span>📤</span>
          <div>
            <strong>{outgoingLogs.length}</strong>
            <small>Telepon Keluar</small>
          </div>
        </div>

        <div className="mini-stat total">
          <span>📞</span>
          <div>
            <strong>{phoneLogs.length}</strong>
            <small>Total Telepon</small>
          </div>
        </div>
      </div>

      <section className="content-card">
        <div
          className="search-row"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "15px",
            marginBottom: "15px",
            flexWrap: "wrap",
          }}
        >
          <div className="tabs">
            <button
              type="button"
              className={tab === "incoming" ? "active" : ""}
              onClick={() => {
                if (saving) return;
                setTab("incoming");
                setSearch("");
                setError("");
              }}
            >
              📥 Telepon Masuk
            </button>

            <button
              type="button"
              className={tab === "outgoing" ? "active" : ""}
              onClick={() => {
                if (saving) return;
                setTab("outgoing");
                setSearch("");
                setError("");
              }}
            >
              📤 Telepon Keluar
            </button>
          </div>

          <div className="search-box">
            🔎
            <input
              type="text"
              placeholder="Cari telepon..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Tanggal</th>
                <th>Jam</th>
                <th>
                  {tab === "incoming"
                    ? "Nama Penelepon"
                    : "Nama Tujuan"}
                </th>
                <th>No Telp / Ext</th>
                <th>Keterangan</th>
                <th>Petugas</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="8"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    ⏳ Memuat data telepon...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan="8"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada data telepon.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((phone, index) => (
                  <tr key={phone.id}>
                    <td>{index + 1}</td>
                    <td>{phone.log_date || "-"}</td>
                    <td>
                      {phone.log_time
                        ? String(phone.log_time).substring(0, 5)
                        : "-"}
                    </td>
                    <td>
                      <strong>
                        {phone.caller ||
                          phone.destination ||
                          "-"}
                      </strong>
                    </td>
                    <td>
                      {phone.caller_number ||
                        phone.destination_number ||
                        "-"}
                    </td>
                    <td>{phone.description || "-"}</td>
                    <td>{getLogOfficerName(phone, employeesById)}</td>
                    <td>
                      <div
                        style={{
                          display: "flex",
                          gap: "6px",
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => openEditModal(phone)}
                          disabled={deleting || saving}
                        >
                          ✏️ Edit
                        </button>

                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => handleDelete(phone)}
                          disabled={deleting || saving}
                        >
                          {deleting ? "⏳" : "🗑️"} Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        isOpen={showModal}
        title={
          editingLog
            ? "✏️ Edit Log Telepon"
            : "📞 Catat Telepon"
        }
        onClose={closeModal}
        width="750px"
      >
        <div className="form-grid">
          <div className="form-group">
            <label>Jenis Telepon</label>
            <select
              name="type"
              value={form.type}
              onChange={handleChange}
              disabled={saving}
            >
              <option value="incoming">Telepon Masuk</option>
              <option value="outgoing">Telepon Keluar</option>
            </select>
          </div>

          <div className="form-group">
            <label>Tanggal</label>
            <input
              type="date"
              name="log_date"
              value={form.log_date}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>Jam</label>
            <input
              type="time"
              name="log_time"
              value={form.log_time}
              onChange={handleChange}
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>
              {form.type === "incoming"
                ? "Nama Penelepon"
                : "Nama Tujuan"}
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder={
                form.type === "incoming"
                  ? "Nama penelepon"
                  : "Nama tujuan"
              }
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>No Telp / Ext</label>
            <input
              type="text"
              name="number"
              value={form.number}
              onChange={handleChange}
              placeholder="Nomor telepon / extension"
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>Petugas</label>
            <select
              name="officer_id"
              value={form.officer_id}
              onChange={handleChange}
              disabled={saving || employeesLoading}
              required
            >
              <option value="">Pilih petugas</option>
              {employees.map((employee) => (
                <option key={employee.id} value={String(employee.id)}>
                  {getEmployeeName(employee) || `Petugas #${employee.id}`}
                </option>
              ))}
            </select>
            {employees.length === 0 && (
              <small>
                Data petugas belum berhasil dimuat. Periksa endpoint employees.
              </small>
            )}
          </div>

          <div className="form-group full">
            <label>Keterangan</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Keterangan telepon"
              rows="4"
              disabled={saving}
            />
          </div>
        </div>

        {error && (
          <div className="login-error">
            ⚠️ {error}
          </div>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={closeModal}
            disabled={saving}
          >
            Kembali
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={handleSubmit}
            disabled={saving}
          >
            {saving
              ? "⏳ Menyimpan..."
              : editingLog
              ? "💾 Simpan Perubahan"
              : "💾 Simpan"}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default PhoneInOut;
