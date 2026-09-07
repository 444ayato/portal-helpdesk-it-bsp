import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import "./Technicians.css";

function Technicians() {
  // ==========================================
  // STATE DATA
  // ==========================================

  const [technicians, setTechnicians] =
    useState([]);

  const [employees, setEmployees] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  // ==========================================
  // MODAL
  // ==========================================

  const [showModal, setShowModal] =
    useState(false);

  const [editingTechnician, setEditingTechnician] =
    useState(null);

  // ==========================================
  // FORM
  // ==========================================

  const [employeeId, setEmployeeId] =
    useState("");

  const [maxActiveTickets, setMaxActiveTickets] =
    useState(5);

  const [isActive, setIsActive] =
    useState(true);

  // ==========================================
  // SEARCH
  // ==========================================

  const [search, setSearch] =
    useState("");

  // ==========================================
  // LOAD DATA
  // ==========================================

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      // --------------------------------------
      // AMBIL EMPLOYEES
      // --------------------------------------

      const {
        data: employeeData,
        error: employeeError,
      } = await supabase
        .from("employees")
        .select(
          "id, name, badge, jabatan, department"
        )
        .order("name", {
          ascending: true,
        });

      if (employeeError) {
        throw employeeError;
      }

      // --------------------------------------
      // AMBIL TECHNICIANS
      // --------------------------------------

      const {
        data: technicianData,
        error: technicianError,
      } = await supabase
        .from("technicians")
        .select(
          "id, employee_id, max_active_tickets, is_active, created_at, updated_at"
        )
        .order("created_at", {
          ascending: true,
        });

      if (technicianError) {
        throw technicianError;
      }

      setEmployees(employeeData || []);
      setTechnicians(technicianData || []);
    } catch (err) {
      console.error(
        "Gagal mengambil data teknisi:",
        err
      );

      setError(
        err?.message ||
          "Gagal mengambil data teknisi."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    loadData();
  }, []);

  // ==========================================
  // GABUNG EMPLOYEE + TECHNICIAN
  // ==========================================

  const technicianRows = useMemo(() => {
    return technicians.map((technician) => {
      const employee =
        employees.find(
          (item) =>
            item.id ===
            technician.employee_id
        );

      return {
        ...technician,
        employee,
      };
    });
  }, [technicians, employees]);

  // ==========================================
  // FILTER SEARCH
  // ==========================================

  const filteredTechnicians =
    useMemo(() => {
      const keyword =
        search
          .trim()
          .toLowerCase();

      if (!keyword) {
        return technicianRows;
      }

      return technicianRows.filter(
        (item) => {
          const name =
            item.employee?.name ||
            "";

          const badge =
            item.employee?.badge ||
            "";

          const jabatan =
            item.employee?.jabatan ||
            "";

          const department =
            item.employee?.department ||
            "";

          return (
            name
              .toLowerCase()
              .includes(keyword) ||
            badge
              .toLowerCase()
              .includes(keyword) ||
            jabatan
              .toLowerCase()
              .includes(keyword) ||
            department
              .toLowerCase()
              .includes(keyword)
          );
        }
      );
    }, [technicianRows, search]);

  // ==========================================
  // STATISTIK
  // ==========================================

  const totalTechnicians =
    technicians.length;

  const activeTechnicians =
    technicians.filter(
      (item) => item.is_active
    ).length;

  const inactiveTechnicians =
    technicians.filter(
      (item) => !item.is_active
    ).length;

  // ==========================================
  // EMPLOYEE YANG BELUM JADI TEKNISI
  // ==========================================

  const availableEmployees =
    useMemo(() => {
      const technicianEmployeeIds =
        new Set(
          technicians.map(
            (item) =>
              item.employee_id
          )
        );

      return employees.filter(
        (employee) =>
          !technicianEmployeeIds.has(
            employee.id
          )
      );
    }, [employees, technicians]);

  // ==========================================
  // RESET FORM
  // ==========================================

  const resetForm = () => {
    setEmployeeId("");
    setMaxActiveTickets(5);
    setIsActive(true);
    setEditingTechnician(null);
    setError("");
  };

  // ==========================================
  // OPEN ADD
  // ==========================================

  const handleAdd = () => {
    resetForm();

    setShowModal(true);
  };

  // ==========================================
  // OPEN EDIT
  // ==========================================

  const handleEdit = (technician) => {
    setEditingTechnician(
      technician
    );

    setEmployeeId(
      technician.employee_id
    );

    setMaxActiveTickets(
      technician.max_active_tickets
    );

    setIsActive(
      technician.is_active
    );

    setError("");

    setShowModal(true);
  };

  // ==========================================
  // CLOSE MODAL
  // ==========================================

  const handleCloseModal = () => {
    if (saving) return;

    setShowModal(false);
    resetForm();
  };

  // ==========================================
  // SAVE
  // ==========================================

  const handleSave = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    // ----------------------------------------
    // VALIDASI
    // ----------------------------------------

    if (
      !editingTechnician &&
      !employeeId
    ) {
      setError(
        "Silakan pilih pegawai terlebih dahulu."
      );

      return;
    }

    const maxTickets =
      Number(maxActiveTickets);

    if (
      !Number.isInteger(
        maxTickets
      ) ||
      maxTickets < 1
    ) {
      setError(
        "Maksimal tiket aktif harus berupa angka minimal 1."
      );

      return;
    }

    setSaving(true);

    try {
      // ======================================
      // TAMBAH TEKNISI
      // ======================================

      if (!editingTechnician) {
        const {
          error: insertError,
        } = await supabase
          .from("technicians")
          .insert({
            employee_id:
              employeeId,
            max_active_tickets:
              maxTickets,
            is_active:
              isActive,
          });

        if (insertError) {
          throw insertError;
        }

        setSuccess(
          "Teknisi berhasil ditambahkan."
        );
      }

      // ======================================
      // EDIT TEKNISI
      // ======================================

      else {
        const {
          error: updateError,
        } = await supabase
          .from("technicians")
          .update({
            max_active_tickets:
              maxTickets,
            is_active:
              isActive,
          })
          .eq(
            "id",
            editingTechnician.id
          );

        if (updateError) {
          throw updateError;
        }

        setSuccess(
          "Data teknisi berhasil diperbarui."
        );
      }

      setShowModal(false);
      resetForm();

      await loadData();
    } catch (err) {
      console.error(
        "Gagal menyimpan teknisi:",
        err
      );

      setError(
        err?.message ||
          "Gagal menyimpan data teknisi."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // TOGGLE STATUS
  // ==========================================

  const handleToggleStatus = async (
    technician
  ) => {
    setError("");
    setSuccess("");

    const nextStatus =
      !technician.is_active;

    try {
      const {
        error: updateError,
      } = await supabase
        .from("technicians")
        .update({
          is_active:
            nextStatus,
        })
        .eq(
          "id",
          technician.id
        );

      if (updateError) {
        throw updateError;
      }

      setSuccess(
        nextStatus
          ? "Teknisi berhasil diaktifkan."
          : "Teknisi berhasil dinonaktifkan."
      );

      await loadData();
    } catch (err) {
      console.error(
        "Gagal mengubah status teknisi:",
        err
      );

      setError(
        err?.message ||
          "Gagal mengubah status teknisi."
      );
    }
  };

  // ==========================================
  // DELETE
  // ==========================================

  const handleDelete = async (
    technician
  ) => {
    const employeeName =
      technician.employee?.name ||
      "teknisi ini";

    const confirmed =
      window.confirm(
        `Yakin ingin menghapus ${employeeName} dari daftar teknisi?`
      );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const {
        error: deleteError,
      } = await supabase
        .from("technicians")
        .delete()
        .eq(
          "id",
          technician.id
        );

      if (deleteError) {
        throw deleteError;
      }

      setSuccess(
        `${employeeName} berhasil dihapus dari daftar teknisi.`
      );

      await loadData();
    } catch (err) {
      console.error(
        "Gagal menghapus teknisi:",
        err
      );

      setError(
        err?.message ||
          "Gagal menghapus teknisi."
      );
    }
  };

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (date) => {
    if (!date) {
      return "-";
    }

    return new Date(
      date
    ).toLocaleDateString(
      "id-ID",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="technicians-page">

      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <div className="technicians-header">

        <div>
          <div className="breadcrumb">
            Administrator
            <span>›</span>
            Kelola Teknisi
          </div>

          <h1>
            Kelola Teknisi
          </h1>

          <p>
            Atur teknisi IT Helpdesk,
            kapasitas tiket, dan status
            ketersediaan teknisi.
          </p>
        </div>

        <button
          type="button"
          className="technician-primary-button"
          onClick={handleAdd}
        >
          <span>＋</span>
          Tambah Teknisi
        </button>

      </div>


      {/* ======================================
          ALERT
      ====================================== */}

      {error && (
        <div className="technician-alert technician-alert-error">
          <span className="alert-icon">
            ⚠
          </span>

          <div>
            <strong>
              Terjadi kesalahan
            </strong>

            <p>
              {error}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setError("")
            }
          >
            ×
          </button>
        </div>
      )}


      {success && (
        <div className="technician-alert technician-alert-success">
          <span className="alert-icon">
            ✓
          </span>

          <div>
            <strong>
              Berhasil
            </strong>

            <p>
              {success}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setSuccess("")
            }
          >
            ×
          </button>
        </div>
      )}


      {/* ======================================
          STATISTICS
      ====================================== */}

      <div className="technician-stats">

        <div className="technician-stat-card">

          <div className="stat-icon stat-icon-blue">
            🧑‍🔧
          </div>

          <div className="stat-content">
            <span>
              Total Teknisi
            </span>

            <strong>
              {totalTechnicians}
            </strong>

            <small>
              Teknisi terdaftar
            </small>
          </div>

        </div>


        <div className="technician-stat-card">

          <div className="stat-icon stat-icon-green">
            ✓
          </div>

          <div className="stat-content">
            <span>
              Teknisi Aktif
            </span>

            <strong>
              {activeTechnicians}
            </strong>

            <small>
              Siap menerima tiket
            </small>
          </div>

        </div>


        <div className="technician-stat-card">

          <div className="stat-icon stat-icon-orange">
            ⏸
          </div>

          <div className="stat-content">
            <span>
              Tidak Aktif
            </span>

            <strong>
              {inactiveTechnicians}
            </strong>

            <small>
              Tidak menerima tiket
            </small>
          </div>

        </div>

      </div>


      {/* ======================================
          TABLE CARD
      ====================================== */}

      <div className="technician-table-card">

        <div className="table-card-header">

          <div>
            <h2>
              Daftar Teknisi
            </h2>

            <p>
              Kelola teknisi yang dapat
              menangani tiket Helpdesk.
            </p>
          </div>

          <div className="table-tools">

            <div className="technician-search">
              <span>
                🔎
              </span>

              <input
                type="text"
                placeholder="Cari nama, badge, jabatan..."
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
              />

              {search && (
                <button
                  type="button"
                  onClick={() =>
                    setSearch("")
                  }
                >
                  ×
                </button>
              )}
            </div>

            <button
              type="button"
              className="refresh-button"
              onClick={loadData}
              disabled={loading}
              title="Refresh data"
            >
              ↻
            </button>

          </div>

        </div>


        {/* ====================================
            LOADING
        ==================================== */}

        {loading ? (
          <div className="technician-loading">

            <div className="loading-spinner"></div>

            <h3>
              Memuat data teknisi...
            </h3>

            <p>
              Menghubungkan ke database
              Supabase.
            </p>

          </div>
        ) : filteredTechnicians.length === 0 ? (

          /* ==================================
             EMPTY
          ================================== */

          <div className="technician-empty">

            <div className="empty-icon">
              🧑‍🔧
            </div>

            <h3>
              {search
                ? "Teknisi tidak ditemukan"
                : "Belum ada teknisi"}
            </h3>

            <p>
              {search
                ? "Coba gunakan kata kunci pencarian yang berbeda."
                : "Tambahkan pegawai sebagai teknisi untuk mulai menggunakan sistem ticketing."}
            </p>

            {!search && (
              <button
                type="button"
                className="technician-primary-button"
                onClick={handleAdd}
              >
                ＋ Tambah Teknisi
              </button>
            )}

          </div>

        ) : (

          /* ==================================
             TABLE
          ================================== */

          <div className="technician-table-wrapper">

            <table className="technician-table">

              <thead>
                <tr>
                  <th>
                    Teknisi
                  </th>

                  <th>
                    Jabatan
                  </th>

                  <th>
                    Departemen
                  </th>

                  <th>
                    Maks. Tiket
                  </th>

                  <th>
                    Status
                  </th>

                  <th>
                    Bergabung
                  </th>

                  <th className="action-column">
                    Aksi
                  </th>
                </tr>
              </thead>

              <tbody>

                {filteredTechnicians.map(
                  (technician) => (
                    <tr
                      key={
                        technician.id
                      }
                    >

                      {/* ====================
                          EMPLOYEE
                      ==================== */}

                      <td>

                        <div className="technician-profile">

                          <div className="technician-avatar">
                            {(
                              technician
                                .employee
                                ?.name ||
                              "?"
                            )
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div>

                            <strong>
                              {technician
                                .employee
                                ?.name ||
                                "Pegawai tidak ditemukan"}
                            </strong>

                            <span>
                              {technician
                                .employee
                                ?.badge ||
                                "-"}
                            </span>

                          </div>

                        </div>

                      </td>


                      {/* ====================
                          JABATAN
                      ==================== */}

                      <td>
                        <span className="job-title">
                          {technician
                            .employee
                            ?.jabatan ||
                            "-"}
                        </span>
                      </td>


                      {/* ====================
                          DEPARTMENT
                      ==================== */}

                      <td>

                        <span className="department-badge">
                          {technician
                            .employee
                            ?.department ||
                            "-"}
                        </span>

                      </td>


                      {/* ====================
                          MAX TICKET
                      ==================== */}

                      <td>

                        <div className="capacity">

                          <strong>
                            {
                              technician.max_active_tickets
                            }
                          </strong>

                          <span>
                            tiket aktif
                          </span>

                        </div>

                      </td>


                      {/* ====================
                          STATUS
                      ==================== */}

                      <td>

                        {technician.is_active ? (
                          <span className="status-badge status-active">
                            <span></span>
                            Aktif
                          </span>
                        ) : (
                          <span className="status-badge status-inactive">
                            <span></span>
                            Tidak Aktif
                          </span>
                        )}

                      </td>


                      {/* ====================
                          CREATED
                      ==================== */}

                      <td>
                        <span className="date-text">
                          {formatDate(
                            technician.created_at
                          )}
                        </span>
                      </td>


                      {/* ====================
                          ACTION
                      ==================== */}

                      <td>

                        <div className="action-buttons">

                          <button
                            type="button"
                            className="action-button action-edit"
                            onClick={() =>
                              handleEdit(
                                technician
                              )
                            }
                            title="Edit teknisi"
                          >
                            ✎
                          </button>


                          <button
                            type="button"
                            className={`action-button ${
                              technician.is_active
                                ? "action-disable"
                                : "action-enable"
                            }`}
                            onClick={() =>
                              handleToggleStatus(
                                technician
                              )
                            }
                            title={
                              technician.is_active
                                ? "Nonaktifkan"
                                : "Aktifkan"
                            }
                          >
                            {technician.is_active
                              ? "⏸"
                              : "▶"}
                          </button>


                          <button
                            type="button"
                            className="action-button action-delete"
                            onClick={() =>
                              handleDelete(
                                technician
                              )
                            }
                            title="Hapus teknisi"
                          >
                            🗑
                          </button>

                        </div>

                      </td>

                    </tr>
                  )
                )}

              </tbody>

            </table>

          </div>
        )}

      </div>


      {/* ======================================
          FOOTNOTE
      ====================================== */}

      <div className="technician-info-footer">

        <div>
          <span className="info-icon">
            ℹ
          </span>

          <div>
            <strong>
              Informasi kapasitas
            </strong>

            <p>
              Maksimal tiket aktif menentukan
              jumlah tiket yang dapat ditangani
              seorang teknisi secara bersamaan.
            </p>
          </div>
        </div>

        <span>
          {filteredTechnicians.length} teknisi
          ditampilkan
        </span>

      </div>


      {/* ======================================
          MODAL
      ====================================== */}

      {showModal && (
        <div
          className="technician-modal-overlay"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              handleCloseModal();
            }
          }}
        >

          <div className="technician-modal">

            {/* ================================
                MODAL HEADER
            ================================= */}

            <div className="modal-header">

              <div className="modal-title-wrapper">

                <div className="modal-icon">
                  {editingTechnician
                    ? "✎"
                    : "🧑‍🔧"}
                </div>

                <div>

                  <h2>
                    {editingTechnician
                      ? "Edit Teknisi"
                      : "Tambah Teknisi"}
                  </h2>

                  <p>
                    {editingTechnician
                      ? "Perbarui konfigurasi teknisi."
                      : "Tambahkan pegawai sebagai teknisi Helpdesk."}
                  </p>

                </div>

              </div>

              <button
                type="button"
                className="modal-close"
                onClick={
                  handleCloseModal
                }
                disabled={saving}
              >
                ×
              </button>

            </div>


            {/* ================================
                MODAL BODY
            ================================= */}

            <form
              onSubmit={handleSave}
              className="technician-form"
            >

              {!editingTechnician ? (
                <div className="form-group">

                  <label>
                    Pegawai
                    <span>*</span>
                  </label>

                  <select
                    value={employeeId}
                    onChange={(event) =>
                      setEmployeeId(
                        event.target.value
                      )
                    }
                    disabled={saving}
                  >

                    <option value="">
                      Pilih pegawai...
                    </option>

                    {availableEmployees.map(
                      (employee) => (
                        <option
                          key={
                            employee.id
                          }
                          value={
                            employee.id
                          }
                        >
                          {employee.name}
                          {" — "}
                          {employee.badge}
                          {" — "}
                          {employee.jabatan}
                        </option>
                      )
                    )}

                  </select>

                  {availableEmployees.length ===
                    0 && (
                    <small className="form-help">
                      Semua pegawai sudah
                      terdaftar sebagai teknisi.
                    </small>
                  )}

                </div>
              ) : (
                <div className="selected-employee">

                  <div className="selected-avatar">
                    {(
                      editingTechnician
                        ?.employee
                        ?.name ||
                      technicianRows.find(
                        (item) =>
                          item.id ===
                          editingTechnician.id
                      )?.employee
                        ?.name ||
                      "?"
                    )
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div>
                    <small>
                      Teknisi
                    </small>

                    <strong>
                      {
                        technicianRows.find(
                          (item) =>
                            item.id ===
                            editingTechnician.id
                        )?.employee?.name
                      }
                    </strong>

                    <span>
                      {
                        technicianRows.find(
                          (item) =>
                            item.id ===
                            editingTechnician.id
                        )?.employee?.badge
                      }
                    </span>
                  </div>

                </div>
              )}


              {/* ==============================
                  MAX ACTIVE TICKETS
              ============================== */}

              <div className="form-group">

                <label>
                  Maksimal Tiket Aktif
                  <span>*</span>
                </label>

                <div className="number-input-wrapper">

                  <button
                    type="button"
                    onClick={() =>
                      setMaxActiveTickets(
                        Math.max(
                          1,
                          Number(
                            maxActiveTickets
                          ) - 1
                        )
                      )
                    }
                    disabled={saving}
                  >
                    −
                  </button>

                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={
                      maxActiveTickets
                    }
                    onChange={(event) =>
                      setMaxActiveTickets(
                        event.target.value
                      )
                    }
                    disabled={saving}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setMaxActiveTickets(
                        Math.min(
                          100,
                          Number(
                            maxActiveTickets
                          ) + 1
                        )
                      )
                    }
                    disabled={saving}
                  >
                    +
                  </button>

                </div>

                <small className="form-help">
                  Jumlah maksimal tiket yang
                  boleh aktif secara bersamaan.
                </small>

              </div>


              {/* ==============================
                  STATUS
              ============================== */}

              <div className="form-group">

                <label>
                  Status Teknisi
                </label>

                <button
                  type="button"
                  className={`status-toggle ${
                    isActive
                      ? "toggle-active"
                      : "toggle-inactive"
                  }`}
                  onClick={() =>
                    setIsActive(
                      !isActive
                    )
                  }
                  disabled={saving}
                >

                  <span className="toggle-track">
                    <span className="toggle-thumb"></span>
                  </span>

                  <span>
                    <strong>
                      {isActive
                        ? "Aktif"
                        : "Tidak Aktif"}
                    </strong>

                    <small>
                      {isActive
                        ? "Teknisi dapat menerima tiket baru."
                        : "Teknisi tidak akan menerima tiket baru."}
                    </small>
                  </span>

                </button>

              </div>


              {/* ==============================
                  MODAL ERROR
              ============================== */}

              {error && (
                <div className="modal-error">
                  ⚠ {error}
                </div>
              )}


              {/* ==============================
                  MODAL FOOTER
              ============================== */}

              <div className="modal-footer">

                <button
                  type="button"
                  className="button-secondary"
                  onClick={
                    handleCloseModal
                  }
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="button-primary"
                  disabled={
                    saving ||
                    (
                      !editingTechnician &&
                      !employeeId
                    )
                  }
                >
                  {saving ? (
                    <>
                      <span className="button-spinner"></span>
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      ✓{" "}
                      {editingTechnician
                        ? "Simpan Perubahan"
                        : "Tambah Teknisi"}
                    </>
                  )}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}

export default Technicians;