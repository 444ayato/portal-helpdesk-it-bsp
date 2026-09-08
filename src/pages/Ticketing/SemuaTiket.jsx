import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import { supabase } from "../../lib/supabaseClient";

// ============================================================
// KONSTANTA
// ============================================================

const ticketAreas = [
  "Head Office",
  "Plant",
  "Warehouse",
  "Workshop",
  "Site",
  "Other",
];

const priorities = [
  "Low",
  "Medium",
  "High",
  "Critical",
];

const STATUS_FLOW = [
  "Pending",
  "Open",
  "Assigned",
  "Progress",
  "Done",
  "Close",
];

const ACTIVE_STATUSES = [
  "Pending",
  "Open",
  "Assigned",
  "Progress",
];


// ============================================================
// HELPER
// ============================================================

const isValidUUID = (value) => {
  if (!value) {
    return false;
  }

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  return uuidRegex.test(String(value));
};


const getFriendlyError = (error, fallback) => {
  if (!error) {
    return fallback;
  }

  const message = String(error.message || "").toLowerCase();

  if (message.includes("user harus login")) {
    return "Sesi login tidak ditemukan. Silakan login kembali.";
  }

  if (message.includes("transisi status tidak valid")) {
    return (
      "Perubahan status tidak valid. " +
      "Status hanya dapat maju satu tahap sesuai alur Pending → Open → Assigned → Progress → Done → Close."
    );
  }

  if (message.includes("membutuhkan teknisi")) {
    return "Teknisi wajib dipilih untuk status tersebut.";
  }

  if (message.includes("tidak dapat diedit")) {
    return "Tiket yang sudah Close tidak dapat diedit.";
  }

  if (message.includes("kode tiket tidak dapat diubah")) {
    return "Kode tiket tidak dapat diubah.";
  }

  if (message.includes("pembuat tiket tidak dapat diubah")) {
    return "Pembuat tiket tidak dapat diubah.";
  }

  if (message.includes("waktu pembuatan tiket tidak dapat diubah")) {
    return "Waktu pembuatan tiket tidak dapat diubah.";
  }

  if (message.includes("status tiket tidak valid")) {
    return "Status tiket tidak valid.";
  }

  if (
    message.includes("duplicate") ||
    message.includes("unique constraint") ||
    message.includes("tickets_code_unique_idx")
  ) {
    return "Kode tiket bentrok. Silakan coba simpan tiket kembali.";
  }

  return fallback;
};


// ============================================================
// COMPONENT
// ============================================================

function SemuaTiket() {
  // ==========================================================
  // STATE
  // ==========================================================

  const [tickets, setTickets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [technicians, setTechnicians] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [editingTicket, setEditingTicket] = useState(null);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


  // ==========================================================
  // FORM
  // ==========================================================

  const emptyForm = {
    title: "",
    reporter: "",
    reporter_employee_id: "",
    department: "",
    area: "",
    technician_id: "",
    priority: "Medium",
    status: "Pending",
    description: "",
  };


  const getDefaultForm = () => ({
    ...emptyForm,
    priority: priorities.includes("Medium")
      ? "Medium"
      : priorities[0] || "Medium",
    status: "Pending",
  });


  const [form, setForm] = useState(getDefaultForm());


  // ==========================================================
  // STATUS
  // ==========================================================

  const getStatusIndex = (status) => {
    return STATUS_FLOW.indexOf(status);
  };


  const getAllowedNextStatuses = (currentStatus) => {
    const index = getStatusIndex(currentStatus);

    if (index < 0) {
      return [];
    }

    // Current status + tepat satu status berikutnya.
    return STATUS_FLOW.slice(index, index + 2);
  };


  const isTechnicianRequired = (status) => {
    return [
      "Assigned",
      "Progress",
      "Done",
      "Close",
    ].includes(status);
  };


  // ==========================================================
  // FETCH TICKETS
  // ==========================================================

  const fetchTickets = async () => {
    const { data, error: fetchError } = await supabase
      .from("tickets")
      .select(`
        id,
        code,
        title,
        reporter,
        reporter_employee_id,
        department,
        area,
        technician_id,
        priority,
        status,
        description,
        created_by,
        created_at,
        updated_at,
        closed_at
      `)
      .order("created_at", {
        ascending: false,
      });

    if (fetchError) {
      console.error("Gagal mengambil data tiket:", fetchError);

      setError(
        "Gagal mengambil data tiket dari database. Silakan coba lagi."
      );

      setTickets([]);
      return;
    }

    setTickets(data || []);
  };


  // ==========================================================
  // FETCH EMPLOYEES
  // ==========================================================

  const fetchEmployees = async () => {
    const { data, error: fetchError } = await supabase
      .from("employees")
      .select(`
        id,
        name,
        badge,
        department,
        jabatan,
        area,
        is_active
      `)
      .eq("is_active", true)
      .order("name", {
        ascending: true,
      });

    if (fetchError) {
      console.error("Gagal mengambil data pegawai:", fetchError);

      setError(
        "Gagal mengambil data pegawai. Silakan coba lagi."
      );

      setEmployees([]);
      return;
    }

    setEmployees(data || []);
  };


  // ==========================================================
  // FETCH TECHNICIANS
  // ==========================================================

  const fetchTechnicians = async () => {
    const { data, error: fetchError } = await supabase
      .from("technicians")
      .select(`
        id,
        employee_id,
        max_active_tickets,
        is_active,
        created_at,
        employees (
          id,
          name,
          badge,
          jabatan,
          department,
          area
        )
      `)
      .eq("is_active", true)
      .order("created_at", {
        ascending: true,
      });

    if (fetchError) {
      console.error("Gagal mengambil data teknisi:", fetchError);

      setError(
        "Gagal mengambil data teknisi. Silakan coba lagi."
      );

      setTechnicians([]);
      return;
    }

    setTechnicians(data || []);
  };


  // ==========================================================
  // LOAD DATA
  // ==========================================================

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      setLoading(true);
      setError("");

      await Promise.all([
        fetchTickets(),
        fetchEmployees(),
        fetchTechnicians(),
      ]);

      if (mounted) {
        setLoading(false);
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, []);


  // ==========================================================
  // FILTER
  // ==========================================================

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return tickets;
    }

    return tickets.filter((ticket) =>
      Object.values(ticket)
        .map((value) => {
          if (value === null || value === undefined) {
            return "";
          }

          return String(value);
        })
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [tickets, search]);


  // ==========================================================
  // UMUR TIKET
  // ==========================================================

  const getAge = (createdAt) => {
    if (!createdAt) {
      return 0;
    }

    const created = new Date(createdAt);
    const now = new Date();

    if (Number.isNaN(created.getTime())) {
      return 0;
    }

    return Math.max(
      0,
      Math.floor(
        (now - created) /
          (1000 * 60 * 60 * 24)
      )
    );
  };


  // ==========================================================
  // STATUS COUNT
  // ==========================================================

  const statusCount = (status) => {
    return tickets.filter(
      (ticket) => ticket.status === status
    ).length;
  };


  // ==========================================================
  // SUMMARY
  // ==========================================================

  const cardData = [
    {
      label: "Total",
      value: tickets.length,
      icon: "🎫",
      color: "blue",
    },
    {
      label: "Pending",
      value: statusCount("Pending"),
      icon: "⏳",
      color: "gray",
    },
    {
      label: "Open",
      value: statusCount("Open"),
      icon: "🔵",
      color: "blue",
    },
    {
      label: "Assigned",
      value: statusCount("Assigned"),
      icon: "👤",
      color: "purple",
    },
    {
      label: "Progress",
      value: statusCount("Progress"),
      icon: "⚙️",
      color: "orange",
    },
    {
      label: "Done",
      value: statusCount("Done"),
      icon: "✅",
      color: "green",
    },
    {
      label: "Close",
      value: statusCount("Close"),
      icon: "🔒",
      color: "dark",
    },
  ];


  // ==========================================================
  // HANDLE INPUT
  // ==========================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };


  // ==========================================================
  // OPEN ADD MODAL
  // ==========================================================

  const openAddModal = () => {
    setEditingTicket(null);
    setForm(getDefaultForm());
    setError("");
    setSuccess("");
    setShowModal(true);
  };


  // ==========================================================
  // OPEN EDIT MODAL
  // ==========================================================

  const openEditModal = (ticket) => {
    if (ticket.status === "Close") {
      setError(
        "Tiket yang sudah Close tidak dapat diedit."
      );
      return;
    }

    setEditingTicket(ticket);

    setForm({
      title: ticket.title || "",
      reporter: ticket.reporter || "",
      reporter_employee_id: ticket.reporter_employee_id
        ? String(ticket.reporter_employee_id)
        : "",
      department: ticket.department || "",
      area: ticket.area || "",
      technician_id: ticket.technician_id
        ? String(ticket.technician_id)
        : "",
      priority: ticket.priority || "Medium",
      status: ticket.status || "Pending",
      description: ticket.description || "",
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  };


  // ==========================================================
  // DETAIL
  // ==========================================================

  const handleDetail = (ticket) => {
    setSelectedTicket(ticket);
    setShowDetailModal(true);
  };


  // ==========================================================
  // CLOSE MODAL
  // ==========================================================

  const closeModal = () => {
    if (saving) {
      return;
    }

    setShowModal(false);
    setEditingTicket(null);
    setForm(getDefaultForm());
    setError("");
  };


  // ==========================================================
  // REPORTER CHANGE
  // ==========================================================

  const handleReporterChange = (e) => {
    const employeeId = e.target.value;

    const employee = employees.find(
      (item) =>
        String(item.id) ===
        String(employeeId)
    );

    if (!employee) {
      setForm((prev) => ({
        ...prev,
        reporter: "",
        reporter_employee_id: "",
        department: "",
        area: "",
      }));

      return;
    }

    setForm((prev) => ({
      ...prev,
      reporter: employee.name || "",
      reporter_employee_id: String(employee.id),
      department: employee.department || "",
      area: employee.area || "",
    }));

    setError("");
    setSuccess("");
  };


  // ==========================================================
  // TECHNICIAN NAME
  // ==========================================================

  const getTechnicianName = (technicianId) => {
    if (!technicianId) {
      return "-";
    }

    const technician = technicians.find(
      (item) =>
        String(item.id) ===
        String(technicianId)
    );

    if (!technician) {
      return "-";
    }

    return technician.employees?.name || "-";
  };


  // ==========================================================
  // ACTIVE TICKET COUNT
  // ==========================================================

  const getTechnicianActiveTicketCount = (
    technicianId,
    excludeTicketId = null
  ) => {
    if (!technicianId) {
      return 0;
    }

    return tickets.filter((ticket) => {
      if (
        excludeTicketId &&
        String(ticket.id) ===
          String(excludeTicketId)
      ) {
        return false;
      }

      return (
        String(ticket.technician_id) ===
          String(technicianId) &&
        ACTIVE_STATUSES.includes(ticket.status)
      );
    }).length;
  };


  // ==========================================================
  // CHANGE TECHNICIAN
  // ==========================================================

  const handleTechnicianChange = (e) => {
    const technicianId = e.target.value;

    if (!technicianId) {
      setForm((prev) => ({
        ...prev,
        technician_id: "",
      }));

      setError("");
      return;
    }

    if (!isValidUUID(technicianId)) {
      setError("ID teknisi tidak valid.");
      return;
    }

    const selected = technicians.find(
      (technician) =>
        String(technician.id) ===
        String(technicianId)
    );

    if (!selected) {
      setError(
        "Teknisi tidak ditemukan. Silakan pilih teknisi kembali."
      );
      return;
    }

    if (selected.is_active === false) {
      setError(
        "Teknisi yang dipilih tidak aktif."
      );
      return;
    }

    const activeCount =
      getTechnicianActiveTicketCount(
        selected.id,
        editingTicket?.id || null
      );

    const maxTickets =
      Number(selected.max_active_tickets) || 5;

    if (
      activeCount >= maxTickets &&
      !["Done", "Close"].includes(form.status)
    ) {
      const name =
        selected.employees?.name ||
        "Teknisi tersebut";

      setError(
        `${name} sudah menangani ${activeCount}/${maxTickets} tiket aktif.`
      );

      return;
    }

    setForm((prev) => ({
      ...prev,
      technician_id: String(selected.id),
    }));

    setError("");
    setSuccess("");
  };


  // ==========================================================
  // CHANGE STATUS
  // ==========================================================

  const handleStatusChange = (e) => {
    const newStatus = e.target.value;

    // --------------------------------------------------------
    // CREATE
    // --------------------------------------------------------

    if (!editingTicket) {
      // Database juga memaksa status Pending.
      setForm((prev) => ({
        ...prev,
        status: "Pending",
      }));

      setError("");

      return;
    }


    // --------------------------------------------------------
    // EDIT
    // --------------------------------------------------------

    const currentStatus = editingTicket.status;

    const currentIndex =
      getStatusIndex(currentStatus);

    const newIndex =
      getStatusIndex(newStatus);

    if (
      currentIndex === -1 ||
      newIndex === -1
    ) {
      setError("Status tiket tidak valid.");
      return;
    }

    if (currentStatus === "Close") {
      setError(
        "Tiket yang sudah Close tidak dapat dibuka kembali."
      );
      return;
    }

    // Harus tetap di status sekarang
    // atau maju tepat satu tahap.
    if (
      newIndex !== currentIndex &&
      newIndex !== currentIndex + 1
    ) {
      setError(
        `Status hanya dapat maju satu tahap dari ${currentStatus}.`
      );
      return;
    }

    setForm((prev) => ({
      ...prev,
      status: newStatus,
    }));

    setError("");
    setSuccess("");
  };


  // ==========================================================
  // VALIDATE STATUS
  // ==========================================================

  const validateStatusTransition = () => {
    if (!form.status) {
      return "Status wajib dipilih.";
    }

    if (!STATUS_FLOW.includes(form.status)) {
      return "Status tiket tidak valid.";
    }

    // CREATE
    if (!editingTicket) {
      if (form.status !== "Pending") {
        return "Tiket baru harus dimulai dari status Pending.";
      }

      return null;
    }


    // EDIT
    const currentStatus = editingTicket.status;
    const newStatus = form.status;

    if (currentStatus === "Close") {
      return "Tiket yang sudah Close tidak dapat diubah.";
    }

    const currentIndex =
      getStatusIndex(currentStatus);

    const newIndex =
      getStatusIndex(newStatus);

    if (
      currentIndex === -1 ||
      newIndex === -1
    ) {
      return "Status tiket tidak valid.";
    }

    // Status boleh tetap.
    if (newIndex === currentIndex) {
      return null;
    }

    // Tetapi kalau berubah,
    // harus tepat satu tahap ke depan.
    if (newIndex !== currentIndex + 1) {
      return (
        `Transisi status ${currentStatus} → ${newStatus} tidak diperbolehkan. ` +
        "Status hanya dapat maju satu tahap."
      );
    }

    return null;
  };


  // ==========================================================
  // VALIDATE TECHNICIAN
  // ==========================================================

  const validateTechnician = () => {
    const requiresTechnician =
      isTechnicianRequired(form.status);

    if (
      requiresTechnician &&
      !form.technician_id
    ) {
      return (
        `Teknisi wajib dipilih ketika status ${form.status}.`
      );
    }

    if (!form.technician_id) {
      return null;
    }

    if (!isValidUUID(form.technician_id)) {
      return "ID teknisi tidak valid.";
    }

    const technician = technicians.find(
      (item) =>
        String(item.id) ===
        String(form.technician_id)
    );

    if (!technician) {
      return "Teknisi yang dipilih tidak ditemukan.";
    }

    if (technician.is_active === false) {
      return "Teknisi yang dipilih sudah tidak aktif.";
    }

    const activeCount =
      getTechnicianActiveTicketCount(
        technician.id,
        editingTicket?.id || null
      );

    const maxTickets =
      Number(technician.max_active_tickets) || 5;

    if (
      activeCount >= maxTickets &&
      !["Done", "Close"].includes(form.status)
    ) {
      const name =
        technician.employees?.name ||
        "Teknisi tersebut";

      return (
        `${name} sudah menangani ${activeCount}/${maxTickets} tiket aktif. ` +
        "Silakan pilih teknisi lain."
      );
    }

    return null;
  };


  // ==========================================================
  // HANDLE SUBMIT
  // ==========================================================

  const handleSubmit = async () => {
    setError("");
    setSuccess("");

    // --------------------------------------------------------
    // VALIDASI JUDUL
    // --------------------------------------------------------

    if (!form.title.trim()) {
      setError("Judul tiket wajib diisi.");
      return;
    }


    // --------------------------------------------------------
    // VALIDASI PELAPOR
    // --------------------------------------------------------

    if (!form.reporter_employee_id) {
      setError("Pelapor wajib dipilih.");
      return;
    }

    if (!isValidUUID(form.reporter_employee_id)) {
      setError(
        "ID pelapor tidak valid. Silakan pilih pelapor kembali."
      );
      return;
    }


    // --------------------------------------------------------
    // VALIDASI PRIORITAS
    // --------------------------------------------------------

    if (!priorities.includes(form.priority)) {
      setError("Prioritas tiket tidak valid.");
      return;
    }


    // --------------------------------------------------------
    // VALIDASI STATUS
    // --------------------------------------------------------

    const statusError =
      validateStatusTransition();

    if (statusError) {
      setError(statusError);
      return;
    }


    // --------------------------------------------------------
    // VALIDASI TEKNISI
    // --------------------------------------------------------

    const technicianError =
      validateTechnician();

    if (technicianError) {
      setError(technicianError);
      return;
    }


    // --------------------------------------------------------
    // CARI TEKNISI
    // --------------------------------------------------------

    let selectedTechnician = null;

    if (form.technician_id) {
      selectedTechnician =
        technicians.find(
          (technician) =>
            String(technician.id) ===
            String(form.technician_id)
        );

      if (!selectedTechnician) {
        setError("Teknisi tidak ditemukan.");
        return;
      }
    }


    // --------------------------------------------------------
    // CEK SESSION LOGIN
    // --------------------------------------------------------

    const {
      data: authData,
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error(
        "Gagal mendapatkan user login:",
        authError
      );

      setError(
        "Tidak dapat membaca sesi login. Silakan login kembali."
      );

      return;
    }

    const currentUser = authData?.user;

    if (!currentUser?.id) {
      setError(
        "Session login tidak ditemukan. Silakan login kembali."
      );

      return;
    }


    // --------------------------------------------------------
    // MULAI SIMPAN
    // --------------------------------------------------------

    setSaving(true);

    try {
      const finalTechnicianId =
        selectedTechnician
          ? String(selectedTechnician.id)
          : null;


      // ======================================================
      // PAYLOAD
      // ======================================================
      //
      // PENTING:
      //
      // Frontend TIDAK mengirim:
      //
      // - code
      // - created_at
      // - created_by
      // - closed_at
      //
      // Semua field tersebut dikontrol oleh database.
      //
      // code:
      // trigger_set_ticket_code
      //
      // created_by:
      // enforce_ticket_workflow() -> auth.uid()
      //
      // created_at:
      // default database
      //
      // closed_at:
      // enforce_ticket_workflow()
      //
      // ticket_logs:
      // trigger_create_ticket_log
      //
      // ======================================================

      const payload = {
        title: form.title.trim(),

        reporter:
          form.reporter.trim() || null,

        reporter_employee_id:
          form.reporter_employee_id
            ? String(form.reporter_employee_id)
            : null,

        department:
          form.department.trim() || null,

        area:
          form.area.trim() || null,

        technician_id:
          finalTechnicianId,

        priority:
          form.priority,

        status:
          editingTicket
            ? form.status
            : "Pending",

        description:
          form.description.trim() || null,
      };


      // ======================================================
      // UPDATE
      // ======================================================

      if (editingTicket) {
        const {
          data,
          error: updateError,
        } = await supabase
          .from("tickets")
          .update(payload)
          .eq("id", editingTicket.id)
          .select()
          .single();

        if (updateError) {
          console.error(
            "Gagal update tiket:",
            updateError
          );

          setError(
            getFriendlyError(
              updateError,
              "Gagal mengubah tiket. Silakan coba lagi."
            )
          );

          return;
        }

        setSelectedTicket(data);

        setSuccess(
          `Tiket ${data.code} berhasil diperbarui.`
        );
      }


      // ======================================================
      // INSERT
      // ======================================================

      else {
        const insertPayload = {
          // JANGAN tambahkan code di sini.
          //
          // Database akan menghasilkan:
          //
          // TKT-YYYYMMDD-001
          //
          // melalui trigger_set_ticket_code.

          title:
            payload.title,

          reporter:
            payload.reporter,

          reporter_employee_id:
            payload.reporter_employee_id,

          department:
            payload.department,

          area:
            payload.area,

          technician_id:
            payload.technician_id,

          priority:
            payload.priority,

          // Database juga akan memaksa Pending.
          status:
            "Pending",

          description:
            payload.description,
        };


        const {
          data,
          error: insertError,
        } = await supabase
          .from("tickets")
          .insert([insertPayload])
          .select()
          .single();

        if (insertError) {
          console.error(
            "Gagal menambah tiket:",
            insertError
          );

          setError(
            getFriendlyError(
              insertError,
              "Gagal menambah tiket. Silakan coba lagi."
            )
          );

          return;
        }

        setSuccess(
          `Tiket ${data.code} berhasil dibuat.`
        );
      }


      // ======================================================
      // REFRESH DATA
      // ======================================================

      await Promise.all([
        fetchTickets(),
        fetchTechnicians(),
      ]);


      // ======================================================
      // RESET
      // ======================================================

      setForm(getDefaultForm());
      setEditingTicket(null);
      setShowModal(false);

    } catch (err) {
      console.error(
        "ERROR TIDAK TERDUGA:",
        err
      );

      setError(
        "Terjadi kesalahan saat menyimpan tiket. Silakan coba lagi."
      );
    } finally {
      setSaving(false);
    }
  };


  // ==========================================================
  // RENDER
  // ==========================================================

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
            🎫 Semua Tiket
          </h1>

          <p>
            Kelola seluruh tiket IT Helpdesk.
          </p>
        </div>

        <button
          type="button"
          className="primary-button large"
          onClick={openAddModal}
        >
          + Buat Tiket
        </button>
      </div>


      {/* ======================================================
          SUCCESS
      ====================================================== */}

      {success && (
        <div
          className="login-success"
          style={{
            marginBottom: "16px",
          }}
        >
          ✅ {success}
        </div>
      )}


      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && !showModal && (
        <div className="login-error">
          ⚠️ {error}
        </div>
      )}


      {/* ======================================================
          SUMMARY
      ====================================================== */}

      <div className="ticket-summary-grid">
        {cardData.map((card) => (
          <div
            className={`ticket-summary-card ${card.color}`}
            key={card.label}
          >
            <div className="summary-icon">
              {card.icon}
            </div>

            <div>
              <strong>
                {card.value}
              </strong>

              <span>
                {card.label}
              </span>
            </div>
          </div>
        ))}
      </div>


      {/* ======================================================
          TABLE
      ====================================================== */}

      <section className="content-card">

        <div className="search-toolbar">

          <div className="search-box">
            🔎

            <input
              placeholder="Cari kode, judul, pelapor, teknisi..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>

        </div>


        <div className="table-wrapper">

          <table>

            <thead>
              <tr>
                <th>No</th>
                <th>Kode</th>
                <th>Judul</th>
                <th>Pelapor</th>
                <th>Department</th>
                <th>Area</th>
                <th>Teknisi</th>
                <th>Prioritas</th>
                <th>Status</th>
                <th>Umur Tiket</th>
                <th>Aksi</th>
              </tr>
            </thead>


            <tbody>

              {loading ? (

                <tr>
                  <td
                    colSpan="11"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Memuat data tiket...
                  </td>
                </tr>

              ) : filtered.length === 0 ? (

                <tr>
                  <td
                    colSpan="11"
                    style={{
                      textAlign: "center",
                      padding: "30px",
                    }}
                  >
                    Tidak ada tiket ditemukan.
                  </td>
                </tr>

              ) : (

                filtered.map((ticket, index) => {
                  const age =
                    getAge(ticket.created_at);

                  return (
                    <tr
                      key={ticket.id}
                    >

                      <td>
                        {index + 1}
                      </td>


                      <td>
                        <strong className="code-text">
                          {ticket.code || "-"}
                        </strong>
                      </td>


                      <td>
                        <strong>
                          {ticket.title}
                        </strong>
                      </td>


                      <td>
                        {ticket.reporter || "-"}
                      </td>


                      <td>
                        {ticket.department || "-"}
                      </td>


                      <td>
                        {ticket.area || "-"}
                      </td>


                      <td>
                        {getTechnicianName(
                          ticket.technician_id
                        )}
                      </td>


                      <td>
                        <span
                          className={`priority ${
                            (
                              ticket.priority || ""
                            ).toLowerCase()
                          }`}
                        >
                          {ticket.priority || "-"}
                        </span>
                      </td>


                      <td>
                        <span
                          className={`ticket-status status-${(
                            ticket.status || ""
                          )
                            .toLowerCase()
                            .replace(
                              " ",
                              "-"
                            )}`}
                        >
                          {ticket.status || "-"}
                        </span>
                      </td>


                      <td>
                        <div
                          className={
                            age >= 3
                              ? "ticket-age danger"
                              : "ticket-age"
                          }
                        >
                          {age >= 3 && "⚠️ "}
                          {age} hari
                        </div>
                      </td>


                      <td>

                        <div className="table-actions">

                          {/* DETAIL */}

                          <button
                            type="button"
                            className="detail-button"
                            title="Lihat Detail"
                            onClick={() =>
                              handleDetail(ticket)
                            }
                          >
                            👁️
                          </button>


                          {/* EDIT */}

                          <button
                            type="button"
                            className="edit-button"
                            title={
                              ticket.status === "Close"
                                ? "Tiket Close tidak dapat diedit"
                                : "Edit"
                            }
                            disabled={
                              ticket.status === "Close"
                            }
                            onClick={() =>
                              openEditModal(ticket)
                            }
                          >
                            ✏️
                          </button>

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
          MODAL DETAIL
      ====================================================== */}

      <Modal
        isOpen={showDetailModal}
        title="🎫 Detail Tiket"
        onClose={() => {
          setShowDetailModal(false);
          setSelectedTicket(null);
        }}
        width="850px"
      >

        {selectedTicket && (
          <>

            <div className="form-grid two-column">

              {/* KODE */}

              <div className="form-group">
                <label>
                  Kode Tiket
                </label>

                <input
                  value={
                    selectedTicket.code || "-"
                  }
                  readOnly
                />
              </div>


              {/* STATUS */}

              <div className="form-group">
                <label>
                  Status
                </label>

                <input
                  value={
                    selectedTicket.status || "-"
                  }
                  readOnly
                />
              </div>


              {/* JUDUL */}

              <div className="form-group full">
                <label>
                  Judul Tiket
                </label>

                <input
                  value={
                    selectedTicket.title || "-"
                  }
                  readOnly
                />
              </div>


              {/* PELAPOR */}

              <div className="form-group">
                <label>
                  Pelapor
                </label>

                <input
                  value={
                    selectedTicket.reporter || "-"
                  }
                  readOnly
                />
              </div>


              {/* DEPARTMENT */}

              <div className="form-group">
                <label>
                  Department
                </label>

                <input
                  value={
                    selectedTicket.department || "-"
                  }
                  readOnly
                />
              </div>


              {/* AREA */}

              <div className="form-group">
                <label>
                  Area
                </label>

                <input
                  value={
                    selectedTicket.area || "-"
                  }
                  readOnly
                />
              </div>


              {/* TEKNISI */}

              <div className="form-group">
                <label>
                  Teknisi
                </label>

                <input
                  value={getTechnicianName(
                    selectedTicket.technician_id
                  )}
                  readOnly
                />
              </div>


              {/* PRIORITAS */}

              <div className="form-group">
                <label>
                  Prioritas
                </label>

                <input
                  value={
                    selectedTicket.priority || "-"
                  }
                  readOnly
                />
              </div>


              {/* CREATED */}

              <div className="form-group">
                <label>
                  Tanggal Dibuat
                </label>

                <input
                  value={
                    selectedTicket.created_at
                      ? new Date(
                          selectedTicket.created_at
                        ).toLocaleString("id-ID")
                      : "-"
                  }
                  readOnly
                />
              </div>


              {/* UPDATED */}

              <div className="form-group">
                <label>
                  Terakhir Diubah
                </label>

                <input
                  value={
                    selectedTicket.updated_at
                      ? new Date(
                          selectedTicket.updated_at
                        ).toLocaleString("id-ID")
                      : "-"
                  }
                  readOnly
                />
              </div>


              {/* CLOSED */}

              <div className="form-group">
                <label>
                  Tanggal Ditutup
                </label>

                <input
                  value={
                    selectedTicket.closed_at
                      ? new Date(
                          selectedTicket.closed_at
                        ).toLocaleString("id-ID")
                      : "-"
                  }
                  readOnly
                />
              </div>


              {/* DESCRIPTION */}

              <div className="form-group full">
                <label>
                  Deskripsi / Keluhan
                </label>

                <textarea
                  rows="5"
                  value={
                    selectedTicket.description ||
                    "Tidak ada deskripsi."
                  }
                  readOnly
                />
              </div>

            </div>


            <div className="modal-actions">

              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedTicket(null);
                }}
              >
                Kembali
              </button>

            </div>

          </>
        )}

      </Modal>


      {/* ======================================================
          MODAL TAMBAH / EDIT
      ====================================================== */}

      <Modal
        isOpen={showModal}
        title={
          editingTicket
            ? "✏️ Edit Tiket"
            : "🎫 Buat Tiket Baru"
        }
        onClose={closeModal}
        width="900px"
      >

        <div className="form-grid two-column">

          {/* ==================================================
              KODE
          ================================================== */}

          <div className="form-group">

            <label>
              Kode Tiket
            </label>

            <input
              value={
                editingTicket
                  ? editingTicket.code || "-"
                  : "AUTO - dibuat database"
              }
              readOnly
            />

          </div>


          {/* ==================================================
              STATUS
          ================================================== */}

          <div className="form-group">

            <label>
              Status
            </label>

            <select
              name="status"
              value={form.status}
              onChange={handleStatusChange}
              disabled={
                !editingTicket ||
                editingTicket.status === "Close"
              }
            >

              {!editingTicket ? (

                <option value="Pending">
                  Pending
                </option>

              ) : (

                getAllowedNextStatuses(
                  editingTicket.status
                ).map((status) => (
                  <option
                    key={status}
                    value={status}
                  >
                    {status}
                  </option>
                ))

              )}

            </select>


            {!editingTicket && (
              <small
                style={{
                  display: "block",
                  marginTop: "6px",
                  color: "#666",
                }}
              >
                Tiket baru selalu dimulai dari
                status Pending.
              </small>
            )}


            {editingTicket && (
              <small
                style={{
                  display: "block",
                  marginTop: "6px",
                  color: "#666",
                }}
              >
                Alur status:
                {" "}
                Pending →
                Open →
                Assigned →
                Progress →
                Done →
                Close
              </small>
            )}

          </div>


          {/* ==================================================
              JUDUL
          ================================================== */}

          <div className="form-group full">

            <label>
              Judul Tiket
            </label>

            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Masukkan judul tiket"
              disabled={
                editingTicket?.status === "Close"
              }
            />

          </div>


          {/* ==================================================
              PELAPOR
          ================================================== */}

          <div className="form-group">

            <label>
              Pelapor
            </label>

            <select
              value={form.reporter_employee_id}
              onChange={handleReporterChange}
              disabled={
                editingTicket?.status === "Close"
              }
            >

              <option value="">
                Pilih pelapor
              </option>

              {employees.map((employee) => (
                <option
                  key={employee.id}
                  value={employee.id}
                >
                  {employee.name}

                  {employee.badge
                    ? ` — ${employee.badge}`
                    : ""}
                </option>
              ))}

            </select>

          </div>


          {/* ==================================================
              DEPARTMENT
          ================================================== */}

          <div className="form-group">

            <label>
              Department
            </label>

            <input
              name="department"
              value={form.department}
              onChange={handleChange}
              placeholder="Department"
              disabled={
                editingTicket?.status === "Close"
              }
            />

          </div>


          {/* ==================================================
              AREA
          ================================================== */}

          <div className="form-group">

            <label>
              Area
            </label>

            <select
              name="area"
              value={form.area}
              onChange={handleChange}
              disabled={
                editingTicket?.status === "Close"
              }
            >

              <option value="">
                Pilih Area
              </option>

              {ticketAreas.map((area) => (
                <option
                  key={area}
                  value={area}
                >
                  {area}
                </option>
              ))}

            </select>

          </div>


          {/* ==================================================
              TEKNISI
          ================================================== */}

          <div className="form-group">

            <label>
              Teknisi
            </label>

            <select
              name="technician_id"
              value={form.technician_id || ""}
              onChange={handleTechnicianChange}
              disabled={
                editingTicket?.status === "Close"
              }
            >

              <option value="">
                Tanpa Teknisi
              </option>

              {technicians.map((technician) => {

                const activeCount =
                  getTechnicianActiveTicketCount(
                    technician.id,
                    editingTicket?.id || null
                  );

                const maxTickets =
                  Number(
                    technician.max_active_tickets
                  ) || 5;

                const full =
                  activeCount >= maxTickets;

                const name =
                  technician.employees?.name ||
                  "Teknisi";

                const badge =
                  technician.employees?.badge;

                const disabled =
                  full &&
                  !["Done", "Close"].includes(
                    form.status
                  );

                return (
                  <option
                    key={technician.id}
                    value={String(technician.id)}
                    disabled={disabled}
                  >
                    {name}

                    {badge
                      ? ` — ${badge}`
                      : ""}

                    {` (${activeCount}/${maxTickets})`}

                    {full
                      ? " — PENUH"
                      : ""}
                  </option>
                );
              })}

            </select>


            <small
              style={{
                display: "block",
                marginTop: "6px",
                color: "#666",
              }}
            >
              Angka menunjukkan jumlah tiket
              aktif / maksimal tiket teknisi.
            </small>

          </div>


          {/* ==================================================
              PRIORITAS
          ================================================== */}

          <div className="form-group">

            <label>
              Prioritas
            </label>

            <select
              name="priority"
              value={form.priority}
              onChange={handleChange}
              disabled={
                editingTicket?.status === "Close"
              }
            >

              {priorities.map((priority) => (
                <option
                  key={priority}
                  value={priority}
                >
                  {priority}
                </option>
              ))}

            </select>

          </div>


          {/* ==================================================
              DESKRIPSI
          ================================================== */}

          <div className="form-group full">

            <label>
              Deskripsi / Keluhan
            </label>

            <textarea
              name="description"
              rows="5"
              value={form.description}
              onChange={handleChange}
              placeholder="Tuliskan detail permasalahan..."
              disabled={
                editingTicket?.status === "Close"
              }
            />

          </div>

        </div>


        {/* ======================================================
            INFO
        ====================================================== */}

        <div className="modal-info">

          💡 <strong>
            Informasi:
          </strong>{" "}

          Pelapor berasal dari data pegawai aktif.
          Teknisi berasal dari tabel teknisi aktif.
          Tiket aktif dihitung dari status Pending,
          Open, Assigned, dan Progress.
          Status Done dan Close tidak dihitung
          sebagai tiket aktif.

          <br />
          <br />

          🔢 <strong>
            Kode tiket:
          </strong>{" "}

          Kode tiket dibuat otomatis oleh database
          setelah tiket berhasil disimpan.

          <br />
          <br />

          📝 <strong>
            Log tiket:
          </strong>{" "}

          Setiap pembuatan dan perubahan tiket
          dicatat otomatis oleh database.

        </div>


        {/* ======================================================
            ERROR
        ====================================================== */}

        {error && (
          <div className="login-error">
            ⚠️ {error}
          </div>
        )}


        {/* ======================================================
            BUTTON
        ====================================================== */}

        <div className="modal-actions">

          <button
            type="button"
            className="secondary-button"
            onClick={closeModal}
            disabled={saving}
          >
            Kembali
          </button>


          {editingTicket?.status !== "Close" && (
            <button
              type="button"
              className="primary-button"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving
                ? "⏳ Menyimpan..."
                : editingTicket
                ? "💾 Simpan Perubahan"
                : "🎫 Simpan Tiket"}
            </button>
          )}

        </div>

      </Modal>

    </div>
  );
}

export default SemuaTiket;