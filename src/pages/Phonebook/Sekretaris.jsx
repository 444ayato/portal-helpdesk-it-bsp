import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import Modal from "../../components/Modal";
import { supabase } from "../../lib/supabaseClient";

const EMPTY_FORM = {
  name: "",
  badge: "",
  ext: "",
  hp: "",
  jabatan: "",
  department: "",
  area: "",
};

function Sekretaris() {
  const [secretaries, setSecretaries] = useState([]);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingSecretary, setEditingSecretary] =
    useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);

  // ============================================================
  // AMBIL DATA SEKRETARIS DARI SUPABASE
  // ============================================================

  const fetchSecretaries = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } =
        await supabase
          .from("secretaries")
          .select(
            "id, name, badge, ext, hp, jabatan, department, area, is_active, created_at, updated_at"
          )
          .order("name", { ascending: true });

      if (fetchError) {
        throw fetchError;
      }

      setSecretaries(data || []);
    } catch (fetchError) {
      console.error(
        "Gagal mengambil data sekretaris:",
        fetchError
      );

      setSecretaries([]);

      setError(
        `Gagal mengambil data sekretaris dari database. ${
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
    fetchSecretaries();
  }, []);

  // ============================================================
  // SEARCH
  // ============================================================

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return secretaries;
    }

    return secretaries.filter((secretary) => {
      const searchableText = [
        secretary.name,
        secretary.badge,
        secretary.ext,
        secretary.hp,
        secretary.jabatan,
        secretary.department,
        secretary.area,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(keyword);
    });
  }, [secretaries, search]);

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
    setEditingSecretary(null);
    setForm({ ...EMPTY_FORM });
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
  // RESET FORM
  // ============================================================

  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
    setEditingSecretary(null);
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
  // SIMPAN / UPDATE SEKRETARIS
  // ============================================================

  const handleSubmit = async () => {
    setError("");

    const name = form.name.trim();

    if (!name) {
      setError("Nama sekretaris wajib diisi.");
      return;
    }

    setSaving(true);

    const payload = {
      name,
      badge: form.badge.trim() || null,
      ext: form.ext.trim() || null,
      hp: form.hp.trim() || null,
      jabatan: form.jabatan.trim() || null,
      department: form.department.trim() || null,
      area: form.area.trim() || null,
    };

    try {
      if (editingSecretary) {
        const { error: updateError } =
          await supabase
            .from("secretaries")
            .update(payload)
            .eq("id", editingSecretary.id);

        if (updateError) {
          throw updateError;
        }
      } else {
        const { error: insertError } =
          await supabase
            .from("secretaries")
            .insert(payload);

        if (insertError) {
          throw insertError;
        }
      }

      await fetchSecretaries();

      setShowModal(false);
      resetForm();
      setError("");
    } catch (saveError) {
      console.error(
        "Gagal menyimpan sekretaris:",
        saveError
      );

      setError(
        `Gagal ${
          editingSecretary
            ? "mengubah"
            : "menambahkan"
        } data sekretaris. ${
          saveError?.message ||
          "Terjadi kesalahan."
        }`
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // NONAKTIFKAN SEKRETARIS
  // ============================================================

  const handleDelete = async (secretary) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menonaktifkan sekretaris "${secretary.name}"?`
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setDeletingId(secretary.id);

    try {
      const { error: deleteError } =
        await supabase
          .from("secretaries")
          .update({
            is_active: false,
            updated_at:
              new Date().toISOString(),
          })
          .eq("id", secretary.id);

      if (deleteError) {
        throw deleteError;
      }

      await fetchSecretaries();
    } catch (deleteError) {
      console.error(
        "Gagal menonaktifkan sekretaris:",
        deleteError
      );

      setError(
        `Gagal menonaktifkan data sekretaris. ${
          deleteError?.message ||
          "Terjadi kesalahan."
        }`
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // AKTIFKAN KEMBALI SEKRETARIS
  // ============================================================

  const handleActivate = async (secretary) => {
    setError("");
    setDeletingId(secretary.id);

    try {
      const { error: activateError } =
        await supabase
          .from("secretaries")
          .update({
            is_active: true,
            updated_at:
              new Date().toISOString(),
          })
          .eq("id", secretary.id);

      if (activateError) {
        throw activateError;
      }

      await fetchSecretaries();
    } catch (activateError) {
      console.error(
        "Gagal mengaktifkan sekretaris:",
        activateError
      );

      setError(
        `Gagal mengaktifkan data sekretaris. ${
          activateError?.message ||
          "Terjadi kesalahan."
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
      window.alert(
        "Tidak ada data sekretaris untuk diekspor."
      );
      return;
    }

    const data = filtered.map(
      (secretary, index) => ({
        No: index + 1,
        Nama: secretary.name || "",
        Badge: secretary.badge || "",
        Ext: secretary.ext || "",
        HP: secretary.hp || "",
        Jabatan: secretary.jabatan || "",
        Department:
          secretary.department || "",
        Area: secretary.area || "",
        Status: secretary.is_active
          ? "Aktif"
          : "Nonaktif",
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
      {/* ======================================================
          HEADER
      ====================================================== */}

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
            disabled={loading}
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
                    colSpan="10"
                    style={{
                      textAlign:
                        "center",
                      padding: "30px",
                    }}
                  >
                    Memuat data sekretaris...
                  </td>
                </tr>
              ) : filtered.length ===
                0 ? (
                <tr>
                  <td
                    colSpan="10"
                    style={{
                      textAlign:
                        "center",
                      padding: "30px",
                    }}
                  >
                    {search
                      ? "Data sekretaris tidak ditemukan."
                      : "Belum ada data sekretaris."}
                  </td>
                </tr>
              ) : (
                filtered.map(
                  (secretary, index) => (
                    <tr
                      key={
                        secretary.id
                      }
                    >
                      <td>
                        {index + 1}
                      </td>

                      <td>
                        <strong>
                          {secretary.name ||
                            "-"}
                        </strong>
                      </td>

                      <td>
                        <span className="code-badge">
                          {secretary.badge ||
                            "-"}
                        </span>
                      </td>

                      <td>
                        {secretary.ext ||
                          "-"}
                      </td>

                      <td>
                        {secretary.hp ||
                          "-"}
                      </td>

                      <td>
                        {secretary.jabatan ||
                          "-"}
                      </td>

                      <td>
                        {secretary.department ||
                          "-"}
                      </td>

                      <td>
                        <span className="area-badge">
                          {secretary.area ||
                            "-"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`status-pill ${
                            secretary.is_active
                              ? "success"
                              : "danger"
                          }`}
                        >
                          {secretary.is_active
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
                              openEditModal(
                                secretary
                              )
                            }
                            title="Edit sekretaris"
                            disabled={
                              deletingId ===
                              secretary.id
                            }
                          >
                            ✏️
                          </button>

                          {secretary.is_active ? (
                            <button
                              type="button"
                              className="delete-button"
                              onClick={() =>
                                handleDelete(
                                  secretary
                                )
                              }
                              title="Nonaktifkan sekretaris"
                              disabled={
                                deletingId ===
                                secretary.id
                              }
                            >
                              {deletingId ===
                              secretary.id
                                ? "⏳"
                                : "🗑️"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() =>
                                handleActivate(
                                  secretary
                                )
                              }
                              title="Aktifkan kembali"
                              disabled={
                                deletingId ===
                                secretary.id
                              }
                            >
                              ↩️ Aktifkan
                            </button>
                          )}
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
          editingSecretary
            ? "✏️ Edit Sekretaris"
            : "👩‍💼 Tambah Sekretaris"
        }
        onClose={closeModal}
        width="750px"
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
            <label>Badge</label>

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
              : editingSecretary
              ? "💾 Simpan Perubahan"
              : "💾 Simpan Sekretaris"}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default Sekretaris;