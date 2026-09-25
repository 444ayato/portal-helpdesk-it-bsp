import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";

const ACTIVE_STATUSES = [
  "Pending",
  "Open",
  "Assigned",
  "Progress",
];

const EMPTY_FORM = {
  employee_id: "",
  max_active_tickets: 5,
  is_active: true,
};

function Petugas() {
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

  const [form, setForm] = useState(EMPTY_FORM);

  // ============================================================
  // HELPER
  // ============================================================

  const clearMessages = () => {
    setError("");
    setSuccess("");
  };

  const getErrorMessage = (message, fallback) => {
    const text = String(message || "").toLowerCase();

    if (
      text.includes("duplicate") ||
      text.includes("unique") ||
      text.includes("23505")
    ) {
      return "Pegawai tersebut sudah terdaftar sebagai petugas teknisi.";
    }

    if (
      text.includes("permission") ||
      text.includes("not allowed") ||
      text.includes("row-level security") ||
      text.includes("rls")
    ) {
      return "Anda tidak memiliki izin untuk melakukan tindakan ini.";
    }

    return fallback;
  };

  // ============================================================
  // FETCH EMPLOYEES
  // ============================================================

  const fetchEmployees = async () => {
    const { data, error: fetchError } = await supabase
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

    if (fetchError) {
      console.error("Gagal mengambil data pegawai:", fetchError);

      setEmployees([]);

      throw fetchError;
    }

    setEmployees(data || []);
  };

  // ============================================================
  // FETCH TECHNICIANS
  // ============================================================

  const fetchTechnicians = async () => {
    const { data, error: fetchError } = await supabase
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

    if (fetchError) {
      console.error("Gagal mengambil data petugas:", fetchError);

      setTechnicians([]);

      throw fetchError;
    }

    setTechnicians(data || []);
  };

  // ============================================================
  // FETCH TICKETS
  // ============================================================

  const fetchTickets = async () => {
    const { data, error: fetchError } = await supabase
      .from("tickets")
      .select(`
        id,
        technician_id,
        status
      `);

    if (fetchError) {
      console.error("Gagal mengambil data tiket:", fetchError);

      setTickets([]);

      throw fetchError;
    }

    setTickets(data || []);
  };

  // ============================================================
  // LOAD DATA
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
    } catch (loadError) {
      console.error("ERROR LOAD DATA PETUGAS:", loadError);

      setError(
        getErrorMessage(
          loadError?.message,
          "Gagal memuat data petugas. Silakan coba lagi."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ============================================================
  // EMPLOYEE MAP
  // ============================================================

  const employeeMap = useMemo(() => {
    const map = {};

    employees.forEach((employee) => {
      map[employee.id] = employee;
    });

    return map;
  }, [employees]);

  // ============================================================
  // TECHNICIAN ROWS
  // ============================================================

  const technicianRows = useMemo(() => {
    return technicians.map((technician) => {
      const employee =
        technician.employees ||
        employeeMap[technician.employee_id] ||
        null;

      const activeTickets = tickets.filter((ticket) => {
        return (
          String(ticket.technician_id) === String(technician.id) &&
          ACTIVE_STATUSES.includes(ticket.status)
        );
      }).length;

      const parsedMaxTickets = Number(
        technician.max_active_tickets
      );

      const maxTickets =
        Number.isInteger(parsedMaxTickets) &&
        parsedMaxTickets >= 1
          ? parsedMaxTickets
          : 5;

      const isAtCapacity = activeTickets >= maxTickets;

      const isOverCapacity = activeTickets > maxTickets;

      return {
        ...technician,
        employee,
        activeTickets,
        maxTickets,
        isAtCapacity,
        isOverCapacity,
      };
    });
  }, [technicians, employees, employeeMap, tickets]);

  // ============================================================
  // SEARCH
  // ============================================================

  const filteredTechnicians = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return technicianRows;
    }

    return technicianRows.filter((technician) => {
      const employee = technician.employee || {};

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

      return searchableText.includes(keyword);
    });
  }, [technicianRows, search]);

  // ============================================================
  // STATISTICS
  // ============================================================

  const statistics = useMemo(() => {
    const total = technicianRows.length;

    const active = technicianRows.filter(
      (technician) => technician.is_active
    ).length;

    const inactive = total - active;

    const activeTicketTotal = technicianRows.reduce(
      (totalTickets, technician) =>
        totalTickets + technician.activeTickets,
      0
    );

    const capacityTotal = technicianRows.reduce(
      (totalCapacity, technician) =>
        totalCapacity + technician.maxTickets,
      0
    );

    const availableCapacity = Math.max(
      capacityTotal - activeTicketTotal,
      0
    );

    const fullTechnicians = technicianRows.filter(
      (technician) =>
        technician.is_active &&
        technician.activeTickets >= technician.maxTickets
    ).length;

    return {
      total,
      active,
      inactive,
      activeTicketTotal,
      capacityTotal,
      availableCapacity,
      fullTechnicians,
    };
  }, [technicianRows]);

  // ============================================================
  // AVAILABLE EMPLOYEES
  // ============================================================

  const availableEmployees = useMemo(() => {
    const technicianEmployeeIds = new Set(
      technicians.map((technician) => technician.employee_id)
    );

    return employees.filter((employee) => {
      return (
        !technicianEmployeeIds.has(employee.id) &&
        employee.is_active !== false
      );
    });
  }, [employees, technicians]);

  // ============================================================
  // RESET FORM
  // ============================================================

  const resetForm = () => {
    setForm({
      ...EMPTY_FORM,
    });

    setEditingTechnician(null);
  };

  // ============================================================
  // OPEN ADD MODAL
  // ============================================================

  const openAddModal = () => {
    clearMessages();

    resetForm();

    setShowModal(true);
  };

  // ============================================================
  // OPEN EDIT MODAL
  // ============================================================

  const openEditModal = (technician) => {
    if (!technician?.id) {
      setError("Data petugas tidak valid.");
      return;
    }

    clearMessages();

    setEditingTechnician(technician);

    setForm({
      employee_id: technician.employee_id || "",
      max_active_tickets:
        technician.max_active_tickets || 5,
      is_active: technician.is_active !== false,
    });

    setShowModal(true);
  };

  // ============================================================
  // CLOSE MODAL
  // ============================================================

  const closeModal = () => {
    if (saving || processingStatus) {
      return;
    }

    setShowModal(false);

    resetForm();

    setError("");
  };

  // ============================================================
  // FORM CHANGE
  // ============================================================

  const handleFormChange = (event) => {
    const {
      name,
      value,
      type,
      checked,
    } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));

    setError("");
  };

  // ============================================================
  // SAVE
  // ============================================================

  const handleSubmit = async (event) => {
    event?.preventDefault();

    clearMessages();

    if (!form.employee_id) {
      setError("Pegawai wajib dipilih.");
      return;
    }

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

    const selectedEmployee = employees.find(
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

    // Saat tambah, pegawai harus aktif.
    // Saat edit, pegawai yang sama tetap boleh diedit
    // walaupun data pegawainya sudah nonaktif.
    if (
      selectedEmployee.is_active === false &&
      String(selectedEmployee.id) !==
        String(editingTechnician?.employee_id || "")
    ) {
      setError(
        "Pegawai yang dipilih sudah nonaktif. Silakan pilih pegawai yang masih aktif."
      );
      return;
    }

    // Satu pegawai hanya boleh memiliki satu record teknisi.
    const duplicate = technicians.find(
      (technician) => {
        const sameEmployee =
          String(technician.employee_id) ===
          String(form.employee_id);

        const sameTechnician =
          String(technician.id) ===
          String(editingTechnician?.id || "");

        return sameEmployee && !sameTechnician;
      }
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
        employee_id: form.employee_id,
        max_active_tickets: maxTickets,
        is_active: Boolean(form.is_active),
      };

      // --------------------------------------------------------
      // UPDATE
      // --------------------------------------------------------

      if (editingTechnician) {
        const { error: updateError } = await supabase
          .from("technicians")
          .update({
            max_active_tickets:
              payload.max_active_tickets,
            is_active:
              payload.is_active,
          })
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
            getErrorMessage(
              updateError.message,
              "Gagal memperbarui data petugas."
            )
          );

          return;
        }

        setSuccess(
          `${selectedEmployee.name} berhasil diperbarui.`
        );
      }

      // --------------------------------------------------------
      // INSERT
      // --------------------------------------------------------

      else {
        const { error: insertError } = await supabase
          .from("technicians")
          .insert([
            payload,
          ]);

        if (insertError) {
          console.error(
            "Gagal menambah petugas:",
            insertError
          );

          setError(
            getErrorMessage(
              insertError.message,
              "Gagal menambahkan petugas."
            )
          );

          return;
        }

        setSuccess(
          `${selectedEmployee.name} berhasil ditambahkan sebagai petugas.`
        );
      }

      setShowModal(false);

      resetForm();

      await Promise.all([
        fetchEmployees(),
        fetchTechnicians(),
        fetchTickets(),
      ]);
    } catch (saveError) {
      console.error(
        "ERROR SIMPAN PETUGAS:",
        saveError
      );

      setError(
        getErrorMessage(
          saveError?.message,
          "Terjadi kesalahan saat menyimpan data petugas."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // DEACTIVATE
  // ============================================================

  const handleDeactivate = async (technician) => {
    if (
      saving ||
      processingStatus
    ) {
      return;
    }

    if (!technician?.id) {
      setError("Data petugas tidak valid.");
      return;
    }

    const name =
      technician.employee?.name ||
      "Petugas";

    const activeTickets =
      technician.activeTickets || 0;

    let confirmed = false;

    if (activeTickets > 0) {
      confirmed = window.confirm(
        `${name} masih memiliki ${activeTickets} tiket aktif.\n\nPetugas akan dinonaktifkan dan tidak dapat dipilih untuk tiket baru.\n\nTiket yang sudah berjalan tetap tersimpan.\n\nLanjutkan?`
      );
    } else {
      confirmed = window.confirm(
        `Apakah Anda yakin ingin menonaktifkan ${name}?`
      );
    }

    if (!confirmed) {
      return;
    }

    clearMessages();

    setProcessingStatus(true);

    try {
      const { error: updateError } =
        await supabase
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
          getErrorMessage(
            updateError.message,
            "Gagal menonaktifkan petugas."
          )
        );

        return;
      }

      await fetchTechnicians();

      setSuccess(
        `${name} berhasil dinonaktifkan.`
      );
    } catch (statusError) {
      console.error(
        "ERROR NONAKTIFKAN PETUGAS:",
        statusError
      );

      setError(
        getErrorMessage(
          statusError?.message,
          "Terjadi kesalahan saat menonaktifkan petugas."
        )
      );
    } finally {
      setProcessingStatus(false);
    }
  };

  // ============================================================
  // ACTIVATE
  // ============================================================

  const handleActivate = async (technician) => {
    if (
      saving ||
      processingStatus
    ) {
      return;
    }

    if (!technician?.id) {
      setError("Data petugas tidak valid.");
      return;
    }

    const name =
      technician.employee?.name ||
      "Petugas";

    if (
      technician.employee?.is_active === false
    ) {
      setError(
        `${name} tidak dapat diaktifkan karena data pegawainya sudah nonaktif.`
      );
      return;
    }

    clearMessages();

    setProcessingStatus(true);

    try {
      const { error: updateError } =
        await supabase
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
          getErrorMessage(
            updateError.message,
            "Gagal mengaktifkan petugas."
          )
        );

        return;
      }

      await fetchTechnicians();

      setSuccess(
        `${name} berhasil diaktifkan kembali.`
      );
    } catch (statusError) {
      console.error(
        "ERROR AKTIFKAN PETUGAS:",
        statusError
      );

      setError(
        getErrorMessage(
          statusError?.message,
          "Terjadi kesalahan saat mengaktifkan petugas."
        )
      );
    } finally {
      setProcessingStatus(false);
    }
  };

  // ============================================================
  // NUMBER CONTROL
  // ============================================================

  const decreaseMaxTickets = () => {
    setForm((previous) => ({
      ...previous,
      max_active_tickets: Math.max(
        1,
        Number(previous.max_active_tickets || 1) - 1
      ),
    }));
  };

  const increaseMaxTickets = () => {
    setForm((previous) => ({
      ...previous,
      max_active_tickets: Math.min(
        100,
        Number(previous.max_active_tickets || 1) + 1
      ),
    }));
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="bsp-petugas-page">

      <style>{`
        .bsp-petugas-page {
          --petugas-navy: #0f2747;
          --petugas-blue: #1769aa;
          --petugas-blue-soft: #edf5fc;
          --petugas-ink: #172b3d;
          --petugas-muted: #68798a;
          --petugas-border: #dce4ec;
          --petugas-bg: #f5f7fa;
          --petugas-white: #ffffff;
          --petugas-green: #16794a;
          --petugas-green-bg: #eaf7f0;
          --petugas-red: #b42318;
          --petugas-red-bg: #fff0ee;
          --petugas-orange: #b54708;
          --petugas-orange-bg: #fff4e8;

          width: 100%;
          min-width: 0;
          color: var(--petugas-ink);
        }

        .bsp-petugas-page *,
        .bsp-petugas-page *::before,
        .bsp-petugas-page *::after {
          box-sizing: border-box;
        }

        .petugas-page-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 24px;
        }

        .petugas-eyebrow {
          margin-bottom: 8px;
          color: var(--petugas-blue);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .12em;
          text-transform: uppercase;
        }

        .petugas-page-header h1 {
          margin: 0;
          color: var(--petugas-navy);
          font-size: clamp(25px, 3vw, 32px);
          line-height: 1.2;
          letter-spacing: -.02em;
        }

        .petugas-page-header p {
          max-width: 720px;
          margin: 8px 0 0;
          color: var(--petugas-muted);
          font-size: 14px;
          line-height: 1.65;
        }

        .petugas-primary-button {
          min-height: 42px;
          padding: 0 17px;
          border: 1px solid var(--petugas-blue);
          border-radius: 8px;
          background: var(--petugas-blue);
          color: #fff;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: .18s ease;
          white-space: nowrap;
        }

        .petugas-primary-button:hover:not(:disabled) {
          background: #12578f;
          border-color: #12578f;
        }

        .petugas-primary-button:disabled,
        .petugas-secondary-button:disabled,
        .petugas-action-button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .petugas-alert {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 18px;
          padding: 13px 15px;
          border: 1px solid;
          border-radius: 9px;
          font-size: 13px;
        }

        .petugas-alert.success {
          border-color: #b9dfc9;
          background: var(--petugas-green-bg);
          color: #155d3b;
        }

        .petugas-alert.error {
          border-color: #f0c4bf;
          background: var(--petugas-red-bg);
          color: #8f2119;
        }

        .petugas-alert-icon {
          width: 20px;
          flex: 0 0 20px;
          font-weight: 800;
        }

        .petugas-alert-content {
          flex: 1;
          min-width: 0;
        }

        .petugas-alert-content strong {
          display: block;
          margin-bottom: 2px;
          font-size: 13px;
        }

        .petugas-alert-content span {
          line-height: 1.5;
        }

        .petugas-alert-close {
          border: 0;
          background: transparent;
          color: currentColor;
          font-size: 20px;
          line-height: 1;
          cursor: pointer;
          padding: 0 2px;
        }

        .petugas-stat-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 18px;
        }

        .petugas-stat-card {
          min-height: 118px;
          padding: 18px;
          border: 1px solid var(--petugas-border);
          border-radius: 10px;
          background: var(--petugas-white);
          box-shadow: 0 2px 8px rgba(15, 39, 71, .035);
        }

        .petugas-stat-label {
          color: var(--petugas-muted);
          font-size: 12px;
          font-weight: 650;
        }

        .petugas-stat-value {
          display: block;
          margin-top: 7px;
          color: var(--petugas-navy);
          font-size: 27px;
          line-height: 1;
          font-weight: 800;
        }

        .petugas-stat-meta {
          display: block;
          margin-top: 8px;
          color: #7a8997;
          font-size: 11px;
        }

        .petugas-main-card {
          overflow: hidden;
          border: 1px solid var(--petugas-border);
          border-radius: 10px;
          background: var(--petugas-white);
          box-shadow: 0 2px 8px rgba(15, 39, 71, .035);
        }

        .petugas-card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: 19px 20px;
          border-bottom: 1px solid var(--petugas-border);
        }

        .petugas-card-title h2 {
          margin: 0;
          color: var(--petugas-navy);
          font-size: 16px;
        }

        .petugas-card-title p {
          margin: 5px 0 0;
          color: var(--petugas-muted);
          font-size: 12px;
        }

        .petugas-search {
          display: flex;
          align-items: center;
          width: min(390px, 100%);
          min-height: 40px;
          border: 1px solid var(--petugas-border);
          border-radius: 8px;
          background: #fff;
        }

        .petugas-search-icon {
          width: 42px;
          text-align: center;
          color: #82909d;
          font-size: 14px;
        }

        .petugas-search input {
          width: 100%;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--petugas-ink);
          font-size: 13px;
        }

        .petugas-search input::placeholder {
          color: #9aa7b3;
        }

        .petugas-search-clear {
          margin-right: 6px;
          border: 0;
          background: transparent;
          color: #81909d;
          font-size: 18px;
          cursor: pointer;
        }

        .petugas-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .petugas-table {
          width: 100%;
          min-width: 1000px;
          border-collapse: collapse;
        }

        .petugas-table th {
          padding: 12px 16px;
          border-bottom: 1px solid var(--petugas-border);
          background: #f8fafc;
          color: #647587;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .06em;
          text-align: left;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .petugas-table td {
          padding: 14px 16px;
          border-bottom: 1px solid #edf1f5;
          color: #34485a;
          font-size: 12px;
          vertical-align: middle;
        }

        .petugas-table tbody tr:hover {
          background: #fbfcfe;
        }

        .petugas-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .petugas-profile {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 190px;
        }

        .petugas-avatar {
          display: grid;
          width: 36px;
          height: 36px;
          flex: 0 0 36px;
          place-items: center;
          border: 1px solid #d5e3ef;
          border-radius: 9px;
          background: var(--petugas-blue-soft);
          color: var(--petugas-blue);
          font-size: 13px;
          font-weight: 800;
        }

        .petugas-profile-copy strong {
          display: block;
          color: var(--petugas-ink);
          font-size: 12px;
        }

        .petugas-profile-copy span {
          display: block;
          margin-top: 3px;
          color: #84919e;
          font-size: 10px;
        }

        .petugas-department {
          display: inline-block;
          max-width: 180px;
          padding: 5px 8px;
          border: 1px solid #e0e7ee;
          border-radius: 6px;
          background: #f8fafc;
          color: #526476;
          font-size: 10px;
          line-height: 1.35;
        }

        .petugas-capacity {
          display: flex;
          align-items: center;
          gap: 8px;
          white-space: nowrap;
        }

        .petugas-capacity-value {
          min-width: 50px;
          padding: 5px 7px;
          border-radius: 6px;
          background: var(--petugas-blue-soft);
          color: var(--petugas-blue);
          font-size: 11px;
          font-weight: 800;
          text-align: center;
        }

        .petugas-capacity-value.full {
          background: var(--petugas-orange-bg);
          color: var(--petugas-orange);
        }

        .petugas-capacity-value.over {
          background: var(--petugas-red-bg);
          color: var(--petugas-red);
        }

        .petugas-capacity-label {
          color: #82909d;
          font-size: 10px;
        }

        .petugas-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 8px;
          border-radius: 6px;
          font-size: 10px;
          font-weight: 750;
          white-space: nowrap;
        }

        .petugas-status.active {
          background: var(--petugas-green-bg);
          color: var(--petugas-green);
        }

        .petugas-status.inactive {
          background: #f1f3f5;
          color: #707d88;
        }

        .petugas-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: currentColor;
        }

        .petugas-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .petugas-action-button {
          width: 32px;
          height: 32px;
          border: 1px solid var(--petugas-border);
          border-radius: 7px;
          background: #fff;
          color: #526577;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
          transition: .16s ease;
        }

        .petugas-action-button:hover:not(:disabled) {
          border-color: #b8c8d7;
          background: #f6f9fc;
        }

        .petugas-action-button.activate {
          color: var(--petugas-green);
        }

        .petugas-action-button.deactivate {
          color: var(--petugas-orange);
        }

        .petugas-loading,
        .petugas-empty {
          padding: 58px 20px;
          text-align: center;
        }

        .petugas-loading-line {
          width: 34px;
          height: 34px;
          margin: 0 auto 14px;
          border: 3px solid #dbe6ef;
          border-top-color: var(--petugas-blue);
          border-radius: 50%;
          animation: petugas-spin .8s linear infinite;
        }

        @keyframes petugas-spin {
          to {
            transform: rotate(360deg);
          }
        }

        .petugas-loading strong,
        .petugas-empty strong {
          display: block;
          color: var(--petugas-navy);
          font-size: 14px;
        }

        .petugas-loading p,
        .petugas-empty p {
          margin: 7px auto 0;
          max-width: 430px;
          color: var(--petugas-muted);
          font-size: 12px;
          line-height: 1.55;
        }

        .petugas-empty-mark {
          display: grid;
          width: 48px;
          height: 48px;
          margin: 0 auto 14px;
          place-items: center;
          border: 1px solid #dbe5ed;
          border-radius: 10px;
          background: #f7f9fb;
          color: #7890a3;
          font-size: 19px;
          font-weight: 800;
        }

        .petugas-footer {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          margin-top: 13px;
          color: #778796;
          font-size: 11px;
        }

        .petugas-footer strong {
          color: #516577;
        }

        .petugas-modal-backdrop {
          position: fixed;
          z-index: 1000;
          inset: 0;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgba(8, 25, 43, .46);
        }

        .petugas-modal {
          width: min(620px, 100%);
          max-height: calc(100vh - 40px);
          overflow-y: auto;
          border: 1px solid #dce4ec;
          border-radius: 12px;
          background: #fff;
          box-shadow: 0 24px 70px rgba(9, 31, 53, .22);
        }

        .petugas-modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: 19px 21px;
          border-bottom: 1px solid var(--petugas-border);
        }

        .petugas-modal-header h2 {
          margin: 0;
          color: var(--petugas-navy);
          font-size: 18px;
        }

        .petugas-modal-header p {
          margin: 5px 0 0;
          color: var(--petugas-muted);
          font-size: 12px;
        }

        .petugas-modal-close {
          width: 34px;
          height: 34px;
          border: 1px solid var(--petugas-border);
          border-radius: 7px;
          background: #fff;
          color: #617383;
          font-size: 19px;
          cursor: pointer;
        }

        .petugas-modal-body {
          padding: 21px;
        }

        .petugas-form-group {
          margin-bottom: 18px;
        }

        .petugas-form-group:last-child {
          margin-bottom: 0;
        }

        .petugas-form-group label {
          display: block;
          margin-bottom: 7px;
          color: #33485a;
          font-size: 12px;
          font-weight: 750;
        }

        .petugas-form-group label span {
          color: var(--petugas-red);
        }

        .petugas-form-group select,
        .petugas-form-group input {
          width: 100%;
          min-height: 42px;
          padding: 0 12px;
          border: 1px solid #ccd8e2;
          border-radius: 8px;
          outline: 0;
          background: #fff;
          color: var(--petugas-ink);
          font-size: 13px;
        }

        .petugas-form-group select:focus,
        .petugas-form-group input:focus {
          border-color: #6fa5cf;
          box-shadow: 0 0 0 3px rgba(23, 105, 170, .09);
        }

        .petugas-form-help {
          display: block;
          margin-top: 6px;
          color: #7a8997;
          font-size: 11px;
          line-height: 1.5;
        }

        .petugas-selected-employee {
          display: flex;
          align-items: center;
          gap: 11px;
          margin-bottom: 18px;
          padding: 12px;
          border: 1px solid #dce5ed;
          border-radius: 8px;
          background: #f8fafc;
        }

        .petugas-selected-avatar {
          display: grid;
          width: 38px;
          height: 38px;
          flex: 0 0 38px;
          place-items: center;
          border-radius: 9px;
          background: var(--petugas-blue-soft);
          color: var(--petugas-blue);
          font-weight: 800;
        }

        .petugas-selected-copy small,
        .petugas-selected-copy span {
          display: block;
          color: #7b8b99;
          font-size: 10px;
        }

        .petugas-selected-copy strong {
          display: block;
          margin: 2px 0;
          color: var(--petugas-navy);
          font-size: 13px;
        }

        .petugas-number-control {
          display: grid;
          grid-template-columns: 42px 1fr 42px;
          gap: 7px;
        }

        .petugas-number-control button {
          min-height: 42px;
          border: 1px solid #ccd8e2;
          border-radius: 8px;
          background: #f8fafc;
          color: #455a6d;
          font-size: 18px;
          cursor: pointer;
        }

        .petugas-number-control button:hover:not(:disabled) {
          background: #eef4f8;
        }

        .petugas-number-control input {
          text-align: center;
          font-weight: 750;
        }

        .petugas-status-selector {
          display: flex;
          gap: 8px;
        }

        .petugas-status-option {
          flex: 1;
          min-height: 42px;
          border: 1px solid #ccd8e2;
          border-radius: 8px;
          background: #fff;
          color: #607282;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .petugas-status-option.selected-active {
          border-color: #a9d8bf;
          background: var(--petugas-green-bg);
          color: var(--petugas-green);
        }

        .petugas-status-option.selected-inactive {
          border-color: #d2d8de;
          background: #f1f3f5;
          color: #697681;
        }

        .petugas-modal-info {
          margin-top: 18px;
          padding: 12px 13px;
          border: 1px solid #dbe6ef;
          border-radius: 8px;
          background: #f7fafc;
          color: #607383;
          font-size: 11px;
          line-height: 1.6;
        }

        .petugas-modal-error {
          margin-top: 17px;
          padding: 11px 12px;
          border: 1px solid #efc5c0;
          border-radius: 8px;
          background: var(--petugas-red-bg);
          color: #8f2119;
          font-size: 12px;
          line-height: 1.5;
        }

        .petugas-modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          margin-top: 21px;
          padding-top: 17px;
          border-top: 1px solid var(--petugas-border);
        }

        .petugas-secondary-button {
          min-height: 40px;
          padding: 0 15px;
          border: 1px solid #ccd8e2;
          border-radius: 8px;
          background: #fff;
          color: #526577;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .petugas-secondary-button:hover:not(:disabled) {
          background: #f7f9fb;
        }

        .petugas-save-button {
          min-height: 40px;
          padding: 0 16px;
          border: 1px solid var(--petugas-blue);
          border-radius: 8px;
          background: var(--petugas-blue);
          color: #fff;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
        }

        .petugas-save-button:hover:not(:disabled) {
          background: #12578f;
        }

        @media (max-width: 1100px) {
          .petugas-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .petugas-page-header,
          .petugas-card-header {
            align-items: stretch;
            flex-direction: column;
          }

          .petugas-primary-button {
            width: 100%;
          }

          .petugas-search {
            width: 100%;
          }

          .petugas-footer {
            flex-direction: column;
          }
        }

        @media (max-width: 520px) {
          .petugas-stat-grid {
            grid-template-columns: 1fr;
          }

          .petugas-modal-backdrop {
            padding: 10px;
          }

          .petugas-modal {
            max-height: calc(100vh - 20px);
          }

          .petugas-modal-body {
            padding: 16px;
          }

          .petugas-status-selector {
            flex-direction: column;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .petugas-loading-line {
            animation: none;
          }

          .petugas-primary-button,
          .petugas-action-button {
            transition: none;
          }
        }
      `}</style>

      {/* ========================================================
          HEADER
      ======================================================== */}

      <header className="petugas-page-header">
        <div>
          <div className="petugas-eyebrow">
            DATA PEGAWAI
          </div>

          <h1>
            Petugas
          </h1>

          <p>
            Kelola pegawai yang ditugaskan sebagai
            teknisi IT Helpdesk, termasuk status
            ketersediaan dan kapasitas tiket aktif.
          </p>
        </div>

        <button
          type="button"
          className="petugas-primary-button"
          onClick={openAddModal}
          disabled={
            loading ||
            saving ||
            processingStatus
          }
        >
          Tambah Petugas
        </button>
      </header>

      {/* ========================================================
          ALERT
      ======================================================== */}

      {success && (
        <div className="petugas-alert success">
          <div className="petugas-alert-icon">
            ✓
          </div>

          <div className="petugas-alert-content">
            <strong>
              Berhasil
            </strong>

            <span>
              {success}
            </span>
          </div>

          <button
            type="button"
            className="petugas-alert-close"
            onClick={() => setSuccess("")}
            aria-label="Tutup pesan"
          >
            ×
          </button>
        </div>
      )}

      {error && !showModal && (
        <div className="petugas-alert error">
          <div className="petugas-alert-icon">
            !
          </div>

          <div className="petugas-alert-content">
            <strong>
              Terjadi kesalahan
            </strong>

            <span>
              {error}
            </span>
          </div>

          <button
            type="button"
            className="petugas-alert-close"
            onClick={() => setError("")}
            aria-label="Tutup pesan"
          >
            ×
          </button>
        </div>
      )}

      {/* ========================================================
          STATISTICS
      ======================================================== */}

      <section className="petugas-stat-grid">
        <div className="petugas-stat-card">
          <span className="petugas-stat-label">
            Total Petugas
          </span>

          <strong className="petugas-stat-value">
            {statistics.total}
          </strong>

          <span className="petugas-stat-meta">
            Petugas terdaftar
          </span>
        </div>

        <div className="petugas-stat-card">
          <span className="petugas-stat-label">
            Petugas Aktif
          </span>

          <strong className="petugas-stat-value">
            {statistics.active}
          </strong>

          <span className="petugas-stat-meta">
            Dapat menerima tiket baru
          </span>
        </div>

        <div className="petugas-stat-card">
          <span className="petugas-stat-label">
            Tiket Aktif
          </span>

          <strong className="petugas-stat-value">
            {statistics.activeTicketTotal}
          </strong>

          <span className="petugas-stat-meta">
            Dari {statistics.capacityTotal} kapasitas
          </span>
        </div>

        <div className="petugas-stat-card">
          <span className="petugas-stat-label">
            Kapasitas Tersedia
          </span>

          <strong className="petugas-stat-value">
            {statistics.availableCapacity}
          </strong>

          <span className="petugas-stat-meta">
            {statistics.fullTechnicians} petugas mencapai batas
          </span>
        </div>
      </section>

      {/* ========================================================
          MAIN TABLE
      ======================================================== */}

      <section className="petugas-main-card">

        <div className="petugas-card-header">
          <div className="petugas-card-title">
            <h2>
              Daftar Petugas
            </h2>

            <p>
              Status dan kapasitas teknisi Helpdesk
              dikelola dari halaman ini.
            </p>
          </div>

          <div className="petugas-search">
            <span className="petugas-search-icon">
              ⌕
            </span>

            <input
              type="text"
              placeholder="Cari nama, badge, jabatan, department..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            {search && (
              <button
                type="button"
                className="petugas-search-clear"
                onClick={() => setSearch("")}
                aria-label="Hapus pencarian"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="petugas-loading">
            <div className="petugas-loading-line"></div>

            <strong>
              Memuat data petugas
            </strong>

            <p>
              Mengambil data pegawai, petugas,
              dan tiket dari sistem.
            </p>
          </div>
        ) : filteredTechnicians.length === 0 ? (
          <div className="petugas-empty">
            <div className="petugas-empty-mark">
              —
            </div>

            <strong>
              {search
                ? "Petugas tidak ditemukan"
                : "Belum ada petugas"}
            </strong>

            <p>
              {search
                ? "Coba gunakan kata kunci pencarian yang berbeda."
                : "Tambahkan pegawai sebagai petugas teknisi untuk mulai menggunakan sistem Helpdesk."}
            </p>

            {!search && (
              <button
                type="button"
                className="petugas-primary-button"
                style={{
                  marginTop: "16px",
                }}
                onClick={openAddModal}
              >
                Tambah Petugas
              </button>
            )}
          </div>
        ) : (
          <div className="petugas-table-wrap">
            <table className="petugas-table">
              <thead>
                <tr>
                  <th>
                    Petugas
                  </th>

                  <th>
                    Jabatan
                  </th>

                  <th>
                    Department
                  </th>

                  <th>
                    Tiket Aktif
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
                {filteredTechnicians.map(
                  (technician) => {
                    const employee =
                      technician.employee;

                    const capacityClass =
                      technician.isOverCapacity
                        ? "over"
                        : technician.isAtCapacity
                        ? "full"
                        : "";

                    return (
                      <tr
                        key={
                          technician.id
                        }
                      >
                        <td>
                          <div className="petugas-profile">
                            <div className="petugas-avatar">
                              {(
                                employee?.name ||
                                "?"
                              )
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <div className="petugas-profile-copy">
                              <strong>
                                {employee?.name ||
                                  "Pegawai tidak ditemukan"}
                              </strong>

                              <span>
                                {employee?.badge ||
                                  "-"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          {employee?.jabatan ||
                            "-"}
                        </td>

                        <td>
                          <span className="petugas-department">
                            {employee?.department ||
                              "-"}
                          </span>
                        </td>

                        <td>
                          <div className="petugas-capacity">
                            <span
                              className={`petugas-capacity-value ${capacityClass}`}
                            >
                              {technician.activeTickets}/
                              {technician.maxTickets}
                            </span>

                            <span className="petugas-capacity-label">
                              aktif
                            </span>
                          </div>
                        </td>

                        <td>
                          <span
                            className={`petugas-status ${
                              technician.is_active
                                ? "active"
                                : "inactive"
                            }`}
                          >
                            <span className="petugas-status-dot"></span>

                            {technician.is_active
                              ? "Aktif"
                              : "Nonaktif"}
                          </span>
                        </td>

                        <td>
                          <div className="petugas-actions">

                            <button
                              type="button"
                              className="petugas-action-button"
                              onClick={() =>
                                openEditModal(
                                  technician
                                )
                              }
                              disabled={
                                saving ||
                                processingStatus
                              }
                              title="Edit petugas"
                              aria-label="Edit petugas"
                            >
                              Edit
                            </button>

                            {technician.is_active ? (
                              <button
                                type="button"
                                className="petugas-action-button deactivate"
                                onClick={() =>
                                  handleDeactivate(
                                    technician
                                  )
                                }
                                disabled={
                                  saving ||
                                  processingStatus
                                }
                                title="Nonaktifkan petugas"
                                aria-label="Nonaktifkan petugas"
                              >
                                Nonaktif
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="petugas-action-button activate"
                                onClick={() =>
                                  handleActivate(
                                    technician
                                  )
                                }
                                disabled={
                                  saving ||
                                  processingStatus
                                }
                                title="Aktifkan petugas"
                                aria-label="Aktifkan petugas"
                              >
                                Aktifkan
                              </button>
                            )}

                          </div>
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ========================================================
          FOOTER INFO
      ======================================================== */}

      <div className="petugas-footer">
        <span>
          Menampilkan{" "}
          <strong>
            {filteredTechnicians.length}
          </strong>{" "}
          dari{" "}
          <strong>
            {technicianRows.length}
          </strong>{" "}
          petugas
        </span>

        <span>
          {statistics.inactive} petugas nonaktif
        </span>
      </div>

      {/* ========================================================
          MODAL
      ======================================================== */}

      {showModal && (
        <div
          className="petugas-modal-backdrop"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              closeModal();
            }
          }}
        >
          <div
            className="petugas-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="petugas-modal-title"
          >

            <div className="petugas-modal-header">
              <div>
                <h2 id="petugas-modal-title">
                  {editingTechnician
                    ? "Edit Petugas"
                    : "Tambah Petugas"}
                </h2>

                <p>
                  {editingTechnician
                    ? "Perbarui status atau kapasitas petugas."
                    : "Tambahkan pegawai aktif sebagai petugas IT Helpdesk."}
                </p>
              </div>

              <button
                type="button"
                className="petugas-modal-close"
                onClick={closeModal}
                disabled={
                  saving ||
                  processingStatus
                }
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            <form
              className="petugas-modal-body"
              onSubmit={handleSubmit}
            >

              {/* PEGAWAI */}

              {!editingTechnician ? (
                <div className="petugas-form-group">
                  <label htmlFor="petugas-employee">
                    Pegawai <span>*</span>
                  </label>

                  <select
                    id="petugas-employee"
                    name="employee_id"
                    value={
                      form.employee_id
                    }
                    onChange={
                      handleFormChange
                    }
                    disabled={
                      saving ||
                      processingStatus
                    }
                  >
                    <option value="">
                      Pilih pegawai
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

                  <small className="petugas-form-help">
                    Hanya pegawai yang masih aktif
                    dan belum terdaftar sebagai petugas
                    yang ditampilkan.
                  </small>

                  {availableEmployees.length ===
                    0 && (
                    <small className="petugas-form-help">
                      Tidak ada pegawai aktif yang
                      tersedia untuk ditambahkan.
                    </small>
                  )}
                </div>
              ) : (
                <div className="petugas-selected-employee">
                  <div className="petugas-selected-avatar">
                    {(
                      editingTechnician.employee
                        ?.name ||
                      "?"
                    )
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="petugas-selected-copy">
                    <small>
                      Petugas
                    </small>

                    <strong>
                      {editingTechnician.employee
                        ?.name ||
                        employeeMap[
                          editingTechnician.employee_id
                        ]?.name ||
                        "Pegawai tidak ditemukan"}
                    </strong>

                    <span>
                      {editingTechnician.employee
                        ?.badge ||
                        employeeMap[
                          editingTechnician.employee_id
                        ]?.badge ||
                        "-"}
                    </span>
                  </div>
                </div>
              )}

              {/* MAX TICKET */}

              <div className="petugas-form-group">
                <label htmlFor="petugas-max-ticket">
                  Maksimal Tiket Aktif <span>*</span>
                </label>

                <div className="petugas-number-control">
                  <button
                    type="button"
                    onClick={
                      decreaseMaxTickets
                    }
                    disabled={
                      saving ||
                      processingStatus
                    }
                    aria-label="Kurangi maksimal tiket"
                  >
                    −
                  </button>

                  <input
                    id="petugas-max-ticket"
                    type="number"
                    name="max_active_tickets"
                    min="1"
                    max="100"
                    value={
                      form.max_active_tickets
                    }
                    onChange={
                      handleFormChange
                    }
                    disabled={
                      saving ||
                      processingStatus
                    }
                  />

                  <button
                    type="button"
                    onClick={
                      increaseMaxTickets
                    }
                    disabled={
                      saving ||
                      processingStatus
                    }
                    aria-label="Tambah maksimal tiket"
                  >
                    +
                  </button>
                </div>

                <small className="petugas-form-help">
                  Maksimal 100 tiket aktif per petugas.
                  Jumlah tiket aktif dihitung dari status
                  Pending, Open, Assigned, dan Progress.
                </small>
              </div>

              {/* STATUS */}

              <div className="petugas-form-group">
                <label>
                  Status Petugas
                </label>

                <div className="petugas-status-selector">
                  <button
                    type="button"
                    className={`petugas-status-option ${
                      form.is_active
                        ? "selected-active"
                        : ""
                    }`}
                    onClick={() =>
                      setForm((previous) => ({
                        ...previous,
                        is_active: true,
                      }))
                    }
                    disabled={
                      saving ||
                      processingStatus
                    }
                  >
                    Aktif
                  </button>

                  <button
                    type="button"
                    className={`petugas-status-option ${
                      !form.is_active
                        ? "selected-inactive"
                        : ""
                    }`}
                    onClick={() =>
                      setForm((previous) => ({
                        ...previous,
                        is_active: false,
                      }))
                    }
                    disabled={
                      saving ||
                      processingStatus
                    }
                  >
                    Nonaktif
                  </button>
                </div>

                <small className="petugas-form-help">
                  Petugas nonaktif tidak dapat dipilih
                  untuk penugasan tiket baru.
                </small>
              </div>

              {/* MODAL ERROR */}

              {error && (
                <div className="petugas-modal-error">
                  {error}
                </div>
              )}

              {/* INFO */}

              <div className="petugas-modal-info">
                Perubahan status petugas tidak menghapus
                data dari database. Hal ini menjaga histori
                tiket lama yang masih memiliki hubungan
                dengan petugas tersebut.
              </div>

              {/* FOOTER */}

              <div className="petugas-modal-footer">
                <button
                  type="button"
                  className="petugas-secondary-button"
                  onClick={closeModal}
                  disabled={
                    saving ||
                    processingStatus
                  }
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="petugas-save-button"
                  disabled={
                    saving ||
                    processingStatus ||
                    !form.employee_id
                  }
                >
                  {saving
                    ? "Menyimpan..."
                    : editingTechnician
                    ? "Simpan Perubahan"
                    : "Tambah Petugas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Petugas;