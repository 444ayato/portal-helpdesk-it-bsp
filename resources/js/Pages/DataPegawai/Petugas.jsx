import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, apiPut } from "@/Services/api";
import { useToast } from "@/Components/Toast";

const ACTIVE_STATUSES = ["Pending", "Open", "Assigned", "Progress"];

const EMPTY_FORM = {
  employee_id: "",
  max_active_tickets: 5,
  is_active: true,
};

function unwrapData(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.data?.data)) return result.data.data;
  return [];
}

function Petugas() {
  const toast = useToast();

  const [employees, setEmployees] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [tickets, setTickets] = useState([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processingStatus, setProcessingStatus] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingTechnician, setEditingTechnician] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [formError, setFormError] = useState("");

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);

    try {
      const [employeeResult, technicianResult] = await Promise.all([
        apiGet("employees"),
        apiGet("technicians"),
      ]);

      setEmployees(unwrapData(employeeResult));
      setTechnicians(unwrapData(technicianResult));

      // Endpoint tiket belum tersedia pada routes/api.php.
      // Statistik tiket akan bernilai 0 sampai endpoint tersedia.
      setTickets([]);
    } catch (err) {
      console.error("Gagal memuat data petugas:", err);

      toast.error({
        title: "Gagal memuat data",
        message:
          err?.message ||
          "Periksa koneksi API Laravel dan pastikan endpoint pegawai serta petugas tersedia.",
      });

      setEmployees([]);
      setTechnicians([]);
      setTickets([]);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const employeeMap = useMemo(() => {
    const map = {};

    employees.forEach((employee) => {
      map[String(employee.id)] = employee;
    });

    return map;
  }, [employees]);

  const technicianRows = useMemo(() => {
    return technicians.map((technician) => {
      const employee =
        technician.employee ||
        technician.employees ||
        employeeMap[String(technician.employee_id)] ||
        null;

      const activeTickets = tickets.filter(
        (ticket) =>
          String(ticket.technician_id) === String(technician.id) &&
          ACTIVE_STATUSES.includes(ticket.status)
      ).length;

      const parsedCapacity = Number(technician.max_active_tickets);

      const maxTickets =
        Number.isInteger(parsedCapacity) && parsedCapacity >= 1
          ? parsedCapacity
          : 5;

      return {
        ...technician,
        employee,
        activeTickets,
        maxTickets,
        isAtCapacity: activeTickets >= maxTickets,
        isOverCapacity: activeTickets > maxTickets,
      };
    });
  }, [technicians, tickets, employeeMap]);

  const filteredTechnicians = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return technicianRows;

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

  const statistics = useMemo(() => {
    const total = technicianRows.length;

    const active = technicianRows.filter(
      (item) => item.is_active !== false
    ).length;

    const inactive = total - active;

    const activeTicketTotal = technicianRows.reduce(
      (sum, item) => sum + item.activeTickets,
      0
    );

    const capacityTotal = technicianRows.reduce(
      (sum, item) => sum + item.maxTickets,
      0
    );

    const fullTechnicians = technicianRows.filter(
      (item) =>
        item.is_active !== false &&
        item.activeTickets >= item.maxTickets
    ).length;

    return {
      total,
      active,
      inactive,
      activeTicketTotal,
      capacityTotal,
      availableCapacity: Math.max(capacityTotal - activeTicketTotal, 0),
      fullTechnicians,
    };
  }, [technicianRows]);

  const availableEmployees = useMemo(() => {
    const registeredIds = new Set(
      technicians.map((item) => String(item.employee_id))
    );

    return employees.filter(
      (employee) =>
        !registeredIds.has(String(employee.id)) &&
        employee.is_active !== false
    );
  }, [employees, technicians]);

  const selectedEmployee = useMemo(() => {
    if (!form.employee_id) return null;
    return employeeMap[String(form.employee_id)] || null;
  }, [form.employee_id, employeeMap]);

  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
    setEditingTechnician(null);
    setFormError("");
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (technician) => {
    setEditingTechnician(technician);

    setForm({
      employee_id: technician.employee_id || "",
      max_active_tickets: technician.max_active_tickets || 5,
      is_active: technician.is_active !== false,
    });

    setFormError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving || processingStatus) return;

    setShowModal(false);
    resetForm();
  };

  const handleFormChange = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!editingTechnician && !form.employee_id) {
      setFormError("Pegawai wajib dipilih.");
      return;
    }

    const maxTickets = Number(form.max_active_tickets);

    if (
      !Number.isInteger(maxTickets) ||
      maxTickets < 1 ||
      maxTickets > 100
    ) {
      setFormError("Maksimal tiket aktif harus antara 1 sampai 100.");
      return;
    }

    if (!editingTechnician && !selectedEmployee) {
      setFormError("Pegawai yang dipilih tidak ditemukan.");
      return;
    }

    const duplicate = technicians.find(
      (technician) =>
        String(technician.employee_id) === String(form.employee_id) &&
        String(technician.id) !== String(editingTechnician?.id || "")
    );

    if (!editingTechnician && duplicate) {
      setFormError("Pegawai tersebut sudah terdaftar sebagai petugas.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        employee_id: form.employee_id,
        max_active_tickets: maxTickets,
        is_active: Boolean(form.is_active),
      };

      if (editingTechnician) {
        await apiPut(`technicians/${editingTechnician.id}`, {
          max_active_tickets: payload.max_active_tickets,
          is_active: payload.is_active,
        });

        setShowModal(false);
        resetForm();

        toast.success({
          title: "Berhasil diperbarui",
          message: "Data petugas berhasil diperbarui.",
        });
      } else {
        await apiPost("technicians", payload);

        setShowModal(false);
        resetForm();

        toast.success({
          title: "Petugas ditambahkan",
          message: "Petugas baru berhasil ditambahkan.",
        });
      }

      await loadData(false);
    } catch (err) {
      console.error("Gagal menyimpan petugas:", err);

      const message =
        err?.message ||
        "Gagal menyimpan data petugas. Periksa konfigurasi controller Laravel.";

      setFormError(message);

      toast.error({
        title: "Gagal menyimpan data",
        message,
      });
    } finally {
      setSaving(false);
    }
  };

  const changeTechnicianStatus = async (technician, isActive) => {
    if (saving || processingStatus) return;

    const name = technician.employee?.name || "Petugas";

    if (
      isActive &&
      technician.employee?.is_active === false
    ) {
      toast.warning({
        title: "Pegawai nonaktif",
        message: `${name} tidak dapat diaktifkan karena data pegawainya sedang nonaktif.`,
      });
      return;
    }

    const message = isActive
      ? `Aktifkan kembali ${name}?`
      : `Nonaktifkan ${name}? Tiket yang sudah berjalan tetap tersimpan.`;

    if (!window.confirm(message)) return;

    setProcessingStatus(true);

    try {
      await apiPut(`technicians/${technician.id}`, {
        is_active: isActive,
      });

      toast.success({
        title: isActive ? "Petugas diaktifkan" : "Petugas dinonaktifkan",
        message: isActive
          ? `${name} berhasil diaktifkan kembali.`
          : `${name} berhasil dinonaktifkan.`,
      });

      await loadData(false);
    } catch (err) {
      console.error("Gagal mengubah status petugas:", err);

      toast.error({
        title: "Gagal mengubah status",
        message:
          err?.message ||
          "Gagal mengubah status petugas. Periksa controller Laravel.",
      });
    } finally {
      setProcessingStatus(false);
    }
  };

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

  const getInitial = (name) => {
    return name ? String(name).charAt(0).toUpperCase() : "?";
  };

  return (
    <div className="bsp-petugas-page">
      <style>{`
        .bsp-petugas-page {
          --navy: #0f2747;
          --blue: #1769aa;
          --blue-soft: #edf5fc;
          --ink: #172b3d;
          --muted: #68798a;
          --border: #dce4ec;
          --green: #16794a;
          --green-bg: #eaf7f0;
          --red: #b42318;
          --red-bg: #fff0ee;
          --orange: #b54708;
          --orange-bg: #fff4e8;
          width: 100%;
          min-width: 0;
          color: var(--ink);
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
          gap: 20px;
          margin-bottom: 24px;
        }

        .petugas-eyebrow {
          margin-bottom: 8px;
          color: var(--blue);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .12em;
          text-transform: uppercase;
        }

        .petugas-page-header h1 {
          margin: 0;
          color: var(--navy);
          font-size: clamp(25px, 3vw, 32px);
          line-height: 1.2;
        }

        .petugas-page-header p {
          max-width: 650px;
          margin: 8px 0 0;
          color: var(--muted);
          font-size: 14px;
          line-height: 1.65;
        }

        .petugas-primary-button,
        .petugas-secondary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          min-height: 40px;
          padding: 9px 15px;
          border: 1px solid var(--blue);
          border-radius: 8px;
          background: var(--blue);
          color: white;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: background .18s ease, transform .18s ease;
        }

        .petugas-primary-button:hover:not(:disabled) {
          background: #10588f;
          transform: translateY(-1px);
        }

        .petugas-secondary-button {
          border-color: var(--border);
          background: white;
          color: var(--ink);
        }

        .petugas-secondary-button:hover:not(:disabled) {
          background: #f5f8fb;
        }

        .bsp-petugas-page button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .petugas-stat-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 18px;
        }

        .petugas-stat-card {
          position: relative;
          overflow: hidden;
          min-height: 112px;
          padding: 17px;
          border: 1px solid var(--border);
          border-radius: 10px;
          background: white;
          box-shadow: 0 2px 8px #0f274708;
        }

        .petugas-stat-card::after {
          position: absolute;
          right: -18px;
          bottom: -28px;
          width: 78px;
          height: 78px;
          border-radius: 50%;
          background: var(--blue-soft);
          content: "";
        }

        .petugas-stat-label {
          position: relative;
          z-index: 1;
          color: var(--muted);
          font-size: 12px;
        }

        .petugas-stat-value {
          position: relative;
          z-index: 1;
          display: block;
          margin-top: 8px;
          color: var(--navy);
          font-size: 27px;
          font-weight: 800;
        }

        .petugas-stat-meta {
          position: relative;
          z-index: 1;
          display: block;
          margin-top: 7px;
          color: #7a8997;
          font-size: 11px;
        }

        .petugas-panel {
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 10px;
          background: white;
        }

        .petugas-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 17px;
          border-bottom: 1px solid var(--border);
        }

        .petugas-panel-header h2 {
          margin: 0;
          color: var(--navy);
          font-size: 15px;
        }

        .petugas-search {
          width: min(100%, 350px);
          min-height: 39px;
          padding: 8px 11px;
          border: 1px solid var(--border);
          border-radius: 7px;
          outline: none;
          background: white;
          color: var(--ink);
          font-size: 12px;
        }

        .petugas-search:focus,
        .petugas-form-group select:focus,
        .petugas-form-group input:focus {
          border-color: var(--blue);
          box-shadow: 0 0 0 3px #1769aa18;
        }

        .petugas-table-wrap {
          width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }

        .petugas-table {
          width: 100%;
          min-width: 720px;
          border-collapse: collapse;
        }

        .petugas-table th {
          padding: 12px 14px;
          background: #f8fafc;
          color: #607183;
          font-size: 11px;
          font-weight: 750;
          text-align: left;
          white-space: nowrap;
        }

        .petugas-table td {
          padding: 13px 14px;
          border-top: 1px solid #edf0f4;
          font-size: 12px;
          vertical-align: middle;
        }

        .petugas-table tbody tr:hover {
          background: #fbfdff;
        }

        .petugas-profile {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 180px;
        }

        .petugas-avatar,
        .petugas-selected-avatar {
          display: grid;
          flex: 0 0 36px;
          place-items: center;
          width: 36px;
          height: 36px;
          border-radius: 9px;
          background: var(--blue-soft);
          color: var(--blue);
          font-weight: 800;
        }

        .petugas-profile-copy {
          min-width: 0;
        }

        .petugas-profile-copy strong,
        .petugas-profile-copy span {
          display: block;
          max-width: 220px;
          overflow-wrap: anywhere;
        }

        .petugas-profile-copy strong {
          color: var(--ink);
          font-size: 12px;
        }

        .petugas-profile-copy span {
          margin-top: 4px;
          color: var(--muted);
          font-size: 11px;
        }

        .petugas-capacity {
          display: flex;
          align-items: center;
          gap: 7px;
          white-space: nowrap;
        }

        .petugas-capacity-value {
          padding: 5px 7px;
          border-radius: 6px;
          background: var(--blue-soft);
          color: var(--blue);
          font-weight: 800;
        }

        .petugas-capacity-value.full {
          background: var(--orange-bg);
          color: var(--orange);
        }

        .petugas-capacity-value.over {
          background: var(--red-bg);
          color: var(--red);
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
          background: var(--green-bg);
          color: var(--green);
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
          flex-wrap: wrap;
          gap: 6px;
        }

        .petugas-action-button {
          min-height: 30px;
          padding: 6px 9px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: white;
          color: #526577;
          font-size: 11px;
          cursor: pointer;
          transition: background .15s ease;
        }

        .petugas-action-button:hover:not(:disabled) {
          background: #f5f8fb;
        }

        .petugas-action-button.activate {
          color: var(--green);
        }

        .petugas-action-button.deactivate {
          color: var(--orange);
        }

        .petugas-empty,
        .petugas-loading {
          padding: 42px 18px;
          color: var(--muted);
          text-align: center;
        }

        .petugas-empty-icon {
          margin-bottom: 10px;
          font-size: 30px;
        }

        .petugas-footer {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-top: 13px;
          color: var(--muted);
          font-size: 11px;
        }

        .petugas-modal-backdrop {
          position: fixed;
          z-index: 1000;
          inset: 0;
          display: grid;
          place-items: center;
          padding: 18px;
          background: #0b1b2b80;
          overflow-y: auto;
        }

        .petugas-modal {
          width: min(100%, 500px);
          max-height: min(90vh, 760px);
          overflow-y: auto;
          border-radius: 13px;
          background: white;
          box-shadow: 0 20px 60px #0003;
          animation: petugas-modal-in .18s ease-out;
        }

        @keyframes petugas-modal-in {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .petugas-modal-header {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 20px;
          border-bottom: 1px solid var(--border);
        }

        .petugas-modal-header h2 {
          margin: 0;
          color: var(--navy);
          font-size: 19px;
        }

        .petugas-modal-header p {
          margin: 6px 0 0;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.5;
        }

        .petugas-modal-close {
          flex: 0 0 32px;
          width: 32px;
          height: 32px;
          border: 0;
          border-radius: 7px;
          background: transparent;
          color: #667788;
          font-size: 25px;
          cursor: pointer;
        }

        .petugas-modal-close:hover:not(:disabled) {
          background: #f1f4f7;
        }

        .petugas-modal-body {
          display: grid;
          gap: 17px;
          padding: 20px;
        }

        .petugas-form-group {
          display: grid;
          gap: 7px;
        }

        .petugas-form-group > label {
          color: var(--ink);
          font-size: 12px;
          font-weight: 750;
        }

        .petugas-form-group label span {
          color: var(--red);
        }

        .petugas-form-group select,
        .petugas-form-group input[type="number"] {
          width: 100%;
          min-height: 40px;
          padding: 8px 10px;
          border: 1px solid var(--border);
          border-radius: 7px;
          outline: none;
          background: white;
          color: var(--ink);
          font-size: 13px;
        }

        .petugas-form-help {
          color: var(--muted);
          font-size: 11px;
          line-height: 1.5;
        }

        .petugas-number-control {
          display: grid;
          grid-template-columns: 42px 1fr 42px;
          gap: 8px;
        }

        .petugas-number-control button {
          min-height: 40px;
          border: 1px solid var(--border);
          border-radius: 7px;
          background: #f8fafc;
          color: var(--ink);
          font-size: 18px;
          cursor: pointer;
        }

        .petugas-number-control button:hover:not(:disabled) {
          background: #edf5fc;
        }

        .petugas-selected-employee {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: #fbfdff;
        }

        .petugas-selected-copy {
          min-width: 0;
        }

        .petugas-selected-copy small,
        .petugas-selected-copy strong,
        .petugas-selected-copy span {
          display: block;
          margin-bottom: 3px;
          overflow-wrap: anywhere;
        }

        .petugas-selected-copy small,
        .petugas-selected-copy span {
          color: var(--muted);
          font-size: 11px;
        }

        .petugas-selected-copy strong {
          color: var(--ink);
          font-size: 13px;
        }

        .petugas-inline-error {
          padding: 11px 12px;
          border: 1px solid #f0c4bf;
          border-radius: 7px;
          background: var(--red-bg);
          color: #8f2119;
          font-size: 12px;
          line-height: 1.5;
        }

        .petugas-checkbox-label {
          display: flex;
          align-items: center;
          gap: 9px;
          cursor: pointer;
        }

        .petugas-checkbox-label input {
          width: 16px;
          height: 16px;
          accent-color: var(--blue);
        }

        .petugas-modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          padding-top: 5px;
        }

        @media (max-width: 1000px) {
          .petugas-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .petugas-page-header {
            align-items: stretch;
            flex-direction: column;
            gap: 14px;
          }

          .petugas-page-header p {
            font-size: 13px;
          }

          .petugas-page-header .petugas-primary-button {
            width: 100%;
          }

          .petugas-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
          }

          .petugas-stat-card {
            min-height: 100px;
            padding: 12px;
          }

          .petugas-stat-value {
            font-size: 23px;
          }

          .petugas-stat-meta {
            font-size: 10px;
            line-height: 1.4;
          }

          .petugas-panel-header {
            align-items: stretch;
            flex-direction: column;
            padding: 14px;
          }

          .petugas-search {
            width: 100%;
          }

          .petugas-footer {
            flex-direction: column;
            gap: 6px;
          }

          .petugas-modal-backdrop {
            align-items: center;
            padding: 12px;
          }

          .petugas-modal {
            max-height: 92vh;
          }

          .petugas-modal-header,
          .petugas-modal-body {
            padding: 16px;
          }

          .petugas-modal-actions {
            flex-direction: column-reverse;
          }

          .petugas-modal-actions button {
            width: 100%;
          }
        }

        @media (max-width: 360px) {
          .petugas-stat-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="petugas-page-header">
        <div>
          <div className="petugas-eyebrow">Data Pegawai</div>
          <h1>Petugas</h1>
          <p>
            Kelola pegawai yang ditugaskan sebagai teknisi IT Helpdesk,
            termasuk status ketersediaan dan kapasitas tiket aktif.
          </p>
        </div>

        <button
          className="petugas-primary-button"
          type="button"
          onClick={openAddModal}
          disabled={loading}
        >
          + Tambah Petugas
        </button>
      </div>

      <div className="petugas-stat-grid">
        <div className="petugas-stat-card">
          <span className="petugas-stat-label">Total Petugas</span>
          <strong className="petugas-stat-value">
            {statistics.total}
          </strong>
          <span className="petugas-stat-meta">
            Petugas terdaftar
          </span>
        </div>

        <div className="petugas-stat-card">
          <span className="petugas-stat-label">Petugas Aktif</span>
          <strong className="petugas-stat-value">
            {statistics.active}
          </strong>
          <span className="petugas-stat-meta">
            Dapat menerima tiket baru
          </span>
        </div>

        <div className="petugas-stat-card">
          <span className="petugas-stat-label">Tiket Aktif</span>
          <strong className="petugas-stat-value">
            {statistics.activeTicketTotal}
          </strong>
          <span className="petugas-stat-meta">
            Dari {statistics.capacityTotal} kapasitas
          </span>
        </div>

        <div className="petugas-stat-card">
          <span className="petugas-stat-label">Kapasitas Tersedia</span>
          <strong className="petugas-stat-value">
            {statistics.availableCapacity}
          </strong>
          <span className="petugas-stat-meta">
            {statistics.fullTechnicians} petugas mencapai batas
          </span>
        </div>
      </div>

      <section className="petugas-panel">
        <div className="petugas-panel-header">
          <h2>Daftar Petugas</h2>

          <input
            className="petugas-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama, badge, jabatan, department, atau area..."
            aria-label="Cari petugas"
          />
        </div>

        {loading ? (
          <div className="petugas-loading">
            Memuat data petugas...
          </div>
        ) : filteredTechnicians.length === 0 ? (
          <div className="petugas-empty">
            <div className="petugas-empty-icon">👥</div>

            <strong>
              {search
                ? "Petugas tidak ditemukan."
                : "Belum ada data petugas."}
            </strong>

            {!search && (
              <div style={{ marginTop: 15 }}>
                <button
                  className="petugas-primary-button"
                  type="button"
                  onClick={openAddModal}
                >
                  Tambah Petugas
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="petugas-table-wrap">
            <table className="petugas-table">
              <thead>
                <tr>
                  <th>Petugas</th>
                  <th>Jabatan</th>
                  <th>Department</th>
                  <th>Tiket Aktif</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {filteredTechnicians.map((technician) => {
                  const employee = technician.employee;

                  const capacityClass = technician.isOverCapacity
                    ? "over"
                    : technician.isAtCapacity
                    ? "full"
                    : "";

                  const isActive = technician.is_active !== false;

                  return (
                    <tr key={technician.id}>
                      <td>
                        <div className="petugas-profile">
                          <div className="petugas-avatar">
                            {getInitial(employee?.name)}
                          </div>

                          <div className="petugas-profile-copy">
                            <strong>
                              {employee?.name ||
                                "Pegawai tidak ditemukan"}
                            </strong>

                            <span>{employee?.badge || "-"}</span>
                          </div>
                        </div>
                      </td>

                      <td>{employee?.jabatan || "-"}</td>

                      <td>{employee?.department || "-"}</td>

                      <td>
                        <div className="petugas-capacity">
                          <span
                            className={`petugas-capacity-value ${capacityClass}`}
                          >
                            {technician.activeTickets}/
                            {technician.maxTickets}
                          </span>

                          <span>aktif</span>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`petugas-status ${
                            isActive ? "active" : "inactive"
                          }`}
                        >
                          <span className="petugas-status-dot" />
                          {isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>

                      <td>
                        <div className="petugas-actions">
                          <button
                            className="petugas-action-button"
                            type="button"
                            onClick={() =>
                              openEditModal(technician)
                            }
                            disabled={saving || processingStatus}
                          >
                            Edit
                          </button>

                          {isActive ? (
                            <button
                              className="petugas-action-button deactivate"
                              type="button"
                              onClick={() =>
                                changeTechnicianStatus(
                                  technician,
                                  false
                                )
                              }
                              disabled={saving || processingStatus}
                            >
                              Nonaktifkan
                            </button>
                          ) : (
                            <button
                              className="petugas-action-button activate"
                              type="button"
                              onClick={() =>
                                changeTechnicianStatus(
                                  technician,
                                  true
                                )
                              }
                              disabled={saving || processingStatus}
                            >
                              Aktifkan
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="petugas-footer">
        <span>
          Menampilkan{" "}
          <strong>{filteredTechnicians.length}</strong> dari{" "}
          <strong>{technicianRows.length}</strong> petugas
        </span>

        <span>
          {statistics.inactive} petugas nonaktif
        </span>
      </div>

      {showModal && (
        <div
          className="petugas-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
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
                disabled={saving || processingStatus}
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            <form
              className="petugas-modal-body"
              onSubmit={handleSubmit}
            >
              {!editingTechnician ? (
                <div className="petugas-form-group">
                  <label htmlFor="petugas-employee">
                    Pegawai <span>*</span>
                  </label>

                  <select
                    id="petugas-employee"
                    name="employee_id"
                    value={form.employee_id}
                    onChange={handleFormChange}
                    required
                    disabled={saving || processingStatus}
                  >
                    <option value="">Pilih pegawai</option>

                    {availableEmployees.map((employee) => (
                      <option
                        key={employee.id}
                        value={employee.id}
                      >
                        {employee.name}
                        {employee.badge
                          ? ` — ${employee.badge}`
                          : ""}
                        {employee.jabatan
                          ? ` — ${employee.jabatan}`
                          : ""}
                      </option>
                    ))}
                  </select>

                  <small className="petugas-form-help">
                    Hanya pegawai aktif yang belum terdaftar sebagai
                    petugas ditampilkan.
                  </small>

                  {availableEmployees.length === 0 && (
                    <small className="petugas-form-help">
                      Tidak ada pegawai aktif yang tersedia untuk
                      ditambahkan.
                    </small>
                  )}
                </div>
              ) : (
                <div className="petugas-selected-employee">
                  <div className="petugas-selected-avatar">
                    {getInitial(
                      editingTechnician.employee?.name ||
                        employeeMap[
                          String(editingTechnician.employee_id)
                        ]?.name
                    )}
                  </div>

                  <div className="petugas-selected-copy">
                    <small>Petugas</small>

                    <strong>
                      {editingTechnician.employee?.name ||
                        employeeMap[
                          String(editingTechnician.employee_id)
                        ]?.name ||
                        "Pegawai tidak ditemukan"}
                    </strong>

                    <span>
                      {editingTechnician.employee?.badge ||
                        employeeMap[
                          String(editingTechnician.employee_id)
                        ]?.badge ||
                        "-"}
                    </span>
                  </div>
                </div>
              )}

              <div className="petugas-form-group">
                <label htmlFor="petugas-max-ticket">
                  Maksimal Tiket Aktif <span>*</span>
                </label>

                <div className="petugas-number-control">
                  <button
                    type="button"
                    onClick={decreaseMaxTickets}
                    disabled={saving || processingStatus}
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
                    value={form.max_active_tickets}
                    onChange={handleFormChange}
                    required
                    disabled={saving || processingStatus}
                  />

                  <button
                    type="button"
                    onClick={increaseMaxTickets}
                    disabled={saving || processingStatus}
                    aria-label="Tambah maksimal tiket"
                  >
                    +
                  </button>
                </div>

                <small className="petugas-form-help">
                  Masukkan nilai antara 1 sampai 100.
                </small>
              </div>

              {editingTechnician && (
                <div className="petugas-form-group">
                  <label className="petugas-checkbox-label">
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={Boolean(form.is_active)}
                      onChange={handleFormChange}
                      disabled={saving || processingStatus}
                    />
                    Petugas aktif
                  </label>
                </div>
              )}

              {formError && (
                <div className="petugas-inline-error" role="alert">
                  {formError}
                </div>
              )}

              <div className="petugas-modal-actions">
                <button
                  type="button"
                  className="petugas-secondary-button"
                  onClick={closeModal}
                  disabled={saving || processingStatus}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="petugas-primary-button"
                  disabled={saving || processingStatus}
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