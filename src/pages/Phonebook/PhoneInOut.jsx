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
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  // ============================================================
  // HELPER TANGGAL
  // ============================================================

  const getToday = () => {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // ============================================================
  // HELPER JAM
  // ============================================================

  const getCurrentTime = () => {
    const date = new Date();

    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${hours}:${minutes}`;
  };

  // ============================================================
  // DEFAULT FORM
  // ============================================================

  const getDefaultForm = (type = "incoming") => ({
    type,
    log_date: getToday(),
    log_time: getCurrentTime(),
    name: "",
    number: "",
    description: "",
  });

  // ============================================================
  // FORM
  // ============================================================

  const [form, setForm] = useState(
    getDefaultForm("incoming")
  );

  // ============================================================
  // AMBIL DATA PHONE LOG DARI SUPABASE
  // ============================================================

  const fetchPhoneLogs = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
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

      if (fetchError) {
        console.error(
          "Gagal mengambil data phone logs:",
          fetchError
        );

        setPhoneLogs([]);

        setError(
          "Gagal mengambil data telepon dari database. " +
            fetchError.message
        );

        return;
      }

      setPhoneLogs(data || []);
    } catch (err) {
      console.error(
        "ERROR FETCH PHONE LOGS:",
        err
      );

      setPhoneLogs([]);

      setError(
        "Terjadi kesalahan saat mengambil data telepon. " +
          (err?.message || "")
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // LOAD DATA SAAT HALAMAN DIBUKA
  // ============================================================

  useEffect(() => {
    fetchPhoneLogs();
  }, []);

  // ============================================================
  // TELEPON MASUK
  // ============================================================

  const incomingLogs = useMemo(() => {
    return phoneLogs.filter(
      (phone) =>
        phone.caller !== null &&
        phone.caller !== ""
    );
  }, [phoneLogs]);

  // ============================================================
  // TELEPON KELUAR
  // ============================================================

  const outgoingLogs = useMemo(() => {
    return phoneLogs.filter(
      (phone) =>
        phone.destination !== null &&
        phone.destination !== ""
    );
  }, [phoneLogs]);

  // ============================================================
  // LOG SESUAI TAB
  // ============================================================

  const currentLogs =
    tab === "incoming"
      ? incomingLogs
      : outgoingLogs;

  // ============================================================
  // SEARCH
  // ============================================================

  const filteredLogs = useMemo(() => {
    const keyword = search
      .trim()
      .toLowerCase();

    if (!keyword) {
      return currentLogs;
    }

    return currentLogs.filter((phone) => {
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

      return searchableText.includes(keyword);
    });
  }, [currentLogs, search]);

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

    setForm(
      getDefaultForm(tab)
    );

    setError("");
    setSuccess("");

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

      log_date:
        phone.log_date || getToday(),

      log_time:
        phone.log_time
          ? phone.log_time.substring(0, 5)
          : getCurrentTime(),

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
    setSuccess("");

    setShowModal(true);
  };

  // ============================================================
  // TUTUP MODAL
  // ============================================================

  const closeModal = () => {
    if (saving) {
      return;
    }

    setShowModal(false);
    setEditingLog(null);

    setForm(
      getDefaultForm(tab)
    );

    setError("");
  };

  // ============================================================
  // SIMPAN / UPDATE
  // ============================================================

  const handleSubmit = async () => {
    if (saving) {
      return;
    }

    setError("");
    setSuccess("");

    // ----------------------------------------------------------
    // VALIDASI
    // ----------------------------------------------------------

    if (!form.log_date) {
      setError(
        "Tanggal wajib diisi."
      );
      return;
    }

    if (!form.log_time) {
      setError(
        "Jam wajib diisi."
      );
      return;
    }

    if (!form.name.trim()) {
      setError(
        "Nama penelepon/tujuan wajib diisi."
      );
      return;
    }

    // ----------------------------------------------------------
    // CEK USER LOGIN
    // ----------------------------------------------------------

    const {
      data: authData,
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error(
        "Gagal mendapatkan user login:",
        authError
      );

      setError(
        "Tidak dapat membaca user login. " +
          authError.message
      );

      return;
    }

    const currentUser =
      authData?.user;

    // ----------------------------------------------------------
    // UNTUK INSERT WAJIB ADA USER LOGIN
    // ----------------------------------------------------------

    if (
      !editingLog &&
      !currentUser?.id
    ) {
      setError(
        "Session login tidak ditemukan. Silakan login kembali."
      );

      return;
    }

    setSaving(true);

    try {
      // --------------------------------------------------------
      // PAYLOAD
      // --------------------------------------------------------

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

      // ========================================================
      // UPDATE
      // ========================================================

      if (editingLog) {
        const {
          data,
          error: updateError,
        } = await supabase
          .from("phone_logs")
          .update(payload)
          .eq("id", editingLog.id)
          .select()
          .single();

        if (updateError) {
          console.error(
            "Gagal update phone log:",
            updateError
          );

          setError(
            "Gagal mengubah data telepon. " +
              updateError.message
          );

          return;
        }

        console.log(
          "PHONE LOG BERHASIL DIUPDATE:",
          data
        );

        setSuccess(
          "Data telepon berhasil diperbarui."
        );
      }

      // ========================================================
      // INSERT
      // ========================================================

      else {
        const insertPayload = {
          ...payload,

          officer_id:
            currentUser.id,
        };

        const {
          data,
          error: insertError,
        } = await supabase
          .from("phone_logs")
          .insert([insertPayload])
          .select()
          .single();

        if (insertError) {
          console.error(
            "Gagal menambah phone log:",
            insertError
          );

          setError(
            "Gagal menambah data telepon. " +
              insertError.message
          );

          return;
        }

        console.log(
          "PHONE LOG BERHASIL DIBUAT:",
          data
        );

        setSuccess(
          "Data telepon berhasil disimpan."
        );
      }

      // --------------------------------------------------------
      // REFRESH
      // --------------------------------------------------------

      await fetchPhoneLogs();

      // --------------------------------------------------------
      // RESET
      // --------------------------------------------------------

      setForm(
        getDefaultForm(tab)
      );

      setEditingLog(null);
      setShowModal(false);
    } catch (err) {
      console.error(
        "ERROR SIMPAN PHONE LOG:",
        err
      );

      setError(
        "Terjadi kesalahan saat menyimpan data telepon. " +
          (err?.message || "")
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // DELETE
  // ============================================================

  const handleDelete = async (phone) => {
    if (deleting) {
      return;
    }

    const name =
      phone.caller ||
      phone.destination ||
      "telepon ini";

    const confirmed =
      window.confirm(
        `Apakah kamu yakin ingin menghapus log telepon "${name}"?`
      );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");
    setDeleting(true);

    try {
      const {
        error: deleteError,
      } = await supabase
        .from("phone_logs")
        .delete()
        .eq("id", phone.id);

      if (deleteError) {
        console.error(
          "Gagal menghapus phone log:",
          deleteError
        );

        setError(
          "Gagal menghapus data telepon. " +
            deleteError.message
        );

        return;
      }

      await fetchPhoneLogs();

      setSuccess(
        "Data telepon berhasil dihapus."
      );
    } catch (err) {
      console.error(
        "ERROR DELETE PHONE LOG:",
        err
      );

      setError(
        "Terjadi kesalahan saat menghapus data telepon. " +
          (err?.message || "")
      );
    } finally {
      setDeleting(false);
    }
  };

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    if (filteredLogs.length === 0) {
      window.alert(
        "Tidak ada data telepon yang dapat diexport."
      );

      return;
    }

    const data =
      filteredLogs.map(
        (phone, index) => ({
          No: index + 1,

          Tanggal:
            phone.log_date || "",

          Jam:
            phone.log_time
              ? phone.log_time.substring(
                  0,
                  5
                )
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
      XLSX.utils.json_to_sheet(
        data
      );

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Phone In Out"
    );

    const filename =
      tab === "incoming"
        ? "Data-Telepon-Masuk.xlsx"
        : "Data-Telepon-Keluar.xlsx";

    XLSX.writeFile(
      workbook,
      filename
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

          <h1>
            📞 Phone In / Out
          </h1>

          <p>
            Pencatatan telepon masuk dan telepon keluar.
          </p>
        </div>

        <div className="action-group">

          <button
            type="button"
            className="excel-button"
            onClick={exportExcel}
            disabled={
              loading ||
              filteredLogs.length === 0
            }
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

      {/* ======================================================
          SUCCESS
      ====================================================== */}

      {success && !showModal && (
        <div className="login-success">
          ✅ {success}
        </div>
      )}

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
            alignItems: "center",
            gap: "15px",
            marginBottom: "15px",
            flexWrap: "wrap",
          }}
        >

          {/* ==================================================
              TABS
          ================================================== */}

          <div className="tabs">

            <button
              type="button"
              className={
                tab === "incoming"
                  ? "active"
                  : ""
              }
              onClick={() => {
                if (saving) return;

                setTab("incoming");
                setSearch("");
                setError("");
                setSuccess("");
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
                if (saving) return;

                setTab("outgoing");
                setSearch("");
                setError("");
                setSuccess("");
              }}
            >
              📤 Telepon Keluar
            </button>

          </div>

          {/* ==================================================
              SEARCH
          ================================================== */}

          <div className="search-box">

            🔎

            <input
              type="text"
              placeholder="Cari telepon..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />

          </div>

        </div>

        {/* ====================================================
            TABLE WRAPPER
        ==================================================== */}

        <div className="table-wrapper">

          <table>

            <thead>

              <tr>

                <th>
                  No
                </th>

                <th>
                  Tanggal
                </th>

                <th>
                  Jam
                </th>

                <th>
                  {tab === "incoming"
                    ? "Nama Penelepon"
                    : "Nama Tujuan"}
                </th>

                <th>
                  No Telp / Ext
                </th>

                <th>
                  Keterangan
                </th>

                <th>
                  Aksi
                </th>

              </tr>

            </thead>

            <tbody>

              {/* =================================================
                  LOADING
              ================================================= */}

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
                    ⏳ Memuat data telepon...
                  </td>

                </tr>

              ) : filteredLogs.length === 0 ? (

                /* ===============================================
                   EMPTY
                =============================================== */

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
                    Tidak ada data telepon.
                  </td>

                </tr>

              ) : (

                /* ===============================================
                   DATA
                =============================================== */

                filteredLogs.map(
                  (phone, index) => (

                    <tr
                      key={phone.id}
                    >

                      <td>
                        {index + 1}
                      </td>

                      <td>
                        {phone.log_date ||
                          "-"}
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
                            display:
                              "flex",
                            gap: "6px",
                            flexWrap:
                              "wrap",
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
                            disabled={
                              deleting ||
                              saving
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
                            disabled={
                              deleting ||
                              saving
                            }
                          >
                            {deleting
                              ? "⏳"
                              : "🗑️"}{" "}
                            Delete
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

          {/* ==================================================
              JENIS
          ================================================== */}

          <div className="form-group">

            <label>
              Jenis Telepon
            </label>

            <select
              name="type"
              value={form.type}
              onChange={handleChange}
              disabled={saving}
            >

              <option value="incoming">
                Telepon Masuk
              </option>

              <option value="outgoing">
                Telepon Keluar
              </option>

            </select>

          </div>

          {/* ==================================================
              TANGGAL
          ================================================== */}

          <div className="form-group">

            <label>
              Tanggal
            </label>

            <input
              type="date"
              name="log_date"
              value={form.log_date}
              onChange={handleChange}
              disabled={saving}
            />

          </div>

          {/* ==================================================
              JAM
          ================================================== */}

          <div className="form-group">

            <label>
              Jam
            </label>

            <input
              type="time"
              name="log_time"
              value={form.log_time}
              onChange={handleChange}
              disabled={saving}
            />

          </div>

          {/* ==================================================
              NAMA
          ================================================== */}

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

          {/* ==================================================
              NOMOR
          ================================================== */}

          <div className="form-group">

            <label>
              No Telp / Ext
            </label>

            <input
              type="text"
              name="number"
              value={form.number}
              onChange={handleChange}
              placeholder="Nomor telepon / extension"
              disabled={saving}
            />

          </div>

          {/* ==================================================
              KETERANGAN
          ================================================== */}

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
              disabled={saving}
            />

          </div>

        </div>

        {/* ====================================================
            ERROR MODAL
        ==================================================== */}

        {error && (
          <div className="login-error">
            ⚠️ {error}
          </div>
        )}

        {/* ====================================================
            MODAL ACTIONS
        ==================================================== */}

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