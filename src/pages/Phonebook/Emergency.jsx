import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import Modal from "../../components/Modal";
import { supabase } from "../../lib/supabaseClient";

const EMPTY_FORM = {
  name: "",
  ext: "",
  hp: "",
  lokasi: "",
  description: "",
};

function Emergency() {
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] =
    useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);

  // ============================================================
  // AMBIL DATA EMERGENCY DARI SUPABASE
  // ============================================================

  const fetchContacts = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } =
        await supabase
          .from("emergency_contacts")
          .select(
            "id, name, ext, hp, lokasi, description, is_active, created_at, updated_at"
          )
          .order("name", { ascending: true });

      if (fetchError) {
        throw fetchError;
      }

      setContacts(data || []);
    } catch (fetchError) {
      console.error(
        "Gagal mengambil data emergency:",
        fetchError
      );

      setContacts([]);

      setError(
        `Gagal mengambil data emergency dari database. ${
          fetchError?.message ||
          "Terjadi kesalahan."
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // LOAD DATA
  // ============================================================

  useEffect(() => {
    fetchContacts();
  }, []);

  // ============================================================
  // SEARCH
  // ============================================================

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return contacts;
    }

    return contacts.filter((contact) => {
      const searchableText = [
        contact.name,
        contact.ext,
        contact.hp,
        contact.lokasi,
        contact.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(keyword);
    });
  }, [contacts, search]);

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
  // MODAL TAMBAH
  // ============================================================

  const openAddModal = () => {
    setEditingContact(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setShowModal(true);
  };

  // ============================================================
  // MODAL EDIT
  // ============================================================

  const openEditModal = (contact) => {
    setEditingContact(contact);

    setForm({
      name: contact.name || "",
      ext: contact.ext || "",
      hp: contact.hp || "",
      lokasi: contact.lokasi || "",
      description: contact.description || "",
    });

    setError("");
    setShowModal(true);
  };

  // ============================================================
  // RESET FORM
  // ============================================================

  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
    setEditingContact(null);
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
  // SIMPAN / UPDATE
  // ============================================================

  const handleSubmit = async () => {
    setError("");

    const name = form.name.trim();

    if (!name) {
      setError(
        "Nama emergency wajib diisi."
      );
      return;
    }

    setSaving(true);

    const payload = {
      name,
      ext: form.ext.trim() || null,
      hp: form.hp.trim() || null,
      lokasi: form.lokasi.trim() || null,
      description:
        form.description.trim() || null,
    };

    try {
      if (editingContact) {
        const { error: updateError } =
          await supabase
            .from("emergency_contacts")
            .update(payload)
            .eq("id", editingContact.id);

        if (updateError) {
          throw updateError;
        }
      } else {
        const { error: insertError } =
          await supabase
            .from("emergency_contacts")
            .insert(payload);

        if (insertError) {
          throw insertError;
        }
      }

      await fetchContacts();

      setShowModal(false);
      resetForm();
      setError("");
    } catch (saveError) {
      console.error(
        "Gagal menyimpan emergency:",
        saveError
      );

      setError(
        `Gagal ${
          editingContact
            ? "mengubah"
            : "menambahkan"
        } data emergency. ${
          saveError?.message ||
          "Terjadi kesalahan."
        }`
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // NONAKTIFKAN EMERGENCY
  // ============================================================

  const handleDelete = async (contact) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menonaktifkan "${contact.name}"?`
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setDeletingId(contact.id);

    try {
      const { error: deleteError } =
        await supabase
          .from("emergency_contacts")
          .update({
            is_active: false,
            updated_at:
              new Date().toISOString(),
          })
          .eq("id", contact.id);

      if (deleteError) {
        throw deleteError;
      }

      await fetchContacts();
    } catch (deleteError) {
      console.error(
        "Gagal menonaktifkan emergency:",
        deleteError
      );

      setError(
        `Gagal menonaktifkan data emergency. ${
          deleteError?.message ||
          "Terjadi kesalahan."
        }`
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // AKTIFKAN KEMBALI
  // ============================================================

  const handleActivate = async (contact) => {
    setError("");
    setDeletingId(contact.id);

    try {
      const { error: activateError } =
        await supabase
          .from("emergency_contacts")
          .update({
            is_active: true,
            updated_at:
              new Date().toISOString(),
          })
          .eq("id", contact.id);

      if (activateError) {
        throw activateError;
      }

      await fetchContacts();
    } catch (activateError) {
      console.error(
        "Gagal mengaktifkan emergency:",
        activateError
      );

      setError(
        `Gagal mengaktifkan data emergency. ${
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
        "Tidak ada data emergency untuk diekspor."
      );
      return;
    }

    const data = filtered.map(
      (contact, index) => ({
        No: index + 1,
        Nama: contact.name || "",
        Ext: contact.ext || "",
        HP: contact.hp || "",
        Lokasi: contact.lokasi || "",
        Deskripsi:
          contact.description || "",
        Status: contact.is_active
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
      "Emergency"
    );

    XLSX.writeFile(
      workbook,
      "Data-Emergency.xlsx"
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

          <h1>🚨 Emergency</h1>

          <p>
            Daftar kontak emergency dan
            layanan penting.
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
            + Tambah Emergency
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
          CONTENT
      ====================================================== */}

      <section className="content-card">
        <div className="search-row">
          <div className="search-box">
            🔎

            <input
              type="search"
              placeholder="Cari nama, ext, HP, lokasi atau deskripsi..."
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
                <th>Ext</th>
                <th>HP</th>
                <th>Lokasi</th>
                <th>Deskripsi</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="8"
                    style={{
                      textAlign:
                        "center",
                      padding: "30px",
                    }}
                  >
                    Memuat data emergency...
                  </td>
                </tr>
              ) : filtered.length ===
                0 ? (
                <tr>
                  <td
                    colSpan="8"
                    style={{
                      textAlign:
                        "center",
                      padding: "30px",
                    }}
                  >
                    {search
                      ? "Data emergency tidak ditemukan."
                      : "Belum ada data emergency."}
                  </td>
                </tr>
              ) : (
                filtered.map(
                  (contact, index) => (
                    <tr
                      key={contact.id}
                    >
                      <td>
                        {index + 1}
                      </td>

                      <td>
                        <strong>
                          {contact.name ||
                            "-"}
                        </strong>
                      </td>

                      <td>
                        {contact.ext ||
                          "-"}
                      </td>

                      <td>
                        {contact.hp ||
                          "-"}
                      </td>

                      <td>
                        <span className="area-badge">
                          {contact.lokasi ||
                            "-"}
                        </span>
                      </td>

                      <td>
                        {contact.description ||
                          "-"}
                      </td>

                      <td>
                        <span
                          className={`status-pill ${
                            contact.is_active
                              ? "success"
                              : "danger"
                          }`}
                        >
                          {contact.is_active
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
                                contact
                              )
                            }
                            title="Edit emergency"
                            disabled={
                              deletingId ===
                              contact.id
                            }
                          >
                            ✏️
                          </button>

                          {contact.is_active ? (
                            <button
                              type="button"
                              className="delete-button"
                              onClick={() =>
                                handleDelete(
                                  contact
                                )
                              }
                              title="Nonaktifkan emergency"
                              disabled={
                                deletingId ===
                                contact.id
                              }
                            >
                              {deletingId ===
                              contact.id
                                ? "⏳"
                                : "🗑️"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() =>
                                handleActivate(
                                  contact
                                )
                              }
                              title="Aktifkan kembali"
                              disabled={
                                deletingId ===
                                contact.id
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
          editingContact
            ? "✏️ Edit Emergency"
            : "🚨 Tambah Emergency"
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
              placeholder="Nama kontak emergency"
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
            <label>Lokasi</label>

            <input
              name="lokasi"
              value={form.lokasi}
              onChange={handleChange}
              placeholder="Lokasi"
              disabled={saving}
            />
          </div>

          <div
            className="form-group"
            style={{
              gridColumn:
                "1 / -1",
            }}
          >
            <label>
              Deskripsi
            </label>

            <textarea
              name="description"
              value={
                form.description
              }
              onChange={
                handleChange
              }
              placeholder="Keterangan emergency"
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
              : editingContact
              ? "💾 Simpan Perubahan"
              : "💾 Simpan Emergency"}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default Emergency;