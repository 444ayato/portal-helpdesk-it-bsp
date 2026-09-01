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
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);

  // ============================================================
  // AMBIL DATA PEGAWAI DARI SUPABASE
  // ============================================================

  const fetchEmployees = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("employees")
        .select(
          "id, name, badge, ext, hp, email, jabatan, department, area, is_active, created_at, updated_at"
        )
        .order("name", { ascending: true });

      if (fetchError) {
        throw fetchError;
      }

      setEmployees(data || []);
    } catch (fetchError) {
      console.error("Gagal mengambil data pegawai:", fetchError);

      setEmployees([]);

      setError(
        `Gagal mengambil data pegawai dari database. ${
          fetchError?.message || "Terjadi kesalahan."
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // LOAD DATA SAAT HALAMAN DIBUKA
  // ============================================================

  useEffect(() => {
    fetchEmployees();
  }, []);

  // ============================================================
  // FILTER / SEARCH
  // ============================================================

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return employees;
    }

    return employees.filter((employee) => {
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
  }, [employees, search]);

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

      await fetchEmployees();

      setShowModal(false);
      resetForm();
      setError("");
    } catch (saveError) {
      console.error("Gagal menyimpan pegawai:", saveError);

      setError(
        `Gagal ${
          editingEmployee ? "mengubah" : "menambahkan"
        } data pegawai. ${
          saveError?.message || "Terjadi kesalahan."
        }`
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

      await fetchEmployees();
    } catch (deleteError) {
      console.error("Gagal menonaktifkan pegawai:", deleteError);

      setError(
        `Gagal menonaktifkan data pegawai. ${
          deleteError?.message || "Terjadi kesalahan."
        }`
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

      await fetchEmployees();
    } catch (activateError) {
      console.error("Gagal mengaktifkan pegawai:", activateError);

      setError(
        `Gagal mengaktifkan data pegawai. ${
          activateError?.message || "Terjadi kesalahan."
        }`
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
      window.alert("Tidak ada data pegawai untuk diekspor.");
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
      Status: employee.is_active ? "Aktif" : "Nonaktif",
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
  // RENDER
  // ============================================================

  return (
    <div className="page">
      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className="page-heading">
        <div>
          <div className="eyebrow">PHONEBOOK</div>

          <h1>👨‍💼 Pegawai</h1>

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
          CONTENT
      ====================================================== */}

      <section className="content-card">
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
                    colSpan="11"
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
                    colSpan="11"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    {search
                      ? "Data pegawai tidak ditemukan."
                      : "Belum ada data pegawai."}
                  </td>
                </tr>
              ) : (
                filtered.map((employee, index) => (
                  <tr key={employee.id}>
                    <td>{index + 1}</td>

                    <td>
                      <strong>
                        {employee.name || "-"}
                      </strong>
                    </td>

                    <td>
                      <span className="code-badge">
                        {employee.badge || "-"}
                      </span>
                    </td>

                    <td>{employee.ext || "-"}</td>

                    <td>{employee.hp || "-"}</td>

                    <td>{employee.email || "-"}</td>

                    <td>{employee.jabatan || "-"}</td>

                    <td>
                      {employee.department || "-"}
                    </td>

                    <td>
                      <span className="area-badge">
                        {employee.area || "-"}
                      </span>
                    </td>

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

                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() =>
                            openEditModal(employee)
                          }
                          title="Edit pegawai"
                          disabled={
                            deletingId === employee.id
                          }
                        >
                          ✏️
                        </button>

                        {employee.is_active ? (
                          <button
                            type="button"
                            className="delete-button"
                            onClick={() =>
                              handleDelete(employee)
                            }
                            title="Nonaktifkan pegawai"
                            disabled={
                              deletingId === employee.id
                            }
                          >
                            {deletingId === employee.id
                              ? "⏳"
                              : "🗑️"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() =>
                              handleActivate(employee)
                            }
                            title="Aktifkan kembali"
                            disabled={
                              deletingId === employee.id
                            }
                          >
                            ↩️ Aktifkan
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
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