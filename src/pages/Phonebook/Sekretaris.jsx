import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import Modal from "../../components/Modal";
import { areas } from "../../data/dummyData";
import { supabase } from "../../lib/supabaseClient";

function Sekretaris() {
  const [secretaries, setSecretaries] = useState([]);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingSecretary, setEditingSecretary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    badge: "",
    ext: "",
    hp: "",
    jabatan: "",
    department: "",
    area: "",
  });

  // ============================================================
  // AMBIL DATA SEKRETARIS DARI SUPABASE
  // ============================================================

  const fetchSecretaries = async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("secretaries")
      .select(
        "id, name, badge, ext, hp, jabatan, department, area, is_active, created_at, updated_at"
      )
      .order("name", { ascending: true });

    if (error) {
      console.error(
        "Gagal mengambil data sekretaris:",
        error
      );

      setError(
        "Gagal mengambil data sekretaris dari database. " +
          error.message
      );

      setSecretaries([]);
      setLoading(false);
      return;
    }

    setSecretaries(data || []);
    setLoading(false);
  };

  // ============================================================
  // LOAD DATA SAAT HALAMAN DIBUKA
  // ============================================================

  useEffect(() => {
    fetchSecretaries();
  }, []);

  // ============================================================
  // SEARCH
  // ============================================================

  const filtered = secretaries.filter((item) =>
    Object.values(item)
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
    setEditingSecretary(null);

    setForm({
      name: "",
      badge: "",
      ext: "",
      hp: "",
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

  const openEditModal = (secretary) => {
    setEditingSecretary(secretary);

    setForm({
      name: secretary.name || "",
      badge: secretary.badge || "",
      ext: secretary.ext || "",
      hp: secretary.hp || "",
      jabatan: secretary.jabatan || "",
      department: secretary.department || "",
      area: secretary.area || "",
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
    setEditingSecretary(null);

    setForm({
      name: "",
      badge: "",
      ext: "",
      hp: "",
      jabatan: "",
      department: "",
      area: "",
    });

    setError("");
  };

  // ============================================================
  // SIMPAN / UPDATE SEKRETARIS
  // ============================================================

  const handleSubmit = async () => {
    setError("");

    // Validasi sederhana
    if (!form.name.trim()) {
      setError("Nama sekretaris wajib diisi.");
      return;
    }

    setSaving(true);

    const payload = {
      name: form.name.trim(),
      badge: form.badge.trim() || null,
      ext: form.ext.trim() || null,
      hp: form.hp.trim() || null,
      jabatan: form.jabatan.trim() || null,
      department: form.department.trim() || null,
      area: form.area.trim() || null,
    };

    // ==========================================================
    // EDIT
    // ==========================================================

    if (editingSecretary) {
      const { error } = await supabase
        .from("secretaries")
        .update(payload)
        .eq("id", editingSecretary.id);

      if (error) {
        console.error(
          "Gagal update sekretaris:",
          error
        );

        setError(
          "Gagal mengubah data sekretaris. " +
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
        .from("secretaries")
        .insert([payload]);

      if (error) {
        console.error(
          "Gagal menambah sekretaris:",
          error
        );

        setError(
          "Gagal menambah data sekretaris. " +
            error.message
        );

        setSaving(false);
        return;
      }
    }

    // Ambil ulang data terbaru
    await fetchSecretaries();

    setSaving(false);
    closeModal();
  };

  // ============================================================
  // DELETE SEKRETARIS
  // ============================================================

  const handleDelete = async (secretary) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus sekretaris "${secretary.name}"?`
    );

    if (!confirmed) {
      return;
    }

    setError("");

    const { error } = await supabase
      .from("secretaries")
      .delete()
      .eq("id", secretary.id);

    if (error) {
      console.error(
        "Gagal menghapus sekretaris:",
        error
      );

      setError(
        "Gagal menghapus data sekretaris. " +
          error.message
      );

      return;
    }

    await fetchSecretaries();
  };

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    const data = filtered.map(
      (item, index) => ({
        No: index + 1,
        Nama: item.name,
        Badge: item.badge || "",
        Ext: item.ext || "",
        HP: item.hp || "",
        Jabatan: item.jabatan || "",
        Department: item.department || "",
        Area: item.area || "",
      })
    );

    const worksheet =
      XLSX.utils.json_to_sheet(data);

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Sekretaris"
    );

    XLSX.writeFile(
      workbook,
      "Data-Sekretaris.xlsx"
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

          <h1>👩‍💼 Sekretaris</h1>

          <p>
            Data sekretaris dan kontak internal.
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
            + Tambah Sekretaris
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

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Nama</th>
                <th>Ext</th>
                <th>HP</th>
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
                    colSpan="8"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Memuat data sekretaris...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan="8"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada data sekretaris.
                  </td>
                </tr>
              ) : (
                filtered.map(
                  (item, index) => (
                    <tr key={item.id}>
                      <td>{index + 1}</td>

                      <td>
                        <strong>
                          {item.name}
                        </strong>
                      </td>

                      <td>
                        {item.ext || "-"}
                      </td>

                      <td>
                        {item.hp || "-"}
                      </td>

                      <td>
                        {item.jabatan || "-"}
                      </td>

                      <td>
                        {item.department || "-"}
                      </td>

                      <td>
                        <span className="area-badge">
                          {item.area || "-"}
                        </span>
                      </td>

                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="edit-button"
                            onClick={() =>
                              openEditModal(item)
                            }
                            title="Edit sekretaris"
                          >
                            ✏️
                          </button>

                          <button
                            type="button"
                            className="delete-button"
                            onClick={() =>
                              handleDelete(item)
                            }
                            title="Hapus sekretaris"
                          >
                            🗑️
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
          MODAL TAMBAH / EDIT SEKRETARIS
      ====================================================== */}

      <Modal
        isOpen={showModal}
        title={
          editingSecretary
            ? "✏️ Edit Sekretaris"
            : "👩‍💼 Tambah Sekretaris"
        }
        onClose={closeModal}
        width="750px"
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
                <option
                  key={area}
                  value={area}
                >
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
              : editingSecretary
              ? "💾 Simpan Perubahan"
              : "💾 Simpan"}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default Sekretaris;