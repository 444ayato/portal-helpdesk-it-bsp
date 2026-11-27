import { useCallback, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";

import Modal from "@/Components/Modal";
import { useToast } from "@/Components/Toast";
import { apiGet, apiPost, apiPut } from "@/Services/api";

// ============================================================
// HELPER
// ============================================================

function unwrapRows(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.secretaries)) return response.secretaries;
  return [];
}

function getErrorMessage(error, fallback) {
  return error instanceof Error && error.message
    ? error.message
    : fallback;
}

function isActive(value) {
  return value === true || value === 1 || value === "1";
}

const EMPTY_FORM = {
  name: "",
  badge: "",
  ext: "",
  hp: "",
  jabatan: "",
  department: "",
  area: "",
};

// ============================================================
// COMPONENT SEKRETARIS
// ============================================================

function Sekretaris({
  secretaries: initialSecretaries = [],
  employees: initialEmployees = [],
}) {
  const toast = useToast();

  const [secretaries, setSecretaries] = useState(initialSecretaries);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingSecretary, setEditingSecretary] = useState(null);

  const [loading, setLoading] = useState(initialSecretaries.length === 0);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [form, setForm] = useState({ ...EMPTY_FORM });

  // ============================================================
  // AMBIL DATA SEKRETARIS
  // ============================================================

  const fetchSecretaries = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }

    setError("");

    try {
      const response = await apiGet("secretaries");

      if (response?.success === false) {
        throw new Error(
          response?.message || "Gagal mengambil data sekretaris."
        );
      }

      const rows = unwrapRows(response);

      const sortedRows = [...rows].sort((a, b) =>
        String(a.name || "").localeCompare(
          String(b.name || ""),
          "id"
        )
      );

      setSecretaries(sortedRows);

      return true;
    } catch (fetchError) {
      console.error("Gagal mengambil data sekretaris:", fetchError);

      setError(
        `Gagal mengambil data sekretaris dari Laravel API. ${getErrorMessage(
          fetchError,
          "Periksa koneksi backend, route secretaries, dan tabel MySQL."
        )}`
      );

      return false;
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, []);

  // ============================================================
  // LOAD DATA SAAT HALAMAN DIBUKA
  // ============================================================

  useEffect(() => {
    fetchSecretaries();
  }, [fetchSecretaries]);

  // ============================================================
  // STATISTIK
  // ============================================================

  const statistics = useMemo(() => {
    const total = secretaries.length;

    const active = secretaries.filter((secretary) =>
      isActive(secretary.is_active)
    ).length;

    return {
      total,
      active,
      inactive: total - active,
    };
  }, [secretaries]);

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
    if (saving) return;

    setShowModal(false);
    resetForm();
    setError("");
  };

  // ============================================================
  // SIMPAN / UPDATE SEKRETARIS
  // ============================================================

  const handleSubmit = async (event) => {
    event?.preventDefault?.();

    if (saving) return;

    setError("");

    const name = form.name.trim();

    if (!name) {
      setError("Nama sekretaris wajib diisi.");
      return;
    }

    const wasEditing = Boolean(editingSecretary);

    const payload = {
      name,
      badge: form.badge.trim() || null,
      ext: form.ext.trim() || null,
      hp: form.hp.trim() || null,
      jabatan: form.jabatan.trim() || null,
      department: form.department.trim() || null,
      area: form.area.trim() || null,
    };

    setSaving(true);

    try {
      if (wasEditing) {
        await apiPut(
          `secretaries/${encodeURIComponent(editingSecretary.id)}`,
          payload
        );
      } else {
        await apiPost("secretaries", payload);
      }

      setShowModal(false);
      resetForm();
      setError("");

      const refreshed = await fetchSecretaries(false);

      if (refreshed) {
        toast.success({
          title: wasEditing
            ? "Sekretaris berhasil diperbarui"
            : "Sekretaris berhasil ditambahkan",
          message: wasEditing
            ? `Data sekretaris ${name} berhasil diperbarui.`
            : `Data sekretaris ${name} berhasil ditambahkan.`,
        });
      } else {
        toast.warning({
          title: "Data berhasil disimpan",
          message:
            "Perubahan berhasil disimpan, tetapi daftar sekretaris gagal diperbarui. Silakan muat ulang halaman.",
        });
      }
    } catch (saveError) {
      console.error("Gagal menyimpan sekretaris:", saveError);

      const message = `Gagal ${
        wasEditing ? "mengubah" : "menambahkan"
      } data sekretaris. ${getErrorMessage(
        saveError,
        "Periksa koneksi Laravel API dan data yang diisi."
      )}`;

      setError(message);

      toast.error({
        title: "Gagal menyimpan data",
        message,
      });
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // NONAKTIFKAN SEKRETARIS
  // ============================================================

  const handleDelete = async (secretary) => {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menonaktifkan sekretaris "${secretary.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setDeletingId(secretary.id);

    try {
      await apiPut(
        `secretaries/${encodeURIComponent(secretary.id)}`,
        {
          is_active: false,
        }
      );

      const refreshed = await fetchSecretaries(false);

      if (refreshed) {
        toast.success({
          title: "Sekretaris dinonaktifkan",
          message: `Sekretaris "${secretary.name}" berhasil dinonaktifkan.`,
        });
      } else {
        toast.warning({
          title: "Status berhasil diubah",
          message:
            "Sekretaris berhasil dinonaktifkan, tetapi daftar gagal diperbarui.",
        });
      }
    } catch (deleteError) {
      console.error(
        "Gagal menonaktifkan sekretaris:",
        deleteError
      );

      const message = `Gagal menonaktifkan data sekretaris. ${getErrorMessage(
        deleteError,
        "Periksa koneksi Laravel API."
      )}`;

      setError(message);

      toast.error({
        title: "Gagal menonaktifkan sekretaris",
        message,
      });
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // AKTIFKAN KEMBALI SEKRETARIS
  // ============================================================

  const handleActivate = async (secretary) => {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Aktifkan kembali sekretaris "${secretary.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setDeletingId(secretary.id);

    try {
      await apiPut(
        `secretaries/${encodeURIComponent(secretary.id)}`,
        {
          is_active: true,
        }
      );

      const refreshed = await fetchSecretaries(false);

      if (refreshed) {
        toast.success({
          title: "Sekretaris berhasil diaktifkan",
          message: `Sekretaris "${secretary.name}" berhasil diaktifkan kembali.`,
        });
      } else {
        toast.warning({
          title: "Status berhasil diubah",
          message:
            "Sekretaris berhasil diaktifkan, tetapi daftar gagal diperbarui.",
        });
      }
    } catch (activateError) {
      console.error(
        "Gagal mengaktifkan sekretaris:",
        activateError
      );

      const message = `Gagal mengaktifkan data sekretaris. ${getErrorMessage(
        activateError,
        "Periksa koneksi Laravel API."
      )}`;

      setError(message);

      toast.error({
        title: "Gagal mengaktifkan sekretaris",
        message,
      });
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    if (filtered.length === 0) {
      toast.warning({
        title: "Tidak ada data",
        message: "Tidak ada data sekretaris untuk diekspor.",
      });

      return;
    }

    try {
      const data = filtered.map((secretary, index) => ({
        No: index + 1,
        Nama: secretary.name || "",
        Badge: secretary.badge || "",
        Ext: secretary.ext || "",
        HP: secretary.hp || "",
        Jabatan: secretary.jabatan || "",
        Department: secretary.department || "",
        Area: secretary.area || "",
        Status: isActive(secretary.is_active)
          ? "Aktif"
          : "Nonaktif",
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);

      worksheet["!cols"] = [
        { wch: 6 },
        { wch: 28 },
        { wch: 14 },
        { wch: 12 },
        { wch: 18 },
        { wch: 22 },
        { wch: 22 },
        { wch: 18 },
        { wch: 14 },
      ];

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Sekretaris"
      );

      XLSX.writeFile(
        workbook,
        "Data-Sekretaris.xlsx"
      );

      toast.success({
        title: "Export berhasil",
        message: `${filtered.length} data sekretaris berhasil diekspor ke Excel.`,
      });
    } catch (exportError) {
      console.error("Gagal export Excel:", exportError);

      toast.error({
        title: "Export gagal",
        message: "Gagal membuat file Excel. Silakan coba lagi.",
      });
    }
  };

  // ============================================================
  // STYLE KARTU STATISTIK
  // ============================================================

  const statCardStyle = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "14px",
    padding: "18px 20px",
    boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="page">
      <style>{`
        .sekretaris-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 20px;
        }

        .sekretaris-stat-number {
          font-size: 28px;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.2;
        }

        .sekretaris-stat-label {
          font-size: 12px;
          font-weight: 700;
          color: #64748b;
          margin-bottom: 8px;
          letter-spacing: .3px;
        }

        .sekretaris-table-scroll {
          width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }

        .sekretaris-table-scroll table {
          min-width: 950px;
        }

        .sekretaris-search {
          width: 100%;
        }

        .sekretaris-error {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          padding: 12px 15px;
          margin-bottom: 16px;
          border-radius: 10px;
          border: 1px solid #fecaca;
          background: #fef2f2;
          color: #b91c1c;
          font-size: 13px;
        }

        .sekretaris-form-note {
          margin-top: 14px;
          padding: 12px 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          color: #64748b;
          font-size: 12px;
          line-height: 1.5;
        }

        @media (max-width: 760px) {
          .sekretaris-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .sekretaris-stat-card {
            padding: 14px !important;
          }

          .sekretaris-stat-number {
            font-size: 24px;
          }
        }

        @media (max-width: 420px) {
          .sekretaris-stats {
            gap: 8px;
          }

          .sekretaris-stat-card {
            padding: 12px !important;
          }
        }
      `}</style>

      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className="page-heading">
        <div>
          <div className="eyebrow">
            PHONEBOOK
          </div>

          <h1>Sekretaris</h1>

          <p>
            Data sekretaris dan kontak internal.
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
          >
            + Tambah Sekretaris
          </button>
        </div>
      </div>

      {/* ======================================================
          ERROR DATABASE
      ====================================================== */}

      {error && !showModal && (
        <div className="sekretaris-error" role="alert">
          <span>⚠️ {error}</span>

          <button
            type="button"
            onClick={() => fetchSecretaries()}
            style={{
              border: 0,
              background: "transparent",
              color: "inherit",
              fontWeight: 700,
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* ======================================================
          STATISTIK
      ====================================================== */}

      <section className="sekretaris-stats">
        <div
          className="sekretaris-stat-card"
          style={statCardStyle}
        >
          <div className="sekretaris-stat-label">
            TOTAL SEKRETARIS
          </div>

          <div className="sekretaris-stat-number">
            {statistics.total}
          </div>

          <div style={{ fontSize: 12, color: "#64748b", marginTop: 5 }}>
            Seluruh data sekretaris
          </div>
        </div>

        <div
          className="sekretaris-stat-card"
          style={statCardStyle}
        >
          <div className="sekretaris-stat-label">
            SEKRETARIS AKTIF
          </div>

          <div
            className="sekretaris-stat-number"
            style={{ color: "#15803d" }}
          >
            {statistics.active}
          </div>

          <div style={{ fontSize: 12, color: "#64748b", marginTop: 5 }}>
            Sekretaris yang masih aktif
          </div>
        </div>

        <div
          className="sekretaris-stat-card"
          style={statCardStyle}
        >
          <div className="sekretaris-stat-label">
            SEKRETARIS NONAKTIF
          </div>

          <div
            className="sekretaris-stat-number"
            style={{ color: "#dc2626" }}
          >
            {statistics.inactive}
          </div>

          <div style={{ fontSize: 12, color: "#64748b", marginTop: 5 }}>
            Sekretaris yang dinonaktifkan
          </div>
        </div>
      </section>

      {/* ======================================================
          CONTENT
      ====================================================== */}

      <section className="content-card">
        <div className="search-row">
          <div className="search-box sekretaris-search">
            🔎

            <input
              type="search"
              placeholder="Cari nama, badge, jabatan, department, ext atau HP..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Cari sekretaris"
            />
          </div>
        </div>

        {/* ====================================================
            INFO JUMLAH DATA
        ==================================================== */}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            marginBottom: 14,
          }}
        >
          <span
            style={{
              color: "#64748b",
              fontSize: 13,
            }}
          >
            Menampilkan <strong>{filtered.length}</strong> dari{" "}
            <strong>{secretaries.length}</strong> sekretaris
          </span>

          {search && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => setSearch("")}
            >
              Hapus Pencarian
            </button>
          )}
        </div>

        {/* ====================================================
            TABLE
        ==================================================== */}

        <div className="table-wrapper sekretaris-table-scroll">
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
                    colSpan="10"
                    style={{
                      textAlign: "center",
                      padding: "40px 20px",
                    }}
                  >
                    <div style={{ fontSize: 28, marginBottom: 8 }}>
                      👩‍💼
                    </div>

                    <strong>
                      {search
                        ? "Data sekretaris tidak ditemukan."
                        : "Belum ada data sekretaris."}
                    </strong>

                    {search && (
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: 12,
                          color: "#64748b",
                        }}
                      >
                        Coba gunakan kata kunci pencarian yang berbeda.
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((secretary, index) => {
                  const active = isActive(secretary.is_active);
                  const busy = deletingId === secretary.id;

                  return (
                    <tr key={secretary.id}>
                      <td>{index + 1}</td>

                      <td>
                        <strong>
                          {secretary.name || "-"}
                        </strong>
                      </td>

                      <td>
                        <span className="code-badge">
                          {secretary.badge || "-"}
                        </span>
                      </td>

                      <td>{secretary.ext || "-"}</td>

                      <td>{secretary.hp || "-"}</td>

                      <td>{secretary.jabatan || "-"}</td>

                      <td>{secretary.department || "-"}</td>

                      <td>
                        <span className="area-badge">
                          {secretary.area || "-"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`status-pill ${
                            active ? "success" : "danger"
                          }`}
                        >
                          {active ? "● Aktif" : "● Nonaktif"}
                        </span>
                      </td>

                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="edit-button"
                            onClick={() => openEditModal(secretary)}
                            title="Edit sekretaris"
                            aria-label={`Edit ${secretary.name || "sekretaris"}`}
                            disabled={busy || deletingId !== null}
                          >
                            ✏️
                          </button>

                          {active ? (
                            <button
                              type="button"
                              className="delete-button"
                              onClick={() => handleDelete(secretary)}
                              title="Nonaktifkan sekretaris"
                              aria-label={`Nonaktifkan ${secretary.name || "sekretaris"}`}
                              disabled={busy || deletingId !== null}
                            >
                              {busy ? "⏳" : "🗑️"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() => handleActivate(secretary)}
                              title="Aktifkan kembali"
                              disabled={busy || deletingId !== null}
                            >
                              {busy ? "⏳" : "↩️ Aktifkan"}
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
          MODAL TAMBAH / EDIT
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
        <form onSubmit={handleSubmit}>
          <div className="form-grid two-column">
            <div className="form-group">
              <label htmlFor="secretary-name">
                Nama *
              </label>

              <input
                id="secretary-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Nama lengkap"
                disabled={saving}
                required
                autoComplete="name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="secretary-badge">
                Badge
              </label>

              <input
                id="secretary-badge"
                name="badge"
                value={form.badge}
                onChange={handleChange}
                placeholder="Nomor badge"
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="secretary-ext">
                Ext
              </label>

              <input
                id="secretary-ext"
                name="ext"
                value={form.ext}
                onChange={handleChange}
                placeholder="Extension"
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="secretary-hp">
                HP
              </label>

              <input
                id="secretary-hp"
                name="hp"
                type="tel"
                value={form.hp}
                onChange={handleChange}
                placeholder="Nomor HP"
                disabled={saving}
                autoComplete="tel"
              />
            </div>

            <div className="form-group">
              <label htmlFor="secretary-jabatan">
                Jabatan
              </label>

              <input
                id="secretary-jabatan"
                name="jabatan"
                value={form.jabatan}
                onChange={handleChange}
                placeholder="Jabatan"
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="secretary-department">
                Department
              </label>

              <input
                id="secretary-department"
                name="department"
                value={form.department}
                onChange={handleChange}
                placeholder="Department"
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="secretary-area">
                Area
              </label>

              <input
                id="secretary-area"
                name="area"
                value={form.area}
                onChange={handleChange}
                placeholder="Contoh: Pekanbaru"
                disabled={saving}
              />
            </div>
          </div>

          <div className="sekretaris-form-note">
            <strong style={{ color: "#334155" }}>
              Informasi:
            </strong>{" "}
            Pastikan nama sekretaris sudah benar sebelum menyimpan data.
            Data yang dinonaktifkan masih dapat diaktifkan kembali melalui
            tombol pada tabel.
          </div>

          {error && (
            <div className="login-error" role="alert">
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
                : editingSecretary
                ? "💾 Simpan Perubahan"
                : "💾 Simpan Sekretaris"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Sekretaris;