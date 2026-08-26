import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import Modal from "../../components/Modal";
import { supabase } from "../../lib/supabaseClient";

function Emergency() {
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    ext: "",
    hp: "",
    lokasi: "",
    description: "",
  });

  // ============================================================
  // AMBIL DATA EMERGENCY DARI SUPABASE
  // ============================================================

  const fetchContacts = async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("emergency_contacts")
      .select(
        "id, name, ext, hp, lokasi, description, is_active, created_at, updated_at"
      )
      .order("name", { ascending: true });

    if (error) {
      console.error(
        "Gagal mengambil data emergency:",
        error
      );

      setError(
        "Gagal mengambil data emergency dari database. " +
          error.message
      );

      setContacts([]);
      setLoading(false);
      return;
    }

    setContacts(data || []);
    setLoading(false);
  };

  // ============================================================
  // LOAD DATA SAAT HALAMAN DIBUKA
  // ============================================================

  useEffect(() => {
    fetchContacts();
  }, []);

  // ============================================================
  // SEARCH
  // ============================================================

  const filtered = contacts.filter((contact) =>
    Object.values(contact)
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
    setEditingContact(null);

    setForm({
      name: "",
      ext: "",
      hp: "",
      lokasi: "",
      description: "",
    });

    setError("");
    setShowModal(true);
  };

  // ============================================================
  // BUKA MODAL EDIT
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
  // TUTUP MODAL
  // ============================================================

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingContact(null);

    setForm({
      name: "",
      ext: "",
      hp: "",
      lokasi: "",
      description: "",
    });

    setError("");
  };

  // ============================================================
  // SIMPAN / UPDATE
  // ============================================================

  const handleSubmit = async () => {
    setError("");

    if (!form.name.trim()) {
      setError("Nama emergency wajib diisi.");
      return;
    }

    setSaving(true);

    const payload = {
      name: form.name.trim(),
      ext: form.ext.trim() || null,
      hp: form.hp.trim() || null,
      lokasi: form.lokasi.trim() || null,
      description: form.description.trim() || null,
    };

    // ==========================================================
    // EDIT
    // ==========================================================

    if (editingContact) {
      const { error } = await supabase
        .from("emergency_contacts")
        .update(payload)
        .eq("id", editingContact.id);

      if (error) {
        console.error(
          "Gagal update emergency:",
          error
        );

        setError(
          "Gagal mengubah data emergency. " +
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
        .from("emergency_contacts")
        .insert([payload]);

      if (error) {
        console.error(
          "Gagal menambah emergency:",
          error
        );

        setError(
          "Gagal menambah data emergency. " +
            error.message
        );

        setSaving(false);
        return;
      }
    }

    await fetchContacts();

    setSaving(false);
    closeModal();
  };

  // ============================================================
  // DELETE
  // ============================================================

  const handleDelete = async (contact) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus "${contact.name}"?`
    );

    if (!confirmed) {
      return;
    }

    setError("");

    const { error } = await supabase
      .from("emergency_contacts")
      .delete()
      .eq("id", contact.id);

    if (error) {
      console.error(
        "Gagal menghapus emergency:",
        error
      );

      setError(
        "Gagal menghapus data emergency. " +
          error.message
      );

      return;
    }

    await fetchContacts();
  };

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    const data = filtered.map(
      (contact, index) => ({
        No: index + 1,
        Nama: contact.name,
        Ext: contact.ext || "",
        HP: contact.hp || "",
        Lokasi: contact.lokasi || "",
        Deskripsi: contact.description || "",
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
            Daftar kontak emergency dan layanan penting.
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
            + Tambah Emergency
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
              placeholder="Cari nama, ext, HP, lokasi atau deskripsi..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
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
                    Memuat data emergency...
                  </td>
                </tr>

              ) : filtered.length === 0 ? (

                <tr>
                  <td
                    colSpan="7"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada data emergency.
                  </td>
                </tr>

              ) : (

                filtered.map(
                  (contact, index) => (

                    <tr key={contact.id}>

                      <td>
                        {index + 1}
                      </td>

                      <td>
                        <strong>
                          {contact.name}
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
                              openEditModal(contact)
                            }
                          >
                            ✏️ Edit
                          </button>

                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() =>
                              handleDelete(contact)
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
          editingContact
            ? "✏️ Edit Emergency"
            : "🚨 Tambah Emergency"
        }
        onClose={closeModal}
        width="750px"
      >

        <div className="form-grid two-column">

          <div className="form-group">

            <label>
              Nama
            </label>

            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Nama kontak emergency"
            />

          </div>

          <div className="form-group">

            <label>
              Ext
            </label>

            <input
              name="ext"
              value={form.ext}
              onChange={handleChange}
              placeholder="Extension"
            />

          </div>

          <div className="form-group">

            <label>
              HP
            </label>

            <input
              name="hp"
              value={form.hp}
              onChange={handleChange}
              placeholder="Nomor HP"
            />

          </div>

          <div className="form-group">

            <label>
              Lokasi
            </label>

            <input
              name="lokasi"
              value={form.lokasi}
              onChange={handleChange}
              placeholder="Lokasi"
            />

          </div>

          <div
            className="form-group"
            style={{
              gridColumn: "1 / -1",
            }}
          >

            <label>
              Deskripsi
            </label>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Keterangan emergency"
              rows="4"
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