
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import Modal from "@/Components/Modal";
import { useToast } from "@/Components/Toast";
import { apiGet, apiPost, apiPut } from "@/Services/api";

function unwrapRows(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.contacts)) return response.contacts;
  return [];
}

function getErrorMessage(error, fallback) {
  return error instanceof Error && error.message
    ? error.message
    : fallback;
}

function isContactActive(contact) {
  return (
    contact.is_active === true ||
    contact.is_active === 1 ||
    contact.is_active === "1"
  );
}

const EMPTY_FORM = {
  name: "",
  ext: "",
  hp: "",
  lokasi: "",
  description: "",
};

function Emergency({
  emergencyContacts: initialEmergencyContacts = [],
}) {
  const toast = useToast();

  const [contacts, setContacts] = useState(initialEmergencyContacts);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);

  const [loading, setLoading] = useState(initialEmergencyContacts.length === 0);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [form, setForm] = useState({ ...EMPTY_FORM });

  // ============================================================
  // AMBIL DATA EMERGENCY DARI LARAVEL API
  // ============================================================

  const fetchContacts = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiGet("emergency-contacts");

      if (response?.success === false) {
        throw new Error(
          response?.message || "Gagal mengambil data emergency."
        );
      }

      const rows = unwrapRows(response);

      rows.sort((a, b) =>
        String(a.name || "").localeCompare(
          String(b.name || ""),
          "id"
        )
      );

      setContacts(rows);

      return true;
    } catch (fetchError) {
      console.error(
        "Gagal mengambil data emergency:",
        fetchError
      );

      setContacts([]);

      setError(
        `Gagal mengambil data emergency dari Laravel API. ${getErrorMessage(
          fetchError,
          "Periksa koneksi backend, route emergency-contacts, dan tabel MySQL."
        )}`
      );

      return false;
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
        isContactActive(contact) ? "aktif" : "nonaktif",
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

    setError("");
  };

  // ============================================================
  // MODAL TAMBAH
  // ============================================================

  const openAddModal = () => {
    if (saving || deletingId !== null) return;

    setEditingContact(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setShowModal(true);
  };

  // ============================================================
  // MODAL EDIT
  // ============================================================

  const openEditModal = (contact) => {
    if (saving || deletingId !== null) return;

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
    if (saving) return;

    setShowModal(false);
    resetForm();
    setError("");
  };

  // ============================================================
  // SIMPAN / UPDATE
  // ============================================================

  const handleSubmit = async () => {
    if (saving) return;

    setError("");

    const name = form.name.trim();

    if (!name) {
      setError("Nama emergency wajib diisi.");
      return;
    }

    const isEditing = Boolean(editingContact);

    const payload = {
      name,
      ext: form.ext.trim() || null,
      hp: form.hp.trim() || null,
      lokasi: form.lokasi.trim() || null,
      description: form.description.trim() || null,
    };

    setSaving(true);

    try {
      if (isEditing) {
        await apiPut(
          `emergency-contacts/${encodeURIComponent(
            editingContact.id
          )}`,
          payload
        );
      } else {
        await apiPost("emergency-contacts", payload);
      }

      const refreshed = await fetchContacts();

      setShowModal(false);
      resetForm();
      setError("");

      if (!refreshed) {
        toast.warning(
          "Data berhasil disimpan, tetapi daftar emergency gagal diperbarui. Silakan muat ulang halaman."
        );
      } else {
        toast.success(
          isEditing
            ? `Data emergency "${name}" berhasil diperbarui.`
            : `Kontak emergency "${name}" berhasil ditambahkan.`
        );
      }
    } catch (saveError) {
      console.error(
        "Gagal menyimpan emergency:",
        saveError
      );

      const message = `Gagal ${
        isEditing ? "mengubah" : "menambahkan"
      } data emergency. ${getErrorMessage(
        saveError,
        "Periksa koneksi Laravel API dan data yang diisi."
      )}`;

      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // NONAKTIFKAN EMERGENCY
  // ============================================================

  const handleDelete = async (contact) => {
    if (deletingId !== null || saving) return;

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menonaktifkan "${contact.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setDeletingId(contact.id);

    try {
      await apiPut(
        `emergency-contacts/${encodeURIComponent(contact.id)}`,
        {
          is_active: false,
        }
      );

      const refreshed = await fetchContacts();

      if (!refreshed) {
        toast.warning(
          "Kontak berhasil dinonaktifkan, tetapi daftar emergency gagal diperbarui."
        );
      } else {
        toast.success(
          `Kontak emergency "${contact.name}" berhasil dinonaktifkan.`
        );
      }
    } catch (deleteError) {
      console.error(
        "Gagal menonaktifkan emergency:",
        deleteError
      );

      const message = `Gagal menonaktifkan data emergency. ${getErrorMessage(
        deleteError,
        "Periksa koneksi Laravel API."
      )}`;

      setError(message);
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // AKTIFKAN KEMBALI
  // ============================================================

  const handleActivate = async (contact) => {
    if (deletingId !== null || saving) return;

    setError("");
    setDeletingId(contact.id);

    try {
      await apiPut(
        `emergency-contacts/${encodeURIComponent(contact.id)}`,
        {
          is_active: true,
        }
      );

      const refreshed = await fetchContacts();

      if (!refreshed) {
        toast.warning(
          "Kontak berhasil diaktifkan, tetapi daftar emergency gagal diperbarui."
        );
      } else {
        toast.success(
          `Kontak emergency "${contact.name}" berhasil diaktifkan kembali.`
        );
      }
    } catch (activateError) {
      console.error(
        "Gagal mengaktifkan emergency:",
        activateError
      );

      const message = `Gagal mengaktifkan data emergency. ${getErrorMessage(
        activateError,
        "Periksa koneksi Laravel API."
      )}`;

      setError(message);
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    if (filtered.length === 0) {
      toast.warning(
        "Tidak ada data emergency untuk diekspor."
      );
      return;
    }

    try {
      const data = filtered.map((contact, index) => ({
        No: index + 1,
        Nama: contact.name || "",
        Ext: contact.ext || "",
        HP: contact.hp || "",
        Lokasi: contact.lokasi || "",
        Deskripsi: contact.description || "",
        Status: isContactActive(contact)
          ? "Aktif"
          : "Nonaktif",
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);

      worksheet["!cols"] = [
        { wch: 8 },
        { wch: 28 },
        { wch: 12 },
        { wch: 20 },
        { wch: 24 },
        { wch: 40 },
        { wch: 14 },
      ];

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Emergency"
      );

      XLSX.writeFile(
        workbook,
        "Data-Emergency.xlsx"
      );

      toast.success(
        "Data emergency berhasil diekspor ke Excel."
      );
    } catch (exportError) {
      console.error(
        "Gagal export data emergency:",
        exportError
      );

      toast.error(
        "Gagal mengekspor data emergency ke Excel."
      );
    }
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="page">
      {/* HEADER */}
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            PHONEBOOK
          </div>

          <h1>Emergency</h1>

          <p>
            Daftar kontak emergency dan layanan penting.
          </p>
        </div>

        <div className="action-group">
          <button
            type="button"
            className="excel-button"
            onClick={exportExcel}
            disabled={loading || filtered.length === 0}
          >
            📊 Export Excel
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={openAddModal}
            disabled={loading || deletingId !== null}
          >
            + Tambah Emergency
          </button>
        </div>
      </div>

      {/* ERROR */}
      {error && !showModal && (
        <div className="login-error">
          ⚠️ {error}
        </div>
      )}

      {/* CONTENT */}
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

        {/* TABLE */}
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
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    ⏳ Memuat data emergency...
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
                    {search
                      ? "Data emergency tidak ditemukan."
                      : "Belum ada data emergency."}
                  </td>
                </tr>
              ) : (
                filtered.map((contact, index) => {
                  const active = isContactActive(contact);
                  const rowLoading =
                    deletingId === contact.id;

                  return (
                    <tr key={contact.id}>
                      <td>{index + 1}</td>

                      <td>
                        <strong>
                          {contact.name || "-"}
                        </strong>
                      </td>

                      <td>
                        {contact.ext || "-"}
                      </td>

                      <td>
                        {contact.hp || "-"}
                      </td>

                      <td>
                        <span className="area-badge">
                          {contact.lokasi || "-"}
                        </span>
                      </td>

                      <td>
                        {contact.description || "-"}
                      </td>

                      <td>
                        <span
                          className={`status-pill ${
                            active ? "success" : "danger"
                          }`}
                        >
                          {active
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
                              openEditModal(contact)
                            }
                            title="Edit emergency"
                            aria-label={`Edit ${contact.name}`}
                            disabled={
                              rowLoading ||
                              deletingId !== null ||
                              saving
                            }
                          >
                            ✏️
                          </button>

                          {active ? (
                            <button
                              type="button"
                              className="delete-button"
                              onClick={() =>
                                handleDelete(contact)
                              }
                              title="Nonaktifkan emergency"
                              aria-label={`Nonaktifkan ${contact.name}`}
                              disabled={
                                rowLoading ||
                                deletingId !== null ||
                                saving
                              }
                            >
                              {rowLoading ? "⏳" : "🗑️"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() =>
                                handleActivate(contact)
                              }
                              title="Aktifkan kembali"
                              disabled={
                                rowLoading ||
                                deletingId !== null ||
                                saving
                              }
                            >
                              {rowLoading
                                ? "⏳ Memproses..."
                                : "↩️ Aktifkan"}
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

      {/* MODAL TAMBAH / EDIT */}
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
        <form
          onSubmit={(event) => {
            event.preventDefault();
            handleSubmit();
          }}
        >
          <div className="form-grid two-column">
            <div className="form-group">
              <label htmlFor="emergency-name">
                Nama *
              </label>

              <input
                id="emergency-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Nama kontak emergency"
                disabled={saving}
                required
                autoComplete="off"
              />
            </div>

            <div className="form-group">
              <label htmlFor="emergency-ext">
                Ext
              </label>

              <input
                id="emergency-ext"
                name="ext"
                value={form.ext}
                onChange={handleChange}
                placeholder="Extension"
                disabled={saving}
                autoComplete="off"
              />
            </div>

            <div className="form-group">
              <label htmlFor="emergency-hp">
                HP
              </label>

              <input
                id="emergency-hp"
                name="hp"
                value={form.hp}
                onChange={handleChange}
                placeholder="Nomor HP"
                disabled={saving}
                autoComplete="off"
              />
            </div>

            <div className="form-group">
              <label htmlFor="emergency-lokasi">
                Lokasi
              </label>

              <input
                id="emergency-lokasi"
                name="lokasi"
                value={form.lokasi}
                onChange={handleChange}
                placeholder="Lokasi"
                disabled={saving}
                autoComplete="off"
              />
            </div>

            <div
              className="form-group"
              style={{
                gridColumn: "1 / -1",
              }}
            >
              <label htmlFor="emergency-description">
                Deskripsi
              </label>

              <textarea
                id="emergency-description"
                name="description"
                value={form.description}
                onChange={handleChange}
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
              type="submit"
              className="primary-button"
              disabled={saving}
            >
              {saving
                ? "⏳ Menyimpan..."
                : editingContact
                ? "💾 Simpan Perubahan"
                : "💾 Simpan Emergency"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Emergency;
