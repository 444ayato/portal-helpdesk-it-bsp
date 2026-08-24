import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import Modal from "../../components/Modal";
import { areas } from "../../data/dummyData";
import { supabase } from "../../lib/supabaseClient";

function Pegawai() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    badge: "",
    ext: "",
    hp: "",
    email: "",
    jabatan: "",
    department: "",
    area: "",
  });

  // ============================================================
  // AMBIL DATA PEGAWAI DARI SUPABASE
  // ============================================================

  const fetchEmployees = async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("employees")
      .select(
        "id, name, badge, ext, hp, email, jabatan, department, area, is_active, created_at, updated_at"
      )
      .order("name", { ascending: true });

    if (error) {
      console.error("Gagal mengambil data pegawai:", error);
      setError(
        "Gagal mengambil data pegawai dari database. " +
          error.message
      );
      setEmployees([]);
      setLoading(false);
      return;
    }

    setEmployees(data || []);
    setLoading(false);
  };

  // ============================================================
  // LOAD DATA SAAT HALAMAN DIBUKA
  // ============================================================

  useEffect(() => {
    fetchEmployees();
  }, []);

  // ============================================================
  // SEARCH
  // ============================================================

  const filtered = employees.filter((employee) =>
    Object.values(employee)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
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
    setEditingEmployee(null);

    setForm({
      name: "",
      badge: "",
      ext: "",
      hp: "",
      email: "",
      jabatan: "",
      department: "",
      area: areas?.[0] || "",
    });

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
  // TUTUP MODAL
  // ============================================================

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingEmployee(null);

    setForm({
      name: "",
      badge: "",
      ext: "",
      hp: "",
      email: "",
      jabatan: "",
      department: "",
      area: "",
    });

    setError("");
  };

  // ============================================================
  // SIMPAN / UPDATE PEGAWAI
  // ============================================================

  const handleSubmit = async () => {
    setError("");

    // Validasi sederhana
    if (!form.name.trim()) {
      setError("Nama pegawai wajib diisi.");
      return;
    }

    if (!form.badge.trim()) {
      setError("Nomor badge wajib diisi.");
      return;
    }

    setSaving(true);

    const payload = {
      name: form.name.trim(),
      badge: form.badge.trim(),
      ext: form.ext.trim() || null,
      hp: form.hp.trim() || null,
      email: form.email.trim() || null,
      jabatan: form.jabatan.trim() || null,
      department: form.department.trim() || null,
      area: form.area.trim() || null,
    };

    // ==========================================================
    // EDIT
    // ==========================================================

    if (editingEmployee) {
      const { error } = await supabase
        .from("employees")
        .update(payload)
        .eq("id", editingEmployee.id);

      if (error) {
        console.error("Gagal update pegawai:", error);

        setError(
          "Gagal mengubah data pegawai. " +
            error.message
        );

        setSaving(false);
        return;
      }
    }

    // ==========================================================
    // TAMBAH
    // ==========================================================

    else {
      const { error } = await supabase
        .from("employees")
        .insert([payload]);

      if (error) {
        console.error("Gagal menambah pegawai:", error);

        setError(
          "Gagal menambah data pegawai. " +
            error.message
        );

        setSaving(false);
        return;
      }
    }

    // Ambil ulang data terbaru
    await fetchEmployees();

    setSaving(false);
    closeModal();
  };

  // ============================================================
  // DELETE PEGAWAI
  // ============================================================

  const handleDelete = async (employee) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus pegawai "${employee.name}"?`
    );

    if (!confirmed) {
      return;
    }

    setError("");

    const { error } = await supabase
      .from("employees")
      .delete()
      .eq("id", employee.id);

    if (error) {
      console.error("Gagal menghapus pegawai:", error);

      setError(
        "Gagal menghapus data pegawai. " +
          error.message
      );

      return;
    }

    await fetchEmployees();
  };

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    const data = filtered.map(
      (employee, index) => ({
        No: index + 1,
        Nama: employee.name,
        Badge: employee.badge,
        Ext: employee.ext || "",
        HP: employee.hp || "",
        Email: employee.email || "",
        Jabatan: employee.jabatan || "",
        Department: employee.department || "",
        Area: employee.area || "",
      })
    );

    const worksheet =
      XLSX.utils.json_to_sheet(data);

    const workbook =
      XLSX.utils.book_new();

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
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            PHONEBOOK
          </div>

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

      <section className="content-card">
        <div className="search-row">
          <div className="search-box">
            🔎

            <input
              placeholder="Cari nama, badge, jabatan, department, ext atau HP..."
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
                <th>Nama</th>
                <th>Badge</th>
                <th>Ext</th>
                <th>HP</th>
                <th>Email</th>
                <th>Jabatan</th>
                <th>Department</th>
                <th>Area</th>
                <th>Aksi</th>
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
                    Memuat data pegawai...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan="10"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada data pegawai.
                  </td>
                </tr>
              ) : (
                filtered.map(
                  (employee, index) => (
                    <tr key={employee.id}>
                      <td>{index + 1}</td>

                      <td>
                        <strong>
                          {employee.name}
                        </strong>
                      </td>

                      <td>
                        <span className="code-badge">
                          {employee.badge}
                        </span>
                      </td>

                      <td>
                        {employee.ext || "-"}
                      </td>

                      <td>
                        {employee.hp || "-"}
                      </td>

                      <td>
                        {employee.email || "-"}
                      </td>

                      <td>
                        {employee.jabatan || "-"}
                      </td>

                      <td>
                        {employee.department || "-"}
                      </td>

                      <td>
                        <span className="area-badge">
                          {employee.area || "-"}
                        </span>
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
                              openEditModal(employee)
                            }
                          >
                            ✏️ Edit
                          </button>

                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() =>
                              handleDelete(employee)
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
            <label>Nama</label>

            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Nama lengkap"
            />
          </div>

          <div className="form-group">
            <label>Badge</label>

            <input
              name="badge"
              value={form.badge}
              onChange={handleChange}
              placeholder="Nomor badge"
            />
          </div>

          <div className="form-group">
            <label>Ext</label>

            <input
              name="ext"
              value={form.ext}
              onChange={handleChange}
              placeholder="Extension"
            />
          </div>

          <div className="form-group">
            <label>HP</label>

            <input
              name="hp"
              value={form.hp}
              onChange={handleChange}
              placeholder="Nomor HP"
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
            />
          </div>

          <div className="form-group">
            <label>Jabatan</label>

            <input
              name="jabatan"
              value={form.jabatan}
              onChange={handleChange}
              placeholder="Jabatan"
            />
          </div>

          <div className="form-group">
            <label>Department</label>

            <input
              name="department"
              value={form.department}
              onChange={handleChange}
              placeholder="Department"
            />
          </div>

          <div className="form-group">
            <label>Area</label>

            <select
              name="area"
              value={form.area}
              onChange={handleChange}
            >
              <option value="">
                Pilih Area
              </option>

              {areas?.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ERROR DI DALAM MODAL */}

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