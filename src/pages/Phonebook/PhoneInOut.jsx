import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import Modal from "../../components/Modal";
import { supabase } from "../../lib/supabaseClient";

function PhoneInOut() {
  const [tab, setTab] = useState("incoming");

  const [phoneLogs, setPhoneLogs] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [editingLog, setEditingLog] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const getToday = () => {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const getCurrentTime = () => {
    const date = new Date();

    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${hours}:${minutes}`;
  };

  const [form, setForm] = useState({
    type: "incoming",
    log_date: getToday(),
    log_time: getCurrentTime(),
    name: "",
    number: "",
    description: "",
  });

  // ============================================================
  // AMBIL DATA PHONE LOG DARI SUPABASE
  // ============================================================

  const fetchPhoneLogs = async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("phone_logs")
      .select(
        `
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
        `
      )
      .order("log_date", { ascending: false })
      .order("log_time", { ascending: false });

    if (error) {
      console.error("Gagal mengambil data phone logs:", error);

      setError(
        "Gagal mengambil data telepon dari database. " +
          error.message
      );

      setPhoneLogs([]);
      setLoading(false);

      return;
    }

    setPhoneLogs(data || []);
    setLoading(false);
  };

  // ============================================================
  // LOAD DATA SAAT HALAMAN DIBUKA
  // ============================================================

  useEffect(() => {
    fetchPhoneLogs();
  }, []);

  // ============================================================
  // DATA TELEPON MASUK
  // ============================================================

  const incomingLogs = useMemo(() => {
    return phoneLogs.filter(
      (phone) =>
        phone.caller !== null &&
        phone.caller !== ""
    );
  }, [phoneLogs]);

  // ============================================================
  // DATA TELEPON KELUAR
  // ============================================================

  const outgoingLogs = useMemo(() => {
    return phoneLogs.filter(
      (phone) =>
        phone.destination !== null &&
        phone.destination !== ""
    );
  }, [phoneLogs]);

  // ============================================================
  // FILTER SEARCH
  // ============================================================

  const currentLogs =
    tab === "incoming"
      ? incomingLogs
      : outgoingLogs;

  const filteredLogs = currentLogs.filter(
    (phone) => {
      const searchableText = [
        phone.log_date,
        phone.log_time,
        phone.caller,
        phone.caller_number,
        phone.destination,
        phone.destination_number,
        phone.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(
        search.toLowerCase()
      );
    }
  );

  // ============================================================
  // HANDLE FORM
  // ============================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ============================================================
  // BUKA MODAL TAMBAH
  // ============================================================

  const openAddModal = () => {
    setEditingLog(null);

    setForm({
      type: tab,
      log_date: getToday(),
      log_time: getCurrentTime(),
      name: "",
      number: "",
      description: "",
    });

    setError("");
    setShowModal(true);
  };

  // ============================================================
  // BUKA MODAL EDIT
  // ============================================================

  const openEditModal = (phone) => {
    const isIncoming =
      phone.caller !== null &&
      phone.caller !== "";

    setEditingLog(phone);

    setForm({
      type: isIncoming
        ? "incoming"
        : "outgoing",

      log_date: phone.log_date || "",

      log_time: phone.log_time
        ? phone.log_time.substring(0, 5)
        : "",

      name: isIncoming
        ? phone.caller || ""
        : phone.destination || "",

      number: isIncoming
        ? phone.caller_number || ""
        : phone.destination_number || "",

      description:
        phone.description || "",
    });

    setError("");
    setShowModal(true);
  };

  // ============================================================
  // TUTUP MODAL
  // ============================================================

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingLog(null);

    setForm({
      type: tab,
      log_date: getToday(),
      log_time: getCurrentTime(),
      name: "",
      number: "",
      description: "",
    });

    setError("");
  };

  // ============================================================
  // SIMPAN / UPDATE
  // ============================================================

  const handleSubmit = async () => {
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
      setError(
        "Nama penelepon/tujuan wajib diisi."
      );
      return;
    }

    setSaving(true);

    const payload = {
      log_date: form.log_date,
      log_time: form.log_time,
      caller:
        form.type === "incoming"
          ? form.name.trim()
          : null,

      caller_number:
        form.type === "incoming"
          ? form.number.trim() || null
          : null,

      destination:
        form.type === "outgoing"
          ? form.name.trim()
          : null,

      destination_number:
        form.type === "outgoing"
          ? form.number.trim() || null
          : null,

      description:
        form.description.trim() || null,
    };

    // ==========================================================
    // UPDATE
    // ==========================================================

    if (editingLog) {
      const { error } = await supabase
        .from("phone_logs")
        .update(payload)
        .eq("id", editingLog.id);

      if (error) {
        console.error(
          "Gagal mengubah phone log:",
          error
        );

        setError(
          "Gagal mengubah data telepon. " +
            error.message
        );

        setSaving(false);

        return;
      }
    }

    // ==========================================================
    // INSERT
    // ==========================================================

    else {
      const { error } = await supabase
        .from("phone_logs")
        .insert([payload]);

      if (error) {
        console.error(
          "Gagal menambah phone log:",
          error
        );

        setError(
          "Gagal menambah data telepon. " +
            error.message
        );

        setSaving(false);

        return;
      }
    }

    await fetchPhoneLogs();

    setSaving(false);

    closeModal();
  };

  // ============================================================
  // DELETE
  // ============================================================

  const handleDelete = async (phone) => {
    const name =
      phone.caller ||
      phone.destination ||
      "telepon ini";

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus log telepon "${name}"?`
    );

    if (!confirmed) {
      return;
    }

    setError("");

    const { error } = await supabase
      .from("phone_logs")
      .delete()
      .eq("id", phone.id);

    if (error) {
      console.error(
        "Gagal menghapus phone log:",
        error
      );

      setError(
        "Gagal menghapus data telepon. " +
          error.message
      );

      return;
    }

    await fetchPhoneLogs();
  };

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    const data = filteredLogs.map(
      (phone, index) => ({
        No: index + 1,

        Tanggal: phone.log_date,

        Jam: phone.log_time
          ? phone.log_time.substring(0, 5)
          : "",

        Jenis:
          phone.caller
            ? "Telepon Masuk"
            : "Telepon Keluar",

        Nama:
          phone.caller ||
          phone.destination ||
          "",

        "No Telp / Ext":
          phone.caller_number ||
          phone.destination_number ||
          "",

        Keterangan:
          phone.description || "",
      })
    );

    const worksheet =
      XLSX.utils.json_to_sheet(data);

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Phone In Out"
    );

    XLSX.writeFile(
      workbook,
      "Data-Phone-In-Out.xlsx"
    );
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

          <h1>📞 Phone In / Out</h1>

          <p>
            Pencatatan telepon masuk dan telepon keluar.
          </p>
        </div>

        <div className="action-group">
          <button
            type="button"
            className="excel-button"
            onClick={exportExcel}
          >
            📊 Export Excel
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={openAddModal}
          >
            + Catat Telepon
          </button>
        </div>
      </div>

      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && !showModal && (
        <div className="login-error">
          ⚠️ {error}
        </div>
      )}

      {/* ======================================================
          STATISTIK
      ====================================================== */}

      <div className="stat-grid small">
        <div className="mini-stat incoming">
          <span>📥</span>

          <div>
            <strong>
              {incomingLogs.length}
            </strong>

            <small>
              Telepon Masuk
            </small>
          </div>
        </div>

        <div className="mini-stat outgoing">
          <span>📤</span>

          <div>
            <strong>
              {outgoingLogs.length}
            </strong>

            <small>
              Telepon Keluar
            </small>
          </div>
        </div>

        <div className="mini-stat total">
          <span>📞</span>

          <div>
            <strong>
              {phoneLogs.length}
            </strong>

            <small>
              Total Telepon
            </small>
          </div>
        </div>
      </div>

      {/* ======================================================
          TABLE
      ====================================================== */}

      <section className="content-card">
        <div
          className="search-row"
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: "15px",
            marginBottom: "15px",
          }}
        >
          <div className="tabs">
            <button
              type="button"
              className={
                tab === "incoming"
                  ? "active"
                  : ""
              }
              onClick={() => {
                setTab("incoming");
                setSearch("");
              }}
            >
              📥 Telepon Masuk
            </button>

            <button
              type="button"
              className={
                tab === "outgoing"
                  ? "active"
                  : ""
              }
              onClick={() => {
                setTab("outgoing");
                setSearch("");
              }}
            >
              📤 Telepon Keluar
            </button>
          </div>

          <div className="search-box">
            🔎

            <input
              placeholder="Cari telepon..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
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

                <th>
                  Keterangan
                </th>

                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="7"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Memuat data telepon...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada data telepon.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(
                  (phone, index) => (
                    <tr key={phone.id}>
                      <td>
                        {index + 1}
                      </td>

                      <td>
                        {phone.log_date}
                      </td>

                      <td>
                        {phone.log_time
                          ? phone.log_time.substring(
                              0,
                              5
                            )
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

                      <td>
                        {phone.description ||
                          "-"}
                      </td>

                      <td>
                        <div
                          style={{
                            display: "flex",
                            gap: "6px",
                          }}
                        >
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() =>
                              openEditModal(
                                phone
                              )
                            }
                          >
                            ✏️ Edit
                          </button>

                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() =>
                              handleDelete(
                                phone
                              )
                            }
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                )
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ======================================================
          MODAL
      ====================================================== */}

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
          {/* JENIS */}

          <div className="form-group">
            <label>
              Jenis Telepon
            </label>

            <select
              name="type"
              value={form.type}
              onChange={handleChange}
            >
              <option value="incoming">
                Telepon Masuk
              </option>

              <option value="outgoing">
                Telepon Keluar
              </option>
            </select>
          </div>

          {/* TANGGAL */}

          <div className="form-group">
            <label>
              Tanggal
            </label>

            <input
              type="date"
              name="log_date"
              value={form.log_date}
              onChange={handleChange}
            />
          </div>

          {/* JAM */}

          <div className="form-group">
            <label>
              Jam
            </label>

            <input
              type="time"
              name="log_time"
              value={form.log_time}
              onChange={handleChange}
            />
          </div>

          {/* NAMA */}

          <div className="form-group">
            <label>
              {form.type === "incoming"
                ? "Nama Penelepon"
                : "Nama Tujuan"}
            </label>

            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder={
                form.type === "incoming"
                  ? "Nama penelepon"
                  : "Nama tujuan"
              }
            />
          </div>

          {/* NOMOR */}

          <div className="form-group">
            <label>
              No Telp / Ext
            </label>

            <input
              name="number"
              value={form.number}
              onChange={handleChange}
              placeholder="Nomor telepon / extension"
            />
          </div>

          {/* KETERANGAN */}

          <div className="form-group full">
            <label>
              Keterangan
            </label>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Keterangan telepon"
              rows="4"
            ></textarea>
          </div>
        </div>

        {/* ERROR MODAL */}

        {error && (
          <div className="login-error">
            ⚠️ {error}
          </div>
        )}

        {/* BUTTON */}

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