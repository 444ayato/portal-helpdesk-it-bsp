import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import { supabase } from "../../lib/supabaseClient";
// Konstanta ticketing sekarang didefinisikan langsung di halaman.
// Tidak lagi mengambil data dari dummyData.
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

const ticketStatuses = [
  "Pending",
  "Open",
  "Assigned",
  "Progress",
  "Done",
  "Close",
];

function SemuaTiket() {
  // ============================================================
  // STATE
  // ============================================================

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
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ============================================================
  // STATUS WORKFLOW
  // ============================================================

  const STATUS_FLOW = [
    "Pending",
    "Open",
    "Assigned",
    "Progress",
    "Done",
    "Close",
  ];

  const getStatusIndex = (status) => {
    return STATUS_FLOW.indexOf(status);
  };

  const getAllowedNextStatuses = (currentStatus) => {
    const index = getStatusIndex(currentStatus);

    if (index < 0) {
      return STATUS_FLOW;
    }

    return STATUS_FLOW.slice(index);
  };

  const isTechnicianRequired = (status) => {
    return ["Assigned", "Progress", "Done", "Close"].includes(status);
  };

  // ============================================================
  // FORM
  // ============================================================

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

  const [form, setForm] = useState(emptyForm);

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
  // DEFAULT FORM
  // ============================================================

  const getDefaultForm = () => ({
    ...emptyForm,

    priority: priorities?.includes("Medium")
      ? "Medium"
      : priorities?.[0] || "Medium",

    status: ticketStatuses?.includes("Pending")
      ? "Pending"
      : ticketStatuses?.[0] || "Pending",
  });

  // ============================================================
  // FETCH TICKETS
  // ============================================================

  const fetchTickets = async () => {
    const { data, error } = await supabase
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

    if (error) {
      console.error(
        "Gagal mengambil data tiket:",
        error
      );

      setError(
        "Gagal mengambil data tiket dari database. " +
          error.message
      );

      setTickets([]);
      return;
    }

    setTickets(data || []);
  };

  // ============================================================
  // FETCH EMPLOYEES
  // ============================================================

  const fetchEmployees = async () => {
    const { data, error } = await supabase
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
  // LOAD DATA
  // ============================================================

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError("");

      await Promise.all([
        fetchTickets(),
        fetchEmployees(),
        fetchTechnicians(),
      ]);

      setLoading(false);
    };

    loadData();
  }, []);

  // ============================================================
  // FILTER
  // ============================================================

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return tickets;
    }

    return tickets.filter((ticket) =>
      Object.values(ticket)
        .map((value) =>
          value === null || value === undefined
            ? ""
            : String(value)
        )
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [tickets, search]);

  // ============================================================
  // UMUR TIKET
  // ============================================================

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

  // ============================================================
  // STATUS COUNT
  // ============================================================

  const statusCount = (status) =>
    tickets.filter(
      (ticket) => ticket.status === status
    ).length;

  // ============================================================
  // SUMMARY
  // ============================================================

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

  // ============================================================
  // HANDLE INPUT
  // ============================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // ============================================================
  // OPEN ADD MODAL
  // ============================================================

  const openAddModal = () => {
    setEditingTicket(null);
    setForm(getDefaultForm());
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  // ============================================================
  // OPEN EDIT MODAL
  // ============================================================

  const openEditModal = (ticket) => {
    // Tiket Close tidak boleh diedit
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

      reporter_employee_id:
        ticket.reporter_employee_id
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

  // ============================================================
  // DETAIL
  // ============================================================

  const handleDetail = (ticket) => {
    setSelectedTicket(ticket);
    setShowDetailModal(true);
  };

  // ============================================================
  // CLOSE MODAL
  // ============================================================

  const closeModal = () => {
    if (saving) {
      return;
    }

    setShowModal(false);
    setEditingTicket(null);
    setForm(getDefaultForm());
    setError("");
  };

  // ============================================================
  // GENERATE CODE
  // ============================================================

  const generateTicketCode = () => {
    const now = new Date();

    const year = now.getFullYear();

    const month = String(
      now.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      now.getDate()
    ).padStart(2, "0");

    const datePrefix =
      `${year}${month}${day}`;

    const todayTickets =
      tickets.filter((ticket) => {
        if (!ticket.created_at) {
          return false;
        }

        const date =
          new Date(ticket.created_at);

        if (
          Number.isNaN(date.getTime())
        ) {
          return false;
        }

        const ticketDate =
          `${date.getFullYear()}${String(
            date.getMonth() + 1
          ).padStart(2, "0")}${String(
            date.getDate()
          ).padStart(2, "0")}`;

        return ticketDate === datePrefix;
      });

    const number =
      todayTickets.length + 1;

    return (
      `TKT-${datePrefix}-${String(
        number
      ).padStart(3, "0")}`
    );
  };

  // ============================================================
  // REPORTER CHANGE
  // ============================================================

  const handleReporterChange = (e) => {
    const employeeId =
      e.target.value;

    const employee =
      employees.find(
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

      reporter:
        employee.name || "",

      reporter_employee_id:
        String(employee.id),

      department:
        employee.department || "",

      area:
        employee.area || "",
    }));

    setError("");
  };

  // ============================================================
  // TECHNICIAN NAME
  // ============================================================

  const getTechnicianName = (
    technicianId
  ) => {
    if (!technicianId) {
      return "-";
    }

    const technician =
      technicians.find(
        (item) =>
          String(item.id) ===
          String(technicianId)
      );

    if (!technician) {
      return "-";
    }

    return (
      technician.employees?.name ||
      "-"
    );
  };

  // ============================================================
  // ACTIVE TICKET COUNT
  // ============================================================

  const getTechnicianActiveTicketCount = (
    technicianId,
    excludeTicketId = null
  ) => {
    if (!technicianId) {
      return 0;
    }

    const activeStatuses = [
      "Pending",
      "Open",
      "Assigned",
      "Progress",
    ];

    return tickets.filter(
      (ticket) => {
        if (
          excludeTicketId &&
          String(ticket.id) ===
            String(excludeTicketId)
        ) {
          return false;
        }

        return (
          String(
            ticket.technician_id
          ) ===
            String(technicianId) &&
          activeStatuses.includes(
            ticket.status
          )
        );
      }
    ).length;
  };

  // ============================================================
  // CHANGE TECHNICIAN
  // ============================================================

  const handleTechnicianChange = (
    e
  ) => {
    const technicianId =
      e.target.value;

    if (!technicianId) {
      setForm((prev) => ({
        ...prev,
        technician_id: "",
      }));

      setError("");
      return;
    }

    if (
      !isValidUUID(
        technicianId
      )
    ) {
      setError(
        "ID teknisi tidak valid."
      );
      return;
    }

    const selected =
      technicians.find(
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

    if (
      selected.is_active === false
    ) {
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
      Number(
        selected.max_active_tickets
      ) || 5;

    if (
      activeCount >= maxTickets &&
      !["Done", "Close"].includes(
        form.status
      )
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
      technician_id:
        String(selected.id),
    }));

    setError("");
  };

  // ============================================================
  // CHANGE STATUS
  // ============================================================

  const handleStatusChange = (e) => {
    const newStatus =
      e.target.value;

    // ----------------------------------------------------------
    // CREATE
    // ----------------------------------------------------------

    if (!editingTicket) {
      setForm((prev) => ({
        ...prev,
        status: newStatus,
      }));

      setError("");
      return;
    }

    // ----------------------------------------------------------
    // EDIT
    // ----------------------------------------------------------

    const currentStatus =
      editingTicket.status;

    const currentIndex =
      getStatusIndex(
        currentStatus
      );

    const newIndex =
      getStatusIndex(
        newStatus
      );

    if (
      currentIndex === -1 ||
      newIndex === -1
    ) {
      setError(
        "Status tiket tidak valid."
      );
      return;
    }

    if (
      currentStatus === "Close"
    ) {
      setError(
        "Tiket yang sudah Close tidak dapat dibuka kembali."
      );
      return;
    }

    if (
      newIndex < currentIndex
    ) {
      setError(
        `Status tidak boleh mundur dari ${currentStatus} ke ${newStatus}.`
      );
      return;
    }

    setForm((prev) => ({
      ...prev,
      status: newStatus,
    }));

    setError("");
  };

  // ============================================================
  // VALIDATE STATUS
  // ============================================================

  const validateStatusTransition =
    () => {
      if (!form.status) {
        return "Status wajib dipilih.";
      }

      if (!editingTicket) {
        return null;
      }

      const currentStatus =
        editingTicket.status;

      const newStatus =
        form.status;

      if (
        currentStatus ===
        "Close"
      ) {
        return (
          "Tiket yang sudah Close tidak dapat diubah statusnya."
        );
      }

      const currentIndex =
        getStatusIndex(
          currentStatus
        );

      const newIndex =
        getStatusIndex(
          newStatus
        );

      if (
        currentIndex === -1 ||
        newIndex === -1
      ) {
        return (
          "Status tiket tidak valid."
        );
      }

      if (
        newIndex <
        currentIndex
      ) {
        return (
          `Status tidak boleh mundur dari ${currentStatus} ke ${newStatus}.`
        );
      }

      return null;
    };

  // ============================================================
  // VALIDATE TECHNICIAN
  // ============================================================

  const validateTechnician =
    () => {
      const requiresTechnician =
        isTechnicianRequired(
          form.status
        );

      if (
        requiresTechnician &&
        !form.technician_id
      ) {
        return (
          `Teknisi wajib dipilih ketika status ${form.status}.`
        );
      }

      if (
        !form.technician_id
      ) {
        return null;
      }

      if (
        !isValidUUID(
          form.technician_id
        )
      ) {
        return (
          "ID teknisi tidak valid."
        );
      }

      const technician =
        technicians.find(
          (item) =>
            String(item.id) ===
            String(
              form.technician_id
            )
        );

      if (!technician) {
        return (
          "Teknisi yang dipilih tidak ditemukan."
        );
      }

      if (
        technician.is_active ===
        false
      ) {
        return (
          "Teknisi yang dipilih sudah tidak aktif."
        );
      }

      const activeCount =
        getTechnicianActiveTicketCount(
          technician.id,
          editingTicket?.id || null
        );

      const maxTickets =
        Number(
          technician.max_active_tickets
        ) || 5;

      if (
        activeCount >= maxTickets &&
        !["Done", "Close"].includes(
          form.status
        )
      ) {
        const name =
          technician.employees
            ?.name ||
          "Teknisi tersebut";

        return (
          `${name} sudah menangani ${activeCount}/${maxTickets} tiket aktif. Silakan pilih teknisi lain.`
        );
      }

      return null;
    };

  // ============================================================
  // HANDLE SUBMIT
  // ============================================================

  const handleSubmit = async () => {
    setError("");
    setSuccess("");

    // ==========================================================
    // VALIDASI JUDUL
    // ==========================================================

    if (!form.title.trim()) {
      setError(
        "Judul tiket wajib diisi."
      );
      return;
    }

    // ==========================================================
    // VALIDASI PELAPOR
    // ==========================================================

    if (
      !form.reporter_employee_id
    ) {
      setError(
        "Pelapor wajib dipilih."
      );
      return;
    }

    if (
      !isValidUUID(
        form.reporter_employee_id
      )
    ) {
      setError(
        "ID pelapor tidak valid. Silakan pilih pelapor kembali."
      );
      return;
    }

    // ==========================================================
    // VALIDASI PRIORITAS
    // ==========================================================

    if (!form.priority) {
      setError(
        "Prioritas wajib dipilih."
      );
      return;
    }

    // ==========================================================
    // VALIDASI STATUS
    // ==========================================================

    const statusError =
      validateStatusTransition();

    if (statusError) {
      setError(statusError);
      return;
    }

    // ==========================================================
    // VALIDASI TEKNISI
    // ==========================================================

    const technicianError =
      validateTechnician();

    if (technicianError) {
      setError(
        technicianError
      );
      return;
    }

    // ==========================================================
    // CARI TEKNISI
    // ==========================================================

    let selectedTechnician = null;

    if (form.technician_id) {
      selectedTechnician =
        technicians.find(
          (technician) =>
            String(
              technician.id
            ) ===
            String(
              form.technician_id
            )
        );

      if (!selectedTechnician) {
        setError(
          "Teknisi tidak ditemukan."
        );
        return;
      }
    }

    // ==========================================================
    // CEK USER LOGIN
    // ==========================================================

    const {
      data: authData,
      error: authError,
    } =
      await supabase.auth.getUser();

    if (authError) {
      console.error(
        "Gagal mendapatkan user login:",
        authError
      );

      setError(
        "Tidak dapat membaca user login. " +
          authError.message
      );

      return;
    }

    const currentUser =
      authData?.user;

    if (!currentUser?.id) {
      setError(
        "Session login tidak ditemukan. Silakan login kembali."
      );
      return;
    }

    // ==========================================================
    // MULAI SIMPAN
    // ==========================================================

    setSaving(true);

    try {
      // ========================================================
      // FINAL TECHNICIAN ID
      // ========================================================

      const finalTechnicianId =
        selectedTechnician
          ? String(
              selectedTechnician.id
            )
          : null;

      // ========================================================
      // PAYLOAD
      // ========================================================
      //
      // CATATAN:
      //
      // Jangan mengirim action / performed_by / notes ke sini.
      //
      // ticket_logs dibuat OTOMATIS oleh trigger:
      //
      // trigger_create_ticket_log
      //
      // ========================================================

      const payload = {
        title:
          form.title.trim(),

        reporter:
          form.reporter.trim() ||
          null,

        reporter_employee_id:
          form.reporter_employee_id
            ? String(
                form.reporter_employee_id
              )
            : null,

        department:
          form.department.trim() ||
          null,

        area:
          form.area.trim() ||
          null,

        technician_id:
          finalTechnicianId,

        priority:
          form.priority,

        status:
          form.status,

        description:
          form.description.trim() ||
          null,
      };

      console.log(
        "PAYLOAD TIKET:",
        payload
      );

      // ========================================================
      // UPDATE
      // ========================================================

      if (editingTicket) {
        const updatePayload = {
          ...payload,

          closed_at:
            form.status === "Close"
              ? editingTicket.closed_at ||
                new Date().toISOString()
              : null,
        };

        console.log(
          "UPDATE TICKET:",
          updatePayload
        );

        const {
          data,
          error: updateError,
        } = await supabase
          .from("tickets")
          .update(updatePayload)
          .eq("id", editingTicket.id)
          .select()
          .single();

        if (updateError) {
          console.error(
            "Gagal update tiket:",
            updateError
          );

          setError(
            "Gagal mengubah tiket. " +
              updateError.message
          );

          return;
        }

        console.log(
          "TIKET BERHASIL DIUPDATE:",
          data
        );

        // Trigger database akan otomatis
        // membuat record ticket_logs.

        setSelectedTicket(data);

        setSuccess(
          `Tiket ${data.code} berhasil diperbarui.`
        );
      }

      // ========================================================
      // INSERT
      // ========================================================

      else {
        const code =
          generateTicketCode();

        const insertPayload = {
          ...payload,

          code,

          created_at:
            new Date().toISOString(),

          closed_at:
            form.status === "Close"
              ? new Date().toISOString()
              : null,

          created_by:
            currentUser.id,
        };

        console.log(
          "INSERT TICKET:",
          insertPayload
        );

        const {
          data,
          error: insertError,
        } = await supabase
          .from("tickets")
          .insert([
            insertPayload,
          ])
          .select()
          .single();

        if (insertError) {
          console.error(
            "Gagal menambah tiket:",
            insertError
          );

          setError(
            "Gagal menambah tiket. " +
              insertError.message
          );

          return;
        }

        console.log(
          "TIKET BERHASIL DIBUAT:",
          data
        );

        // Trigger database:
        //
        // create_ticket_log()
        //
        // akan otomatis membuat:
        //
        // action = CREATE
        // performed_by = NEW.created_by
        //
        // Jadi frontend tidak perlu
        // insert ke ticket_logs.

        setSuccess(
          `Tiket ${data.code} berhasil dibuat.`
        );
      }

      // ========================================================
      // REFRESH DATA
      // ========================================================

      await Promise.all([
        fetchTickets(),
        fetchTechnicians(),
      ]);

      // ========================================================
      // RESET
      // ========================================================

      setForm(
        getDefaultForm()
      );

      setEditingTicket(
        null
      );

      setShowModal(false);

    } catch (err) {
      console.error(
        "ERROR TIDAK TERDUGA:",
        err
      );

      setError(
        "Terjadi kesalahan saat menyimpan tiket. " +
          (err?.message || "")
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // DELETE
  // ============================================================

  const handleDelete = async (
    ticket
  ) => {
    if (deleting) {
      return;
    }

    if (
      ticket.status === "Close"
    ) {
      const confirmed =
        window.confirm(
          `Tiket ${ticket.code} sudah Close.\n\nApakah kamu benar-benar yakin ingin menghapus tiket ini?`
        );

      if (!confirmed) {
        return;
      }
    } else {
      const confirmed =
        window.confirm(
          `Apakah kamu yakin ingin menghapus tiket "${ticket.code}"?`
        );

      if (!confirmed) {
        return;
      }
    }

    setError("");
    setSuccess("");
    setDeleting(true);

    try {
      const {
        error: deleteError,
      } = await supabase
        .from("tickets")
        .delete()
        .eq("id", ticket.id);

      if (deleteError) {
        console.error(
          "Gagal menghapus tiket:",
          deleteError
        );

        setError(
          "Gagal menghapus tiket. " +
            deleteError.message
        );

        return;
      }

      await Promise.all([
        fetchTickets(),
        fetchTechnicians(),
      ]);

      setSuccess(
        `Tiket ${ticket.code} berhasil dihapus.`
      );

    } catch (err) {
      console.error(
        "ERROR DELETE:",
        err
      );

      setError(
        "Terjadi kesalahan saat menghapus tiket. " +
          (err?.message || "")
      );
    } finally {
      setDeleting(false);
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

      {error &&
        !showModal && (
          <div className="login-error">
            ⚠️ {error}
          </div>
        )}

      {/* ======================================================
          SUMMARY
      ====================================================== */}

      <div className="ticket-summary-grid">

        {cardData.map(
          (card) => (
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
          )
        )}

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
                setSearch(
                  e.target.value
                )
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
                      textAlign:
                        "center",
                      padding:
                        "30px",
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
                      textAlign:
                        "center",
                      padding:
                        "30px",
                    }}
                  >
                    Tidak ada tiket ditemukan.
                  </td>
                </tr>

              ) : (

                filtered.map(
                  (
                    ticket,
                    index
                  ) => {

                    const age =
                      getAge(
                        ticket.created_at
                      );

                    return (
                      <tr
                        key={
                          ticket.id
                        }
                      >

                        <td>
                          {index + 1}
                        </td>

                        <td>
                          <strong className="code-text">
                            {ticket.code}
                          </strong>
                        </td>

                        <td>
                          <strong>
                            {ticket.title}
                          </strong>
                        </td>

                        <td>
                          {ticket.reporter ||
                            "-"}
                        </td>

                        <td>
                          {ticket.department ||
                            "-"}
                        </td>

                        <td>
                          {ticket.area ||
                            "-"}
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
                                ticket.priority ||
                                ""
                              ).toLowerCase()
                            }`}
                          >
                            {
                              ticket.priority
                            }
                          </span>
                        </td>

                        <td>
                          <span
                            className={`ticket-status status-${(
                              ticket.status ||
                              ""
                            )
                              .toLowerCase()
                              .replace(
                                " ",
                                "-"
                              )}`}
                          >
                            {
                              ticket.status
                            }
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
                            {age >=
                              3 &&
                              "⚠️ "}

                            {age} hari
                          </div>
                        </td>

                        <td>

                          <div className="table-actions">

                            <button
                              type="button"
                              className="detail-button"
                              title="Lihat Detail"
                              onClick={() =>
                                handleDetail(
                                  ticket
                                )
                              }
                            >
                              👁️
                            </button>

                            <button
                              type="button"
                              className="edit-button"
                              title={
                                ticket.status ===
                                "Close"
                                  ? "Tiket Close tidak dapat diedit"
                                  : "Edit"
                              }
                              disabled={
                                ticket.status ===
                                "Close"
                              }
                              onClick={() =>
                                openEditModal(
                                  ticket
                                )
                              }
                            >
                              ✏️
                            </button>

                            <button
                              type="button"
                              className="delete-button"
                              title="Hapus"
                              disabled={
                                deleting
                              }
                              onClick={() =>
                                handleDelete(
                                  ticket
                                )
                              }
                            >
                              🗑️
                            </button>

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
          MODAL DETAIL
      ====================================================== */}

      <Modal
        isOpen={
          showDetailModal
        }
        title="🎫 Detail Tiket"
        onClose={() => {
          setShowDetailModal(
            false
          );

          setSelectedTicket(
            null
          );
        }}
        width="850px"
      >

        {selectedTicket && (
          <>

            <div className="form-grid two-column">

              <div className="form-group">
                <label>
                  Kode Tiket
                </label>

                <input
                  value={
                    selectedTicket.code ||
                    "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>
                  Status
                </label>

                <input
                  value={
                    selectedTicket.status ||
                    "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group full">
                <label>
                  Judul Tiket
                </label>

                <input
                  value={
                    selectedTicket.title ||
                    "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>
                  Pelapor
                </label>

                <input
                  value={
                    selectedTicket.reporter ||
                    "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>
                  Department
                </label>

                <input
                  value={
                    selectedTicket.department ||
                    "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>
                  Area
                </label>

                <input
                  value={
                    selectedTicket.area ||
                    "-"
                  }
                  readOnly
                />
              </div>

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

              <div className="form-group">
                <label>
                  Prioritas
                </label>

                <input
                  value={
                    selectedTicket.priority ||
                    "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>
                  Tanggal Dibuat
                </label>

                <input
                  value={
                    selectedTicket.created_at
                      ? new Date(
                          selectedTicket.created_at
                        ).toLocaleString(
                          "id-ID"
                        )
                      : "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>
                  Terakhir Diubah
                </label>

                <input
                  value={
                    selectedTicket.updated_at
                      ? new Date(
                          selectedTicket.updated_at
                        ).toLocaleString(
                          "id-ID"
                        )
                      : "-"
                  }
                  readOnly
                />
              </div>

              <div className="form-group">
                <label>
                  Tanggal Ditutup
                </label>

                <input
                  value={
                    selectedTicket.closed_at
                      ? new Date(
                          selectedTicket.closed_at
                        ).toLocaleString(
                          "id-ID"
                        )
                      : "-"
                  }
                  readOnly
                />
              </div>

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
                  setShowDetailModal(
                    false
                  );

                  setSelectedTicket(
                    null
                  );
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
                  ? editingTicket.code
                  : "AUTO"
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
              value={
                form.status
              }
              onChange={
                handleStatusChange
              }
              disabled={
                editingTicket?.status ===
                "Close"
              }
            >

              {!editingTicket ? (

                (
                  ticketStatuses?.length
                    ? ticketStatuses
                    : STATUS_FLOW
                ).map(
                  (status) => (
                    <option
                      key={
                        status
                      }
                      value={
                        status
                      }
                    >
                      {status}
                    </option>
                  )
                )

              ) : (

                getAllowedNextStatuses(
                  editingTicket.status
                ).map(
                  (status) => (
                    <option
                      key={
                        status
                      }
                      value={
                        status
                      }
                    >
                      {status}
                    </option>
                  )
                )

              )}

            </select>

            {editingTicket && (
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
              value={
                form.title
              }
              onChange={
                handleChange
              }
              placeholder="Masukkan judul tiket"
              disabled={
                editingTicket?.status ===
                "Close"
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
              value={
                form.reporter_employee_id
              }
              onChange={
                handleReporterChange
              }
              disabled={
                editingTicket?.status ===
                "Close"
              }
            >

              <option value="">
                Pilih pelapor
              </option>

              {employees.map(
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
                  </option>
                )
              )}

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
              value={
                form.department
              }
              onChange={
                handleChange
              }
              placeholder="Department"
              disabled={
                editingTicket?.status ===
                "Close"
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
              value={
                form.area
              }
              onChange={
                handleChange
              }
              disabled={
                editingTicket?.status ===
                "Close"
              }
            >

              <option value="">
                Pilih Area
              </option>

              {ticketAreas.map(
                (area) => (
                  <option
                    key={area}
                    value={area}
                  >
                    {area}
                  </option>
                )
              )}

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
              value={
                form.technician_id ||
                ""
              }
              onChange={
                handleTechnicianChange
              }
              disabled={
                editingTicket?.status ===
                "Close"
              }
            >

              <option value="">
                Tanpa Teknisi
              </option>

              {technicians.map(
                (technician) => {

                  const activeCount =
                    getTechnicianActiveTicketCount(
                      technician.id,
                      editingTicket?.id ||
                        null
                    );

                  const maxTickets =
                    Number(
                      technician.max_active_tickets
                    ) || 5;

                  const full =
                    activeCount >=
                    maxTickets;

                  const name =
                    technician
                      .employees
                      ?.name ||
                    "Teknisi";

                  const badge =
                    technician
                      .employees
                      ?.badge;

                  const disabled =
                    full &&
                    ![
                      "Done",
                      "Close",
                    ].includes(
                      form.status
                    );

                  return (
                    <option
                      key={
                        technician.id
                      }
                      value={String(
                        technician.id
                      )}
                      disabled={
                        disabled
                      }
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
                }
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
              Angka menunjukkan jumlah
              tiket aktif / maksimal tiket
              teknisi.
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
              value={
                form.priority
              }
              onChange={
                handleChange
              }
              disabled={
                editingTicket?.status ===
                "Close"
              }
            >

              {priorities.map(
                (priority) => (
                  <option
                    key={
                      priority
                    }
                    value={
                      priority
                    }
                  >
                    {priority}
                  </option>
                )
              )}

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
              value={
                form.description
              }
              onChange={
                handleChange
              }
              placeholder="Tuliskan detail permasalahan..."
              disabled={
                editingTicket?.status ===
                "Close"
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
          Status Done dan Close tidak dihitung sebagai
          tiket aktif.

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
            onClick={
              closeModal
            }
            disabled={
              saving
            }
          >
            Kembali
          </button>

          {editingTicket?.status !==
            "Close" && (
            <button
              type="button"
              className="primary-button"
              onClick={
                handleSubmit
              }
              disabled={
                saving
              }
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