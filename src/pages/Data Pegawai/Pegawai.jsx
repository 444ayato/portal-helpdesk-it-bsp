import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import Modal from "../../components/Modal";
import { supabase } from "../../lib/supabaseClient";

const EMPTY_FORM = {
  name: "",
  badge: "",
  ext: "",
  hp: "",
  email: "",
  jabatan: "",
  department: "",
  area: "",
};

function Pegawai() {
  const [employees, setEmployees] = useState([]);
  const [technicianIds, setTechnicianIds] = useState(new Set());

  const [search, setSearch] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);

  // ============================================================
  // AMBIL DATA PEGAWAI
  // ============================================================

  const fetchEmployees = async () => {
    const { data, error: fetchError } = await supabase
      .from("employees")
      .select(
        "id, name, badge, ext, hp, email, jabatan, department, area, is_active, created_at, updated_at"
      )
      .order("name", { ascending: true });

    if (fetchError) {
      console.error(
        "Gagal mengambil data pegawai:",
        fetchError
      );

      throw fetchError;
    }

    setEmployees(data || []);
  };

  // ============================================================
  // AMBIL DATA TEKNISI
  //
  // technicians.employee_id -> employees.id
  //
  // Kita hanya membutuhkan employee_id untuk menentukan
  // apakah seorang pegawai adalah teknisi atau bukan.
  // ============================================================

  const fetchTechnicians = async () => {
    const { data, error: technicianError } = await supabase
      .from("technicians")
      .select("employee_id");

    if (technicianError) {
      console.error(
        "Gagal mengambil data teknisi:",
        technicianError
      );

      throw technicianError;
    }

    const ids = new Set(
      (data || [])
        .map((item) => item.employee_id)
        .filter(Boolean)
    );

    setTechnicianIds(ids);
  };

  // ============================================================
  // LOAD SEMUA DATA
  // ============================================================

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        fetchEmployees(),
        fetchTechnicians(),
      ]);
    } catch (fetchError) {
      console.error(
        "Gagal memuat data Data Pegawai:",
        fetchError
      );

      setEmployees([]);
      setTechnicianIds(new Set());

      setError(
        "Gagal mengambil data pegawai dari database. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // LOAD DATA SAAT HALAMAN DIBUKA
  // ============================================================

  useEffect(() => {
    fetchData();
  }, []);

  // ============================================================
  // STATISTIK PEGAWAI
  // ============================================================

  const employeeStats = useMemo(() => {
    const total = employees.length;

    const technicians = employees.filter((employee) =>
      technicianIds.has(employee.id)
    ).length;

    const nonTechnicians = total - technicians;

    return {
      total,
      technicians,
      nonTechnicians,
    };
  }, [employees, technicianIds]);

  // ============================================================
  // FILTER + SEARCH
  // ============================================================

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    let result = employees;

    // ----------------------------------------------------------
    // FILTER TEKNISI / NON-TEKNISI
    // ----------------------------------------------------------

    if (employeeFilter === "technician") {
      result = result.filter((employee) =>
        technicianIds.has(employee.id)
      );
    }

    if (employeeFilter === "non-technician") {
      result = result.filter(
        (employee) => !technicianIds.has(employee.id)
      );
    }

    // ----------------------------------------------------------
    // SEARCH
    // ----------------------------------------------------------

    if (!keyword) {
      return result;
    }

    return result.filter((employee) => {
      const searchableText = [
        employee.name,
        employee.badge,
        employee.ext,
        employee.hp,
        employee.email,
        employee.jabatan,
        employee.department,
        employee.area,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(keyword);
    });
  }, [
    employees,
    technicianIds,
    search,
    employeeFilter,
  ]);

  // ============================================================
  // HANDLE FORM
  // ============================================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ============================================================
  // BUKA MODAL TAMBAH
  // ============================================================

  const openAddModal = () => {
    setEditingEmployee(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setShowModal(true);
  };

  // ============================================================
  // BUKA MODAL EDIT
  // ============================================================

  const openEditModal = (employee) => {
    setEditingEmployee(employee);

    setForm({
      name: employee.name || "",
      badge: employee.badge || "",
      ext: employee.ext || "",
      hp: employee.hp || "",
      email: employee.email || "",
      jabatan: employee.jabatan || "",
      department: employee.department || "",
      area: employee.area || "",
    });

    setError("");
    setShowModal(true);
  };

  // ============================================================
  // RESET FORM
  // ============================================================

  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
    setEditingEmployee(null);
  };

  // ============================================================
  // TUTUP MODAL
  // ============================================================

  const closeModal = () => {
    if (saving) {
      return;
    }

    setShowModal(false);
    resetForm();
    setError("");
  };

  // ============================================================
  // SIMPAN / UPDATE PEGAWAI
  // ============================================================

  const handleSubmit = async () => {
    setError("");

    const name = form.name.trim();
    const badge = form.badge.trim();

    if (!name) {
      setError("Nama pegawai wajib diisi.");
      return;
    }

    if (!badge) {
      setError("Nomor badge wajib diisi.");
      return;
    }

    setSaving(true);

    const payload = {
      name,
      badge,
      ext: form.ext.trim() || null,
      hp: form.hp.trim() || null,
      email: form.email.trim() || null,
      jabatan: form.jabatan.trim() || null,
      department: form.department.trim() || null,
      area: form.area.trim() || null,
    };

    try {
      if (editingEmployee) {
        const { error: updateError } = await supabase
          .from("employees")
          .update(payload)
          .eq("id", editingEmployee.id);

        if (updateError) {
          throw updateError;
        }
      } else {
        const { error: insertError } = await supabase
          .from("employees")
          .insert(payload);

        if (insertError) {
          throw insertError;
        }
      }

      await fetchData();

      setShowModal(false);
      resetForm();
      setError("");
    } catch (saveError) {
      console.error(
        "Gagal menyimpan pegawai:",
        saveError
      );

      setError(
        `Gagal ${
          editingEmployee ? "mengubah" : "menambahkan"
        } data pegawai. Silakan coba lagi.`
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // NONAKTIFKAN PEGAWAI
  //
  // Menggunakan is_active agar aman jika pegawai sudah
  // direferensikan oleh technicians atau tickets.
  // ============================================================

  const handleDelete = async (employee) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menonaktifkan pegawai "${employee.name}"?`
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setDeletingId(employee.id);

    try {
      const { error: deleteError } = await supabase
        .from("employees")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", employee.id);

      if (deleteError) {
        throw deleteError;
      }

      await fetchData();
    } catch (deleteError) {
      console.error(
        "Gagal menonaktifkan pegawai:",
        deleteError
      );

      setError(
        "Gagal menonaktifkan data pegawai. Silakan coba lagi."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // AKTIFKAN KEMBALI PEGAWAI
  // ============================================================

  const handleActivate = async (employee) => {
    setError("");
    setDeletingId(employee.id);

    try {
      const { error: activateError } = await supabase
        .from("employees")
        .update({
          is_active: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", employee.id);

      if (activateError) {
        throw activateError;
      }

      await fetchData();
    } catch (activateError) {
      console.error(
        "Gagal mengaktifkan pegawai:",
        activateError
      );

      setError(
        "Gagal mengaktifkan data pegawai. Silakan coba lagi."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    if (filtered.length === 0) {
      window.alert(
        "Tidak ada data pegawai untuk diekspor."
      );

      return;
    }

    const data = filtered.map((employee, index) => ({
      No: index + 1,
      Nama: employee.name || "",
      Badge: employee.badge || "",
      Ext: employee.ext || "",
      HP: employee.hp || "",
      Email: employee.email || "",
      Jabatan: employee.jabatan || "",
      Department: employee.department || "",
      Area: employee.area || "",
      Kategori: technicianIds.has(employee.id)
        ? "Teknisi"
        : "Non-Teknisi",
      Status: employee.is_active
        ? "Aktif"
        : "Nonaktif",
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Pegawai"
    );

    XLSX.writeFile(
      workbook,
      "Data-Pegawai.xlsx"
    );
  };

  // ============================================================
  // LABEL FILTER AKTIF
  // ============================================================

  const filterLabel =
    employeeFilter === "all"
      ? "Semua Pegawai"
      : employeeFilter === "technician"
      ? "Teknisi"
      : "Non-Teknisi";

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
            DATA PEGAWAI
          </div>

          <h1>Pegawai</h1>

          <p>
            Data direktori pegawai PT Bumi Siak Pusako.
          </p>
        </div>

        <div className="action-group">
          <button
            type="button"
            className="excel-button"
            onClick={exportExcel}
            disabled={loading}
          >
            📊 Export Excel
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={openAddModal}
          >
            + Tambah Pegawai
          </button>
        </div>
      </div>

      {/* ======================================================
          ERROR DATABASE
      ====================================================== */}

      {error && !showModal && (
        <div className="login-error">
          ⚠️ {error}
        </div>
      )}

      {/* ======================================================
          KATEGORI PEGAWAI
      ====================================================== */}

      <section
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(3, minmax(0, 1fr))",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        {/* SEMUA PEGAWAI */}

        <button
          type="button"
          onClick={() =>
            setEmployeeFilter("all")
          }
          aria-pressed={
            employeeFilter === "all"
          }
          style={{
            border:
              employeeFilter === "all"
                ? "2px solid #0b5cab"
                : "1px solid #e2e8f0",
            background:
              employeeFilter === "all"
                ? "#f0f7ff"
                : "#ffffff",
            borderRadius: "14px",
            padding: "18px 20px",
            textAlign: "left",
            cursor: "pointer",
            transition:
              "all 0.2s ease",
            boxShadow:
              employeeFilter === "all"
                ? "0 8px 24px rgba(11, 92, 171, 0.10)"
                : "0 2px 8px rgba(15, 23, 42, 0.04)",
          }}
        >
          <div
            style={{
              fontSize: "13px",
              color: "#64748b",
              marginBottom: "6px",
              fontWeight: "600",
            }}
          >
            SEMUA PEGAWAI
          </div>

          <div
            style={{
              fontSize: "28px",
              fontWeight: "800",
              color: "#0f172a",
              lineHeight: 1.1,
            }}
          >
            {employeeStats.total}
          </div>

          <div
            style={{
              fontSize: "12px",
              color: "#64748b",
              marginTop: "5px",
            }}
          >
            Seluruh data pegawai
          </div>
        </button>

        {/* TEKNISI */}

        <button
          type="button"
          onClick={() =>
            setEmployeeFilter("technician")
          }
          aria-pressed={
            employeeFilter === "technician"
          }
          style={{
            border:
              employeeFilter === "technician"
                ? "2px solid #0b5cab"
                : "1px solid #e2e8f0",
            background:
              employeeFilter === "technician"
                ? "#f0f7ff"
                : "#ffffff",
            borderRadius: "14px",
            padding: "18px 20px",
            textAlign: "left",
            cursor: "pointer",
            transition:
              "all 0.2s ease",
            boxShadow:
              employeeFilter === "technician"
                ? "0 8px 24px rgba(11, 92, 171, 0.10)"
                : "0 2px 8px rgba(15, 23, 42, 0.04)",
          }}
        >
          <div
            style={{
              fontSize: "13px",
              color: "#64748b",
              marginBottom: "6px",
              fontWeight: "600",
            }}
          >
            TEKNISI
          </div>

          <div
            style={{
              fontSize: "28px",
              fontWeight: "800",
              color: "#0f172a",
              lineHeight: 1.1,
            }}
          >
            {employeeStats.technicians}
          </div>

          <div
            style={{
              fontSize: "12px",
              color: "#64748b",
              marginTop: "5px",
            }}
          >
            Pegawai terdaftar sebagai teknisi
          </div>
        </button>

        {/* NON-TEKNISI */}

        <button
          type="button"
          onClick={() =>
            setEmployeeFilter("non-technician")
          }
          aria-pressed={
            employeeFilter === "non-technician"
          }
          style={{
            border:
              employeeFilter === "non-technician"
                ? "2px solid #0b5cab"
                : "1px solid #e2e8f0",
            background:
              employeeFilter === "non-technician"
                ? "#f0f7ff"
                : "#ffffff",
            borderRadius: "14px",
            padding: "18px 20px",
            textAlign: "left",
            cursor: "pointer",
            transition:
              "all 0.2s ease",
            boxShadow:
              employeeFilter === "non-technician"
                ? "0 8px 24px rgba(11, 92, 171, 0.10)"
                : "0 2px 8px rgba(15, 23, 42, 0.04)",
          }}
        >
          <div
            style={{
              fontSize: "13px",
              color: "#64748b",
              marginBottom: "6px",
              fontWeight: "600",
            }}
          >
            NON-TEKNISI
          </div>

          <div
            style={{
              fontSize: "28px",
              fontWeight: "800",
              color: "#0f172a",
              lineHeight: 1.1,
            }}
          >
            {employeeStats.nonTechnicians}
          </div>

          <div
            style={{
              fontSize: "12px",
              color: "#64748b",
              marginTop: "5px",
            }}
          >
            Pegawai bukan teknisi
          </div>
        </button>
      </section>

      {/* ======================================================
          CONTENT
      ====================================================== */}

      <section className="content-card">
        {/* ====================================================
            FILTER INFO
        ==================================================== */}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginBottom: "14px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <strong
              style={{
                fontSize: "15px",
                color: "#0f172a",
              }}
            >
              {filterLabel}
            </strong>

            <div
              style={{
                fontSize: "12px",
                color: "#64748b",
                marginTop: "3px",
              }}
            >
              Menampilkan {filtered.length} data
              {search
                ? ` untuk pencarian "${search}"`
                : ""}
            </div>
          </div>

          {employeeFilter !== "all" && (
            <button
              type="button"
              className="secondary-button"
              onClick={() =>
                setEmployeeFilter("all")
              }
            >
              Tampilkan Semua
            </button>
          )}
        </div>

        {/* ====================================================
            SEARCH
        ==================================================== */}

        <div className="search-row">
          <div className="search-box">
            🔎

            <input
              type="search"
              placeholder="Cari nama, badge, jabatan, department, ext atau HP..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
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
                <th>Nama</th>
                <th>Badge</th>
                <th>Kategori</th>
                <th>Ext</th>
                <th>HP</th>
                <th>Email</th>
                <th>Jabatan</th>
                <th>Department</th>
                <th>Area</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="12"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Memuat data pegawai...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan="12"
                    style={{
                      textAlign: "center",
                      padding: "40px 20px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "28px",
                        marginBottom: "8px",
                      }}
                    >
                      👥
                    </div>

                    <strong>
                      {search
                        ? "Data pegawai tidak ditemukan."
                        : employeeFilter ===
                          "technician"
                        ? "Belum ada pegawai yang terdaftar sebagai teknisi."
                        : employeeFilter ===
                          "non-technician"
                        ? "Tidak ada pegawai non-teknisi."
                        : "Belum ada data pegawai."}
                    </strong>

                    {search && (
                      <div
                        style={{
                          marginTop: "6px",
                          color: "#64748b",
                          fontSize: "13px",
                        }}
                      >
                        Coba gunakan kata kunci
                        pencarian yang berbeda.
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((employee, index) => {
                  const isTechnician =
                    technicianIds.has(employee.id);

                  return (
                    <tr key={employee.id}>
                      <td>{index + 1}</td>

                      {/* NAMA */}

                      <td>
                        <strong>
                          {employee.name || "-"}
                        </strong>
                      </td>

                      {/* BADGE */}

                      <td>
                        <span className="code-badge">
                          {employee.badge || "-"}
                        </span>
                      </td>

                      {/* KATEGORI */}

                      <td>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            padding:
                              "5px 9px",
                            borderRadius:
                              "999px",
                            fontSize: "11px",
                            fontWeight: "700",
                            background:
                              isTechnician
                                ? "#eef6ff"
                                : "#f1f5f9",
                            color:
                              isTechnician
                                ? "#0b5cab"
                                : "#475569",
                            border:
                              isTechnician
                                ? "1px solid #cfe4ff"
                                : "1px solid #e2e8f0",
                            whiteSpace:
                              "nowrap",
                          }}
                        >
                          {isTechnician
                            ? "Teknisi"
                            : "Non-Teknisi"}
                        </span>
                      </td>

                      {/* EXT */}

                      <td>
                        {employee.ext || "-"}
                      </td>

                      {/* HP */}

                      <td>
                        {employee.hp || "-"}
                      </td>

                      {/* EMAIL */}

                      <td>
                        {employee.email || "-"}
                      </td>

                      {/* JABATAN */}

                      <td>
                        {employee.jabatan || "-"}
                      </td>

                      {/* DEPARTMENT */}

                      <td>
                        {employee.department || "-"}
                      </td>

                      {/* AREA */}

                      <td>
                        <span className="area-badge">
                          {employee.area || "-"}
                        </span>
                      </td>

                      {/* STATUS */}

                      <td>
                        <span
                          className={`status-pill ${
                            employee.is_active
                              ? "success"
                              : "danger"
                          }`}
                        >
                          {employee.is_active
                            ? "● Aktif"
                            : "● Nonaktif"}
                        </span>
                      </td>

                      {/* AKSI */}

                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="edit-button"
                            onClick={() =>
                              openEditModal(
                                employee
                              )
                            }
                            title="Edit pegawai"
                            disabled={
                              deletingId ===
                              employee.id
                            }
                          >
                            ✏️
                          </button>

                          {employee.is_active ? (
                            <button
                              type="button"
                              className="delete-button"
                              onClick={() =>
                                handleDelete(
                                  employee
                                )
                              }
                              title="Nonaktifkan pegawai"
                              disabled={
                                deletingId ===
                                employee.id
                              }
                            >
                              {deletingId ===
                              employee.id
                                ? "⏳"
                                : "🗑️"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() =>
                                handleActivate(
                                  employee
                                )
                              }
                              title="Aktifkan kembali"
                              disabled={
                                deletingId ===
                                employee.id
                              }
                            >
                              ↩️ Aktifkan
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ======================================================
          MODAL TAMBAH / EDIT PEGAWAI
      ====================================================== */}

      <Modal
        isOpen={showModal}
        title={
          editingEmployee
            ? "✏️ Edit Pegawai"
            : "👨‍💼 Tambah Pegawai"
        }
        onClose={closeModal}
        width="800px"
      >
        <div className="form-grid two-column">
          <div className="form-group">
            <label>Nama *</label>

            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Nama lengkap"
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>Badge *</label>

            <input
              name="badge"
              value={form.badge}
              onChange={handleChange}
              placeholder="Nomor badge"
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>Ext</label>

            <input
              name="ext"
              value={form.ext}
              onChange={handleChange}
              placeholder="Extension"
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>HP</label>

            <input
              name="hp"
              value={form.hp}
              onChange={handleChange}
              placeholder="Nomor HP"
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>Email</label>

            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Email"
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>Jabatan</label>

            <input
              name="jabatan"
              value={form.jabatan}
              onChange={handleChange}
              placeholder="Jabatan"
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>Department</label>

            <input
              name="department"
              value={form.department}
              onChange={handleChange}
              placeholder="Department"
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label>Area</label>

            <input
              name="area"
              value={form.area}
              onChange={handleChange}
              placeholder="Contoh: Pekanbaru"
              disabled={saving}
            />
          </div>
        </div>

        <div
          style={{
            marginTop: "14px",
            padding: "12px 14px",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            fontSize: "12px",
            color: "#64748b",
            lineHeight: 1.5,
          }}
        >
          <strong
            style={{
              color: "#334155",
            }}
          >
            Kategori Teknisi:
          </strong>{" "}
          status Teknisi / Non-Teknisi ditentukan
          otomatis berdasarkan data petugas teknisi.
          Pengaturan teknisi dilakukan melalui menu{" "}
          <strong
            style={{
              color: "#334155",
            }}
          >
            Kelola Teknisi
          </strong>
          .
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
              : editingEmployee
              ? "💾 Simpan Perubahan"
              : "💾 Simpan Pegawai"}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default Pegawai;