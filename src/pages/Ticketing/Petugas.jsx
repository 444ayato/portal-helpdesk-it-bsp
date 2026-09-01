import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import { supabase } from "../../lib/supabaseClient";

function Petugas() {
  // ============================================================
  // STATE
  // ============================================================

  const [employees, setEmployees] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [tickets, setTickets] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [editingTechnician, setEditingTechnician] = useState(null);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processingStatus, setProcessingStatus] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ============================================================
  // FORM DEFAULT
  // ============================================================

  const emptyForm = {
    employee_id: "",
    max_active_tickets: 5,
    is_active: true,
  };

  const [form, setForm] = useState(emptyForm);

  // ============================================================
  // STATUS TIKET AKTIF
  //
  // Tiket yang masih dianggap aktif:
  //
  // Pending
  // Open
  // Assigned
  // Progress
  // ============================================================

  const ACTIVE_STATUSES = [
    "Pending",
    "Open",
    "Assigned",
    "Progress",
  ];

  // ============================================================
  // UUID VALIDATOR
  // ============================================================

  const isValidUUID = (value) => {
    if (!value) {
      return false;
    }

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    return uuidRegex.test(String(value));
  };

  // ============================================================
  // FETCH EMPLOYEES
  //
  // Data pegawai berasal dari:
  // public.employees
  // ============================================================

  const fetchEmployees = async () => {
    const { data, error } = await supabase
      .from("employees")
      .select(`
        id,
        name,
        badge,
        jabatan,
        department,
        area,
        is_active
      `)
      .order("name", {
        ascending: true,
      });

    if (error) {
      console.error(
        "Gagal mengambil data pegawai:",
        error
      );

      setError(
        "Gagal mengambil data pegawai. " +
          error.message
      );

      setEmployees([]);
      return;
    }

    setEmployees(data || []);
  };

  // ============================================================
  // FETCH TECHNICIANS
  //
  // technicians.employee_id -> employees.id
  // ============================================================

  const fetchTechnicians = async () => {
    const { data, error } = await supabase
      .from("technicians")
      .select(`
        id,
        employee_id,
        max_active_tickets,
        is_active,
        created_at,
        updated_at,
        employees (
          id,
          name,
          badge,
          jabatan,
          department,
          area,
          is_active
        )
      `)
      .order("created_at", {
        ascending: true,
      });

    if (error) {
      console.error(
        "Gagal mengambil data teknisi:",
        error
      );

      setError(
        "Gagal mengambil data teknisi. " +
          error.message
      );

      setTechnicians([]);
      return;
    }

    setTechnicians(data || []);
  };

  // ============================================================
  // FETCH TICKETS
  //
  // Digunakan untuk menghitung jumlah tiket aktif
  // masing-masing teknisi.
  // ============================================================

  const fetchTickets = async () => {
    const { data, error } = await supabase
      .from("tickets")
      .select(`
        id,
        technician_id,
        status
      `);

    if (error) {
      console.error(
        "Gagal mengambil data tiket:",
        error
      );

      setError(
        "Gagal mengambil data tiket. " +
          error.message
      );

      setTickets([]);
      return;
    }

    setTickets(data || []);
  };

  // ============================================================
  // LOAD SEMUA DATA
  // ============================================================

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        fetchEmployees(),
        fetchTechnicians(),
        fetchTickets(),
      ]);
    } catch (err) {
      console.error(
        "ERROR LOAD DATA PETUGAS:",
        err
      );

      setError(
        "Terjadi kesalahan saat memuat data petugas. " +
          (err?.message || "")
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // LOAD SAAT HALAMAN DIBUKA
  // ============================================================

  useEffect(() => {
    loadData();
  }, []);

  // ============================================================
  // MAP EMPLOYEE
  // ============================================================

  const employeeMap = useMemo(() => {
    const map = {};

    employees.forEach((employee) => {
      map[employee.id] = employee;
    });

    return map;
  }, [employees]);

  // ============================================================
  // DATA TABEL PETUGAS
  //
  // Jumlah tiket aktif dihitung dari tabel tickets.
  // ============================================================

  const technicianRows = useMemo(() => {
    return technicians.map((technician) => {
      const employee =
        technician.employees ||
        employeeMap[technician.employee_id] ||
        null;

      const activeTickets = tickets.filter(
        (ticket) =>
          String(ticket.technician_id) ===
            String(technician.id) &&
          ACTIVE_STATUSES.includes(ticket.status)
      ).length;

      const parsedMaxTickets = Number(
        technician.max_active_tickets
      );

      const maxTickets =
        Number.isFinite(parsedMaxTickets) &&
        parsedMaxTickets > 0
          ? parsedMaxTickets
          : 5;

      return {
        ...technician,
        employee,
        activeTickets,
        maxTickets,
      };
    });
  }, [
    technicians,
    employeeMap,
    tickets,
  ]);

  // ============================================================
  // SEARCH
  // ============================================================

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return technicianRows;
    }

    return technicianRows.filter(
      (technician) => {
        const employee =
          technician.employee || {};

        const searchableText = [
          employee.name,
          employee.badge,
          employee.jabatan,
          employee.department,
          employee.area,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchableText.includes(
          keyword
        );
      }
    );
  }, [
    technicianRows,
    search,
  ]);

  // ============================================================
  // BUKA MODAL TAMBAH
  // ============================================================

  const openAddModal = () => {
    setEditingTechnician(null);

    setForm({
      ...emptyForm,
    });

    setError("");
    setSuccess("");

    setShowModal(true);
  };

  // ============================================================
  // BUKA MODAL EDIT
  // ============================================================

  const openEditModal = (technician) => {
    if (!technician?.id) {
      setError(
        "Data petugas tidak valid."
      );
      return;
    }

    setEditingTechnician(
      technician
    );

    setForm({
      employee_id:
        technician.employee_id || "",

      max_active_tickets:
        technician.max_active_tickets || 5,

      is_active:
        technician.is_active !== false,
    });

    setError("");
    setSuccess("");

    setShowModal(true);
  };

  // ============================================================
  // TUTUP MODAL
  // ============================================================

  const closeModal = () => {
    if (
      saving ||
      processingStatus
    ) {
      return;
    }

    setShowModal(false);
    setEditingTechnician(null);

    setForm({
      ...emptyForm,
    });

    setError("");
  };

  // ============================================================
  // HANDLE FORM
  // ============================================================

  const handleChange = (event) => {
    const {
      name,
      value,
      type,
      checked,
    } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));

    setError("");
  };

  // ============================================================
  // SIMPAN PETUGAS
  // ============================================================

  const handleSubmit = async () => {
    setError("");
    setSuccess("");

    // ----------------------------------------------------------
    // VALIDASI PEGAWAI
    // ----------------------------------------------------------

    if (!form.employee_id) {
      setError(
        "Pegawai wajib dipilih."
      );
      return;
    }

    if (
      !isValidUUID(
        form.employee_id
      )
    ) {
      setError(
        "ID pegawai tidak valid. Silakan pilih pegawai kembali."
      );
      return;
    }

    // ----------------------------------------------------------
    // VALIDASI MAKSIMAL TIKET
    // ----------------------------------------------------------

    const maxTickets = Number(
      form.max_active_tickets
    );

    if (
      !Number.isInteger(maxTickets) ||
      maxTickets < 1 ||
      maxTickets > 100
    ) {
      setError(
        "Maksimal tiket aktif harus berupa angka antara 1 sampai 100."
      );
      return;
    }

    // ----------------------------------------------------------
    // CARI PEGAWAI YANG DIPILIH
    // ----------------------------------------------------------

    const selectedEmployee =
      employees.find(
        (employee) =>
          String(employee.id) ===
          String(form.employee_id)
      );

    if (!selectedEmployee) {
      setError(
        "Pegawai yang dipilih tidak ditemukan."
      );
      return;
    }

    // ----------------------------------------------------------
    // CEK PEGAWAI MASIH AKTIF
    //
    // Saat edit, pegawai yang sedang dipakai tetap boleh
    // digunakan meskipun statusnya nonaktif.
    // ----------------------------------------------------------

    if (
      selectedEmployee.is_active ===
        false &&
      String(selectedEmployee.id) !==
        String(
          editingTechnician?.employee_id ||
            ""
        )
    ) {
      setError(
        "Pegawai yang dipilih sudah nonaktif. Silakan pilih pegawai yang masih aktif."
      );
      return;
    }

    // ----------------------------------------------------------
    // CEK DUPLIKAT
    //
    // Satu employee hanya boleh memiliki satu
    // record technicians.
    // ----------------------------------------------------------

    const duplicate =
      technicians.find(
        (technician) =>
          String(
            technician.employee_id
          ) ===
            String(form.employee_id) &&
          String(technician.id) !==
            String(
              editingTechnician?.id ||
                ""
            )
      );

    if (duplicate) {
      setError(
        `${selectedEmployee.name} sudah terdaftar sebagai petugas teknisi.`
      );
      return;
    }

    setSaving(true);

    try {
      const payload = {
        employee_id:
          form.employee_id,

        max_active_tickets:
          maxTickets,

        is_active:
          Boolean(form.is_active),
      };

      // ========================================================
      // UPDATE
      // ========================================================

      if (editingTechnician) {
        const {
          error: updateError,
        } = await supabase
          .from("technicians")
          .update(payload)
          .eq(
            "id",
            editingTechnician.id
          );

        if (updateError) {
          console.error(
            "Gagal mengubah petugas:",
            updateError
          );

          setError(
            "Gagal mengubah petugas. " +
              updateError.message
          );

          return;
        }

        setSuccess(
          `${selectedEmployee.name} berhasil diperbarui.`
        );
      }

      // ========================================================
      // INSERT
      // ========================================================

      else {
        const {
          error: insertError,
        } = await supabase
          .from("technicians")
          .insert([
            payload,
          ]);

        if (insertError) {
          console.error(
            "Gagal menambah petugas:",
            insertError
          );

          // Supabase biasanya mengembalikan
          // duplicate key jika employee_id sudah
          // memiliki record teknisi.
          if (
            insertError.code ===
              "23505"
          ) {
            setError(
              `${selectedEmployee.name} sudah terdaftar sebagai petugas teknisi.`
            );
          } else {
            setError(
              "Gagal menambah petugas. " +
                insertError.message
            );
          }

          return;
        }

        setSuccess(
          `${selectedEmployee.name} berhasil ditambahkan sebagai petugas.`
        );
      }

      // ========================================================
      // REFRESH DATA
      // ========================================================

      await Promise.all([
        fetchEmployees(),
        fetchTechnicians(),
        fetchTickets(),
      ]);

      // ========================================================
      // RESET
      // ========================================================

      setForm({
        ...emptyForm,
      });

      setEditingTechnician(
        null
      );

      setShowModal(false);
    } catch (err) {
      console.error(
        "ERROR PETUGAS:",
        err
      );

      setError(
        "Terjadi kesalahan saat menyimpan petugas. " +
          (err?.message || "")
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // NONAKTIFKAN PETUGAS
  //
  // TIDAK DELETE RECORD.
  //
  // technicians.id dapat direferensikan oleh:
  // tickets.technician_id
  //
  // Karena itu lebih aman:
  // is_active = false
  // ============================================================

  const handleDeactivate = async (
    technician
  ) => {
    if (
      processingStatus ||
      saving
    ) {
      return;
    }

    if (!technician?.id) {
      setError(
        "Data petugas tidak valid."
      );
      return;
    }

    const employee =
      technician.employee;

    const name =
      employee?.name ||
      "Petugas";

    const activeTickets =
      technician.activeTickets || 0;

    // ----------------------------------------------------------
    // KONFIRMASI
    // ----------------------------------------------------------

    if (activeTickets > 0) {
      const confirmed =
        window.confirm(
          `${name} masih mempunyai ${activeTickets} tiket aktif.\n\nPetugas akan dinonaktifkan dan tidak akan dapat dipilih untuk tiket baru.\n\nTiket yang sudah ada tetap tersimpan.\n\nLanjutkan?`
        );

      if (!confirmed) {
        return;
      }
    } else {
      const confirmed =
        window.confirm(
          `Apakah kamu yakin ingin menonaktifkan petugas "${name}"?`
        );

      if (!confirmed) {
        return;
      }
    }

    setError("");
    setSuccess("");
    setProcessingStatus(true);

    try {
      const {
        error: updateError,
      } = await supabase
        .from("technicians")
        .update({
          is_active: false,
        })
        .eq(
          "id",
          technician.id
        );

      if (updateError) {
        console.error(
          "Gagal menonaktifkan petugas:",
          updateError
        );

        setError(
          "Gagal menonaktifkan petugas. " +
            updateError.message
        );

        return;
      }

      await fetchTechnicians();

      setSuccess(
        `${name} berhasil dinonaktifkan.`
      );
    } catch (err) {
      console.error(
        "ERROR NONAKTIFKAN PETUGAS:",
        err
      );

      setError(
        "Terjadi kesalahan saat menonaktifkan petugas. " +
          (err?.message || "")
      );
    } finally {
      setProcessingStatus(
        false
      );
    }
  };

  // ============================================================
  // AKTIFKAN KEMBALI PETUGAS
  // ============================================================

  const handleActivate = async (
    technician
  ) => {
    if (
      processingStatus ||
      saving
    ) {
      return;
    }

    if (!technician?.id) {
      setError(
        "Data petugas tidak valid."
      );
      return;
    }

    const employee =
      technician.employee;

    const name =
      employee?.name ||
      "Petugas";

    // ----------------------------------------------------------
    // CEK PEGAWAI
    //
    // Jangan aktifkan teknisi jika pegawainya sudah
    // tidak aktif.
    // ----------------------------------------------------------

    if (
      employee?.is_active ===
      false
    ) {
      setError(
        `${name} tidak dapat diaktifkan karena data pegawainya sudah nonaktif.`
      );
      return;
    }

    setError("");
    setSuccess("");
    setProcessingStatus(true);

    try {
      const {
        error: updateError,
      } = await supabase
        .from("technicians")
        .update({
          is_active: true,
        })
        .eq(
          "id",
          technician.id
        );

      if (updateError) {
        console.error(
          "Gagal mengaktifkan petugas:",
          updateError
        );

        setError(
          "Gagal mengaktifkan petugas. " +
            updateError.message
        );

        return;
      }

      await fetchTechnicians();

      setSuccess(
        `${name} berhasil diaktifkan kembali.`
      );
    } catch (err) {
      console.error(
        "ERROR AKTIFKAN PETUGAS:",
        err
      );

      setError(
        "Terjadi kesalahan saat mengaktifkan petugas. " +
          (err?.message || "")
      );
    } finally {
      setProcessingStatus(
        false
      );
    }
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
            TICKETING
          </div>

          <h1>
            🧑‍🔧 Petugas
          </h1>

          <p>
            Kelola teknisi IT Helpdesk dan
            kapasitas tiket aktif.
          </p>

        </div>

        <button
          type="button"
          className="primary-button"
          onClick={
            openAddModal
          }
          disabled={
            loading ||
            saving ||
            processingStatus
          }
        >
          + Tambah Petugas
        </button>

      </div>

      {/* ======================================================
          SUCCESS
      ====================================================== */}

      {success && (
        <div
          className="login-success"
          style={{
            marginBottom:
              "16px",
          }}
        >
          ✅ {success}
        </div>
      )}

      {/* ======================================================
          ERROR
      ====================================================== */}

      {error &&
        !showModal && (
          <div
            className="login-error"
            style={{
              marginBottom:
                "16px",
            }}
          >
            ⚠️ {error}
          </div>
        )}

      {/* ======================================================
          DATA PETUGAS
      ====================================================== */}

      <section className="content-card">

        {/* SEARCH */}

        <div className="search-box">

          🔎

          <input
            placeholder="Cari nama, badge, jabatan, department, area..."
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
          />

        </div>

        <div
          style={{
            height: "18px",
          }}
        />

        {/* TABLE */}

        <div className="table-wrapper">

          <table>

            <thead>

              <tr>

                <th>
                  No
                </th>

                <th>
                  Nama
                </th>

                <th>
                  Badge
                </th>

                <th>
                  Jabatan
                </th>

                <th>
                  Department
                </th>

                <th>
                  Area
                </th>

                <th>
                  Tiket Aktif
                </th>

                <th>
                  Maksimal
                </th>

                <th>
                  Status
                </th>

                <th>
                  Aksi
                </th>

              </tr>

            </thead>

            <tbody>

              {/* ==================================================
                  LOADING
              ================================================== */}

              {loading ? (

                <tr>

                  <td
                    colSpan="10"
                    style={{
                      textAlign:
                        "center",
                      padding:
                        "30px",
                    }}
                  >
                    ⏳ Memuat data petugas...
                  </td>

                </tr>

              ) : filtered.length === 0 ? (

                <tr>

                  <td
                    colSpan="10"
                    style={{
                      textAlign:
                        "center",
                      padding:
                        "30px",
                    }}
                  >
                    {search
                      ? "Petugas tidak ditemukan."
                      : "Belum ada petugas teknisi."}
                  </td>

                </tr>

              ) : (

                filtered.map(
                  (
                    technician,
                    index
                  ) => {

                    const employee =
                      technician.employee;

                    const activeTickets =
                      technician.activeTickets;

                    const maxTickets =
                      technician.maxTickets;

                    const isFull =
                      activeTickets >=
                      maxTickets;

                    return (

                      <tr
                        key={
                          technician.id
                        }
                      >

                        {/* NO */}

                        <td>
                          {index + 1}
                        </td>

                        {/* NAMA */}

                        <td>

                          <div className="person-cell">

                            <div className="small-avatar">

                              {employee?.name
                                ? employee.name
                                    .charAt(
                                      0
                                    )
                                    .toUpperCase()
                                : "?"}

                            </div>

                            <strong>
                              {employee?.name ||
                                "-"}
                            </strong>

                          </div>

                        </td>

                        {/* BADGE */}

                        <td>
                          {employee?.badge ||
                            "-"}
                        </td>

                        {/* JABATAN */}

                        <td>
                          {employee?.jabatan ||
                            "-"}
                        </td>

                        {/* DEPARTMENT */}

                        <td>
                          {employee?.department ||
                            "-"}
                        </td>

                        {/* AREA */}

                        <td>
                          {employee?.area ||
                            "-"}
                        </td>

                        {/* TIKET AKTIF */}

                        <td>

                          <span
                            className={
                              isFull
                                ? "load-badge danger"
                                : "load-badge normal"
                            }
                          >
                            {activeTickets}
                            /
                            {maxTickets}
                          </span>

                        </td>

                        {/* MAKSIMAL */}

                        <td>
                          {maxTickets}
                        </td>

                        {/* STATUS */}

                        <td>

                          <span
                            className={`status-pill ${
                              technician.is_active
                                ? "success"
                                : "danger"
                            }`}
                          >
                            {technician.is_active
                              ? "● Aktif"
                              : "● Nonaktif"}
                          </span>

                        </td>

                        {/* AKSI */}

                        <td>

                          <div className="table-actions">

                            {/* EDIT */}

                            <button
                              type="button"
                              className="edit-button"
                              title="Edit Petugas"
                              onClick={() =>
                                openEditModal(
                                  technician
                                )
                              }
                              disabled={
                                saving ||
                                processingStatus
                              }
                            >
                              ✏️
                            </button>

                            {/* AKTIF / NONAKTIF */}

                            {technician.is_active ? (

                              <button
                                type="button"
                                className="delete-button"
                                title="Nonaktifkan Petugas"
                                onClick={() =>
                                  handleDeactivate(
                                    technician
                                  )
                                }
                                disabled={
                                  saving ||
                                  processingStatus
                                }
                              >
                                🗑️
                              </button>

                            ) : (

                              <button
                                type="button"
                                className="detail-button"
                                title="Aktifkan Petugas"
                                onClick={() =>
                                  handleActivate(
                                    technician
                                  )
                                }
                                disabled={
                                  saving ||
                                  processingStatus
                                }
                              >
                                ✓
                              </button>

                            )}

                          </div>

                        </td>

                      </tr>

                    );
                  }
                )

              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* ======================================================
          MODAL TAMBAH / EDIT PETUGAS
      ====================================================== */}

      <Modal
        isOpen={
          showModal
        }
        title={
          editingTechnician
            ? "✏️ Edit Petugas"
            : "🧑‍🔧 Tambah Petugas"
        }
        onClose={
          closeModal
        }
        width="800px"
      >

        {/* ERROR DALAM MODAL */}

        {error && (
          <div
            className="login-error"
            style={{
              marginBottom:
                "16px",
            }}
          >
            ⚠️ {error}
          </div>
        )}

        <div className="form-grid two-column">

          {/* ==================================================
              PEGAWAI
          ================================================== */}

          <div className="form-group full">

            <label>
              Pegawai
            </label>

            <select
              name="employee_id"
              value={
                form.employee_id
              }
              onChange={
                handleChange
              }
              disabled={
                saving ||
                processingStatus ||
                Boolean(
                  editingTechnician
                )
              }
            >

              <option value="">
                Pilih pegawai
              </option>

              {employees
                .filter(
                  (employee) =>
                    employee.is_active !==
                      false ||
                    String(
                      employee.id
                    ) ===
                      String(
                        form.employee_id
                      )
                )
                .map(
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

                      {employee.badge
                        ? ` — ${employee.badge}`
                        : ""}

                      {employee.jabatan
                        ? ` — ${employee.jabatan}`
                        : ""}

                    </option>

                  )
                )}

            </select>

            <small
              style={{
                display:
                  "block",
                marginTop:
                  "6px",
                color:
                  "#666",
              }}
            >
              Petugas teknisi menggunakan
              data pegawai yang sudah tersedia.
            </small>

          </div>

          {/* ==================================================
              MAKSIMAL TIKET
          ================================================== */}

          <div className="form-group">

            <label>
              Maksimal Tiket Aktif
            </label>

            <input
              type="number"
              name="max_active_tickets"
              min="1"
              max="100"
              value={
                form.max_active_tickets
              }
              onChange={
                handleChange
              }
              disabled={
                saving ||
                processingStatus
              }
            />

            <small
              style={{
                display:
                  "block",
                marginTop:
                  "6px",
                color:
                  "#666",
              }}
            >
              Nilai antara 1 sampai 100 tiket.
            </small>

          </div>

          {/* ==================================================
              STATUS
          ================================================== */}

          <div className="form-group">

            <label>
              Status
            </label>

            <select
              name="is_active"
              value={
                form.is_active
                  ? "true"
                  : "false"
              }
              onChange={(event) =>
                setForm(
                  (prev) => ({
                    ...prev,
                    is_active:
                      event.target
                        .value ===
                      "true",
                  })
                )
              }
              disabled={
                saving ||
                processingStatus
              }
            >

              <option value="true">
                Aktif
              </option>

              <option value="false">
                Nonaktif
              </option>

            </select>

          </div>

        </div>

        {/* ======================================================
            INFO
        ====================================================== */}

        <div className="modal-info">

          💡{" "}
          <strong>
            Kapasitas tiket:
          </strong>{" "}
          jumlah tiket aktif dihitung
          otomatis dari tiket dengan status
          Pending, Open, Assigned, atau Progress.

          <br />
          <br />

          🔒{" "}
          <strong>
            Data petugas:
          </strong>{" "}
          petugas yang dinonaktifkan tidak
          dihapus dari database. Data tersebut
          tetap dipertahankan agar hubungan
          dengan tiket lama tetap aman.

          <br />
          <br />

          👤{" "}
          <strong>
            Pegawai:
          </strong>{" "}
          satu pegawai hanya dapat memiliki
          satu data petugas teknisi.

        </div>

        {/* ======================================================
            BUTTON
        ====================================================== */}

        <div className="modal-actions">

          <button
            type="button"
            className="secondary-button"
            onClick={
              closeModal
            }
            disabled={
              saving ||
              processingStatus
            }
          >
            Kembali
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={
              handleSubmit
            }
            disabled={
              saving ||
              processingStatus
            }
          >
            {saving
              ? "⏳ Menyimpan..."
              : editingTechnician
              ? "💾 Simpan Perubahan"
              : "💾 Simpan Petugas"}
          </button>

        </div>

      </Modal>

    </div>
  );
}

export default Petugas;