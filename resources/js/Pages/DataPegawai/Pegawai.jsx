import { useCallback, useEffect, useMemo, useState } from "react";
import { router } from "@inertiajs/react";
import * as XLSX from "xlsx";

import Modal from "@/Components/Modal";
import { useToast } from "@/Components/Toast";
import { apiGet, apiPost, apiPut } from "@/Services/api";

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

const isActive = (value) =>
  value === true || value === 1 || value === "1";

const getResponseData = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

function Pegawai({
  employees: initialEmployees = [],
  technicians: initialTechnicianIds = [],
}) {
  const toast = useToast();

  const [employees, setEmployees] = useState(initialEmployees);
  const [technicianIds, setTechnicianIds] = useState(
    new Set(Array.isArray(initialTechnicianIds) ? initialTechnicianIds.map(String) : [])
  );

  const [search, setSearch] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const [loading, setLoading] = useState(initialEmployees.length === 0);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);

  // ============================================================
  // AMBIL DATA PEGAWAI
  // ============================================================

  const fetchEmployees = useCallback(async () => {
    const response = await apiGet("employees");
    const data = getResponseData(response);

    // Data aktif dan nonaktif ditampilkan agar pegawai yang
    // dinonaktifkan dapat diaktifkan kembali melalui halaman ini.
    setEmployees(data);

    return data;
  }, []);

  // ============================================================
  // AMBIL DATA TEKNISI
  // ============================================================

  const fetchTechnicians = useCallback(async () => {
    const response = await apiGet("technicians");
    const data = getResponseData(response);

    // Samakan tipe ID agar relasi tetap terbaca meskipun
    // backend mengirim ID dalam bentuk angka atau string.
    const ids = new Set(
      data
        .map((item) => item.employee_id)
        .filter((id) => id !== null && id !== undefined)
        .map((id) => String(id))
    );

    setTechnicianIds(ids);

    return ids;
  }, []);

  // ============================================================
  // LOAD SEMUA DATA
  // ============================================================

  const fetchData = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }

    setError("");

    try {
      await Promise.all([fetchEmployees(), fetchTechnicians()]);
      return true;
    } catch (fetchError) {
      console.error("Gagal memuat data Data Pegawai:", fetchError);

      setError(
        "Gagal mengambil data pegawai dari database. Silakan coba lagi."
      );

      return false;
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, [fetchEmployees, fetchTechnicians]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ============================================================
  // HELPER KATEGORI
  // ============================================================

  const isTechnician = useCallback(
    (employee) => technicianIds.has(String(employee.id)),
    [technicianIds]
  );

  // ============================================================
  // STATISTIK PEGAWAI
  // ============================================================

  const employeeStats = useMemo(() => {
    const total = employees.length;

    const active = employees.filter((employee) =>
      isActive(employee.is_active)
    ).length;

    const inactive = total - active;

    const technicians = employees.filter((employee) =>
      technicianIds.has(String(employee.id))
    ).length;

    const nonTechnicians = total - technicians;

    return {
      total,
      active,
      inactive,
      technicians,
      nonTechnicians,
    };
  }, [employees, technicianIds]);

  // ============================================================
  // FILTER DAN PENCARIAN
  // ============================================================

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    let result = [...employees];

    if (employeeFilter === "technician") {
      result = result.filter((employee) =>
        technicianIds.has(String(employee.id))
      );
    }

    if (employeeFilter === "non-technician") {
      result = result.filter(
        (employee) => !technicianIds.has(String(employee.id))
      );
    }

    if (employeeFilter === "active") {
      result = result.filter((employee) =>
        isActive(employee.is_active)
      );
    }

    if (employeeFilter === "inactive") {
      result = result.filter(
        (employee) => !isActive(employee.is_active)
      );
    }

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
  }, [employees, technicianIds, search, employeeFilter]);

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
    if (saving) return;

    setShowModal(false);
    resetForm();
    setError("");
  };

  // ============================================================
  // SIMPAN / UPDATE PEGAWAI
  // ============================================================

  const handleSubmit = async (event) => {
    if (event?.preventDefault) {
      event.preventDefault();
    }

    setError("");

    const name = form.name.trim();
    const badge = form.badge.trim();
    const email = form.email.trim();

    if (!name) {
      setError("Nama pegawai wajib diisi.");
      return;
    }

    if (!badge) {
      setError("Nomor badge wajib diisi.");
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Format email tidak valid.");
      return;
    }

    const payload = {
      name,
      badge,
      ext: form.ext.trim() || null,
      hp: form.hp.trim() || null,
      email: email || null,
      jabatan: form.jabatan.trim() || null,
      department: form.department.trim() || null,
      area: form.area.trim() || null,
    };

    const wasEditing = Boolean(editingEmployee);

    setSaving(true);

    try {
      if (wasEditing) {
        router.put(`/admin/pegawai/${editingEmployee.id}`, payload, {
          preserveScroll: true,
          onSuccess: () => {
            setShowModal(false);
            resetForm();
            setError("");
            setSaving(false);
          },
          onError: (errs) => {
            setSaving(false);
            setError(Object.values(errs)[0] || "Gagal memperbarui pegawai.");
          },
        });
      } else {
        router.post("/admin/pegawai", payload, {
          preserveScroll: true,
          onSuccess: () => {
            setShowModal(false);
            resetForm();
            setError("");
            setSaving(false);
          },
          onError: (errs) => {
            setSaving(false);
            setError(Object.values(errs)[0] || "Gagal menambahkan pegawai.");
          },
        });
      }
    } catch (saveError) {
      console.error("Gagal menyimpan pegawai:", saveError);

      const message = wasEditing
        ? "Gagal mengubah data pegawai. Silakan coba lagi."
        : "Gagal menambahkan data pegawai. Silakan coba lagi.";

      setError(message);

      toast.error({
        title: "Gagal menyimpan pegawai",
        message,
      });
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // NONAKTIFKAN PEGAWAI
  // ============================================================

  const handleDelete = async (employee) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menonaktifkan pegawai "${employee.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setDeletingId(employee.id);

    try {
      await apiPut(
        `employees/${encodeURIComponent(employee.id)}`,
        {
          is_active: false,
        }
      );

      const refreshed = await fetchData(false);

      if (refreshed) {
        toast.success({
          title: "Pegawai dinonaktifkan",
          message: `Pegawai ${employee.name} berhasil dinonaktifkan.`,
        });
      } else {
        toast.warning({
          title: "Pegawai berhasil dinonaktifkan",
          message:
            "Status berhasil diubah, tetapi daftar pegawai gagal diperbarui. Silakan muat ulang halaman.",
        });
      }
    } catch (deleteError) {
      console.error("Gagal menonaktifkan pegawai:", deleteError);

      const message =
        "Gagal menonaktifkan data pegawai. Silakan coba lagi.";

      setError(message);

      toast.error({
        title: "Gagal menonaktifkan pegawai",
        message,
      });
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // AKTIFKAN KEMBALI PEGAWAI
  // ============================================================

  const handleActivate = async (employee) => {
    const confirmed = window.confirm(
      `Aktifkan kembali pegawai "${employee.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setDeletingId(employee.id);

    try {
      await apiPut(
        `employees/${encodeURIComponent(employee.id)}`,
        {
          is_active: true,
        }
      );

      const refreshed = await fetchData(false);

      if (refreshed) {
        toast.success({
          title: "Pegawai diaktifkan",
          message: `Pegawai ${employee.name} berhasil diaktifkan kembali.`,
        });
      } else {
        toast.warning({
          title: "Pegawai berhasil diaktifkan",
          message:
            "Status berhasil diubah, tetapi daftar pegawai gagal diperbarui. Silakan muat ulang halaman.",
        });
      }
    } catch (activateError) {
      console.error("Gagal mengaktifkan pegawai:", activateError);

      const message =
        "Gagal mengaktifkan data pegawai. Silakan coba lagi.";

      setError(message);

      toast.error({
        title: "Gagal mengaktifkan pegawai",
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
        message: "Tidak ada data pegawai untuk diekspor.",
      });
      return;
    }

    try {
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
        Kategori: isTechnician(employee)
          ? "Teknisi"
          : "Non-Teknisi",
        Status: isActive(employee.is_active)
          ? "Aktif"
          : "Nonaktif",
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();

      worksheet["!cols"] = [
        { wch: 6 },
        { wch: 28 },
        { wch: 14 },
        { wch: 12 },
        { wch: 18 },
        { wch: 30 },
        { wch: 22 },
        { wch: 22 },
        { wch: 18 },
        { wch: 16 },
        { wch: 14 },
      ];

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Data Pegawai"
      );

      XLSX.writeFile(workbook, "Data-Pegawai.xlsx");

      toast.success({
        title: "Export berhasil",
        message: `${filtered.length} data pegawai berhasil diekspor ke Excel.`,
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
  // LABEL FILTER AKTIF
  // ============================================================

  const filterLabel = {
    all: "Semua Pegawai",
    technician: "Teknisi",
    "non-technician": "Non-Teknisi",
    active: "Pegawai Aktif",
    inactive: "Pegawai Nonaktif",
  }[employeeFilter];

  // ============================================================
  // KOMPONEN KARTU STATISTIK
  // ============================================================

  const statCardStyle = (active) => ({
    border: active ? "2px solid #0b5cab" : "1px solid #e2e8f0",
    background: active ? "#f0f7ff" : "#ffffff",
    borderRadius: "14px",
    padding: "18px 20px",
    textAlign: "left",
    cursor: "pointer",
    transition: "all 0.2s ease",
    boxShadow: active
      ? "0 8px 24px rgba(11, 92, 171, 0.10)"
      : "0 2px 8px rgba(15, 23, 42, 0.04)",
    minWidth: 0,
  });

  const statLabelStyle = {
    fontSize: "13px",
    color: "#64748b",
    marginBottom: "6px",
    fontWeight: 600,
  };

  const statNumberStyle = {
    fontSize: "28px",
    fontWeight: 800,
    color: "#0f172a",
    lineHeight: 1.1,
  };

  const statDescriptionStyle = {
    fontSize: "12px",
    color: "#64748b",
    marginTop: "5px",
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="page">
      <style>{`
        .pegawai-stats-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 20px;
        }

        .pegawai-stat-button {
          width: 100%;
          font: inherit;
        }

        .pegawai-stat-button:focus-visible {
          outline: 3px solid rgba(11, 92, 171, 0.3);
          outline-offset: 3px;
        }

        .pegawai-table-scroll {
          width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }

        .pegawai-table-scroll table {
          min-width: 1100px;
        }

        .pegawai-form-note {
          margin-top: 14px;
          padding: 12px 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          font-size: 12px;
          color: #64748b;
          line-height: 1.5;
        }

        @media (max-width: 760px) {
          .pegawai-stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .pegawai-stats-grid button {
            padding: 14px;
          }

          .pegawai-stats-grid button div:nth-child(2) {
            font-size: 24px !important;
          }
        }

        @media (max-width: 420px) {
          .pegawai-stats-grid {
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>

      {/* HEADER */}
      <div className="page-heading">
        <div>
          <div className="eyebrow">DATA PEGAWAI</div>
          <h1>Pegawai</h1>
          <p>Data direktori pegawai PT Bumi Siak Pusako.</p>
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
            + Tambah Pegawai
          </button>
        </div>
      </div>

      {/* ERROR DATABASE */}
      {error && !showModal && (
        <div className="login-error" role="alert">
          ⚠️ {error}
          <button
            type="button"
            onClick={() => fetchData()}
            style={{
              marginLeft: "12px",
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

      {/* KARTU STATISTIK */}
      <section className="pegawai-stats-grid">
        <button
          type="button"
          className="pegawai-stat-button"
          onClick={() => setEmployeeFilter("all")}
          aria-pressed={employeeFilter === "all"}
          style={statCardStyle(employeeFilter === "all")}
        >
          <div style={statLabelStyle}>SEMUA PEGAWAI</div>
          <div style={statNumberStyle}>{employeeStats.total}</div>
          <div style={statDescriptionStyle}>
            Seluruh data pegawai
          </div>
        </button>

        <button
          type="button"
          className="pegawai-stat-button"
          onClick={() => setEmployeeFilter("technician")}
          aria-pressed={employeeFilter === "technician"}
          style={statCardStyle(employeeFilter === "technician")}
        >
          <div style={statLabelStyle}>TEKNISI</div>
          <div style={statNumberStyle}>
            {employeeStats.technicians}
          </div>
          <div style={statDescriptionStyle}>
            Pegawai terdaftar sebagai teknisi
          </div>
        </button>

        <button
          type="button"
          className="pegawai-stat-button"
          onClick={() => setEmployeeFilter("non-technician")}
          aria-pressed={employeeFilter === "non-technician"}
          style={statCardStyle(employeeFilter === "non-technician")}
        >
          <div style={statLabelStyle}>NON-TEKNISI</div>
          <div style={statNumberStyle}>
            {employeeStats.nonTechnicians}
          </div>
          <div style={statDescriptionStyle}>
            Pegawai bukan teknisi
          </div>
        </button>

        <button
          type="button"
          className="pegawai-stat-button"
          onClick={() => setEmployeeFilter("active")}
          aria-pressed={employeeFilter === "active"}
          style={statCardStyle(employeeFilter === "active")}
        >
          <div style={statLabelStyle}>PEGAWAI AKTIF</div>
          <div style={statNumberStyle}>
            {employeeStats.active}
          </div>
          <div style={statDescriptionStyle}>
            Pegawai yang masih aktif
          </div>
        </button>

        <button
          type="button"
          className="pegawai-stat-button"
          onClick={() => setEmployeeFilter("inactive")}
          aria-pressed={employeeFilter === "inactive"}
          style={statCardStyle(employeeFilter === "inactive")}
        >
          <div style={statLabelStyle}>PEGAWAI NONAKTIF</div>
          <div style={statNumberStyle}>
            {employeeStats.inactive}
          </div>
          <div style={statDescriptionStyle}>
            Pegawai yang dinonaktifkan
          </div>
        </button>
      </section>

      {/* TABEL DATA */}
      <section className="content-card">
        {/* FILTER INFO */}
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
              {search ? ` untuk pencarian "${search}"` : ""}
            </div>
          </div>

          {employeeFilter !== "all" && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => setEmployeeFilter("all")}
            >
              Tampilkan Semua
            </button>
          )}
        </div>

        {/* PENCARIAN */}
        <div className="search-row">
          <div className="search-box">
            🔎
            <input
              type="search"
              placeholder="Cari nama, badge, jabatan, department, ext atau HP..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Cari data pegawai"
            />
          </div>
        </div>

        {/* TABEL */}
        <div className="table-wrapper pegawai-table-scroll">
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
                        : employeeFilter === "technician"
                        ? "Belum ada pegawai yang terdaftar sebagai teknisi."
                        : employeeFilter === "non-technician"
                        ? "Tidak ada pegawai non-teknisi."
                        : employeeFilter === "active"
                        ? "Belum ada pegawai aktif."
                        : employeeFilter === "inactive"
                        ? "Belum ada pegawai nonaktif."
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
                        Coba gunakan kata kunci pencarian yang berbeda.
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((employee, index) => {
                  const technician = isTechnician(employee);
                  const active = isActive(employee.is_active);
                  const busy = deletingId === employee.id;

                  return (
                    <tr key={employee.id}>
                      <td>{index + 1}</td>

                      <td>
                        <strong>{employee.name || "-"}</strong>
                      </td>

                      <td>
                        <span className="code-badge">
                          {employee.badge || "-"}
                        </span>
                      </td>

                      <td>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            padding: "5px 9px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: 700,
                            background: technician
                              ? "#eef6ff"
                              : "#f1f5f9",
                            color: technician
                              ? "#0b5cab"
                              : "#475569",
                            border: technician
                              ? "1px solid #cfe4ff"
                              : "1px solid #e2e8f0",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {technician ? "Teknisi" : "Non-Teknisi"}
                        </span>
                      </td>

                      <td>{employee.ext || "-"}</td>
                      <td>{employee.hp || "-"}</td>
                      <td>{employee.email || "-"}</td>
                      <td>{employee.jabatan || "-"}</td>
                      <td>{employee.department || "-"}</td>

                      <td>
                        <span className="area-badge">
                          {employee.area || "-"}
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
                            onClick={() => openEditModal(employee)}
                            title="Edit pegawai"
                            aria-label={`Edit ${employee.name || "pegawai"}`}
                            disabled={busy}
                          >
                            ✏️
                          </button>

                          {active ? (
                            <button
                              type="button"
                              className="delete-button"
                              onClick={() => handleDelete(employee)}
                              title="Nonaktifkan pegawai"
                              aria-label={`Nonaktifkan ${employee.name || "pegawai"}`}
                              disabled={busy}
                            >
                              {busy ? "⏳" : "🗑️"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() => handleActivate(employee)}
                              title="Aktifkan kembali"
                              disabled={busy}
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

      {/* MODAL TAMBAH / EDIT */}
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
        <form onSubmit={handleSubmit}>
          <div className="form-grid two-column">
            <div className="form-group">
              <label htmlFor="pegawai-name">Nama *</label>
              <input
                id="pegawai-name"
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
              <label htmlFor="pegawai-badge">Badge *</label>
              <input
                id="pegawai-badge"
                name="badge"
                value={form.badge}
                onChange={handleChange}
                placeholder="Nomor badge"
                disabled={saving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="pegawai-ext">Ext</label>
              <input
                id="pegawai-ext"
                name="ext"
                value={form.ext}
                onChange={handleChange}
                placeholder="Extension"
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="pegawai-hp">HP</label>
              <input
                id="pegawai-hp"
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
              <label htmlFor="pegawai-email">Email</label>
              <input
                id="pegawai-email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Email"
                disabled={saving}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="pegawai-jabatan">Jabatan</label>
              <input
                id="pegawai-jabatan"
                name="jabatan"
                value={form.jabatan}
                onChange={handleChange}
                placeholder="Jabatan"
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="pegawai-department">Department</label>
              <input
                id="pegawai-department"
                name="department"
                value={form.department}
                onChange={handleChange}
                placeholder="Department"
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="pegawai-area">Area</label>
              <input
                id="pegawai-area"
                name="area"
                value={form.area}
                onChange={handleChange}
                placeholder="Contoh: Pekanbaru"
                disabled={saving}
              />
            </div>
          </div>

          <div className="pegawai-form-note">
            <strong style={{ color: "#334155" }}>
              Kategori Teknisi:
            </strong>{" "}
            status Teknisi / Non-Teknisi ditentukan otomatis berdasarkan
            data petugas teknisi. Pengaturan teknisi dilakukan melalui
            menu <strong style={{ color: "#334155" }}>Kelola Teknisi</strong>.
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
                : editingEmployee
                ? "💾 Simpan Perubahan"
                : "💾 Simpan Pegawai"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Pegawai;