import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import { supabase } from "../../lib/supabaseClient";

// ============================================================
// KONSTANTA TICKETING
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

// ============================================================
// DEPARTMENT BSP
// ============================================================
// Daftar ini menggunakan fungsi/departemen yang terdokumentasi
// dalam struktur organisasi BSP yang tersedia untuk publik,
// serta mempertahankan Finance dan ICT karena dua nilai tersebut
// memang sudah digunakan pada data employees saat ini.
//
// Jika nomenklatur resmi BSP diperbarui, daftar ini dapat
// disesuaikan tanpa mengubah alur ticketing.
//
// ============================================================

const BSP_DEPARTMENTS = [
  "Corporate Secretary",
  "Drilling and Workover",
  "External Affairs",
  "Exploration",
  "Exploitation",
  "Finance",
  "Finance, Information, Communication, and Technology",
  "Human Capital Management",
  "ICT",
  "Internal Audit",
  "Operation Support",
  "Production Operation",
  "Quality, Health, Safety, and Environment",
  "Strategy, Planning, and Risk Management",
  "Supply Chain Management",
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

  // Kartu status yang sedang dipilih untuk memfilter tabel.
  const [selectedStatus, setSelectedStatus] = useState("Total");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
  // STATUS HELPER
  // ============================================================

  const getStatusIndex = (status) => {
    return STATUS_FLOW.indexOf(status);
  };

  const getNextStatus = (currentStatus) => {
    const currentIndex = getStatusIndex(currentStatus);

    if (
      currentIndex < 0 ||
      currentIndex >= STATUS_FLOW.length - 1
    ) {
      return null;
    }

    return STATUS_FLOW[currentIndex + 1];
  };

  const isTechnicianRequired = (status) => {
    return [
      "Assigned",
      "Progress",
      "Done",
      "Close",
    ].includes(status);
  };

  const isTechnicianAllowed = (status) => {
    return isTechnicianRequired(status);
  };

  const getStatusDescription = (status) => {
    switch (status) {
      case "Pending":
        return "Tiket baru masuk dan belum diproses.";

      case "Open":
        return "Tiket sudah dibuka untuk ditangani, tetapi belum ditugaskan ke teknisi.";

      case "Assigned":
        return "Tiket sudah ditugaskan kepada teknisi.";

      case "Progress":
        return "Teknisi sedang mengerjakan tiket.";

      case "Done":
        return "Pekerjaan sudah selesai dan menunggu penutupan tiket.";

      case "Close":
        return "Tiket sudah ditutup.";

      default:
        return "";
    }
  };

  // ============================================================
  // DEFAULT FORM
  // ============================================================

  const getDefaultForm = () => ({
    ...emptyForm,
    priority: "Medium",
    status: "Pending",
  });

  // ============================================================
  // DEPARTMENT OPTIONS
  // ============================================================
  //
  // Daftar master BSP menjadi dasar dropdown.
  //
  // Jika ada department lama di tiket yang tidak ada di master,
  // tetap ditampilkan saat edit agar data lama tidak hilang.
  //
  // ============================================================

  const departmentOptions = useMemo(() => {
    const values = [...BSP_DEPARTMENTS];

    if (form.department?.trim()) {
      values.push(form.department.trim());
    }

    return [...new Set(values)].sort((a, b) =>
      a.localeCompare(b, "id")
    );
  }, [form.department]);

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
        "Gagal mengambil data tiket dari database. Silakan coba lagi."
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
        "Gagal mengambil data pegawai. Silakan coba lagi."
      );

      setEmployees([]);
      return;
    }

    setEmployees(data || []);
  };

  // ============================================================
  // FETCH TECHNICIANS
  // ============================================================
  //
  // HANYA mengambil dari tabel technicians yang aktif.
  //
  // Jadi pegawai biasa tidak otomatis muncul sebagai teknisi.
  //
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
        "Gagal mengambil data teknisi. Silakan coba lagi."
      );

      setTechnicians([]);
      return;
    }

    // Filter tambahan:
    // 1. technicians harus aktif
    // 2. harus punya employee_id
    // 3. harus punya relasi employee
    const activeTechnicians = (data || []).filter(
      (technician) =>
        technician?.is_active === true &&
        technician?.employee_id &&
        technician?.employees
    );

    setTechnicians(activeTechnicians);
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

    let result = tickets;

    // Total = semua tiket.
    // Kartu status = hanya tiket dengan status tersebut.
    if (selectedStatus !== "Total") {
      result = result.filter(
        (ticket) => ticket.status === selectedStatus
      );
    }

    if (!keyword) {
      return result;
    }

    return result.filter((ticket) =>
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
  }, [tickets, search, selectedStatus]);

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
    // Tiket Close tidak boleh diedit.
    if (ticket.status === "Close") {
      setError(
        "Tiket yang sudah Close tidak dapat diedit."
      );
      return;
    }

    const technicianAllowed =
      isTechnicianAllowed(ticket.status);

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

      // Pending dan Open HARUS belum memiliki teknisi
      technician_id:
        technicianAllowed && ticket.technician_id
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
  // REPORTER CHANGE
  // ============================================================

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

      setError("");
      return;
    }

    setForm((prev) => ({
      ...prev,

      reporter:
        employee.name || "",

      reporter_employee_id:
        String(employee.id),

      // Otomatis mengisi department dari pegawai.
      // User masih bisa memilih department lain
      // melalui dropdown bila diperlukan.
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
    technicianId,
    ticketStatus = null
  ) => {
    // Pending dan Open secara konsep belum memiliki teknisi.
    if (
      ticketStatus === "Pending" ||
      ticketStatus === "Open"
    ) {
      return "-";
    }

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
  //
  // Karena Pending dan Open belum memiliki teknisi,
  // beban teknisi hanya dihitung dari:
  //
  // Assigned + Progress
  //
  // Done dan Close tidak lagi dihitung.
  //
  // ============================================================

  const getTechnicianActiveTicketCount = (
    technicianId,
    excludeTicketId = null
  ) => {
    if (!technicianId) {
      return 0;
    }

    const activeStatuses = [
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

  const handleTechnicianChange = (e) => {
    const technicianId =
      e.target.value;

    // Teknisi hanya boleh dipilih mulai Assigned.
    if (
      !isTechnicianAllowed(
        form.status
      )
    ) {
      setForm((prev) => ({
        ...prev,
        technician_id: "",
      }));

      setError(
        "Teknisi baru dapat dipilih ketika status tiket Assigned atau setelahnya."
      );

      return;
    }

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
  // ADVANCE STATUS
  // ============================================================
  //
  // Tidak menggunakan dropdown.
  //
  // User hanya bisa menekan tombol untuk maju satu tahap.
  //
  // Pending  -> Open
  // Open     -> Assigned
  // Assigned -> Progress
  // Progress -> Done
  // Done     -> Close
  //
  // ============================================================

  const handleAdvanceStatus = () => {
    if (!editingTicket) {
      return;
    }

    const currentStatus =
      form.status;

    const nextStatus =
      getNextStatus(currentStatus);

    if (!nextStatus) {
      setError(
        "Tiket sudah berada pada status terakhir."
      );
      return;
    }

    // Kalau menuju Assigned atau setelahnya,
    // teknisi harus dipilih.
    if (
      isTechnicianRequired(
        nextStatus
      )
    ) {
      setForm((prev) => ({
        ...prev,
        status: nextStatus,
      }));

      setError(
        `Status berubah ke ${nextStatus}. Silakan pilih teknisi sebelum menyimpan.`
      );

      return;
    }

    setForm((prev) => ({
      ...prev,
      status: nextStatus,
      technician_id: "",
    }));

    setError("");
  };

  // ============================================================
  // VALIDATE STATUS
  // ============================================================

  const validateStatusTransition =
    () => {
      if (!form.status) {
        return "Status tiket wajib diisi.";
      }

      // Tiket baru selalu Pending.
      if (!editingTicket) {
        if (
          form.status !== "Pending"
        ) {
          return (
            "Tiket baru harus dimulai dari status Pending."
          );
        }

        return null;
      }

      const currentStatus =
        editingTicket.status;

      const newStatus =
        form.status;

      if (
        currentStatus === "Close"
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

      // Tidak boleh mundur.
      if (
        newIndex < currentIndex
      ) {
        return (
          `Status tidak boleh mundur dari ${currentStatus} ke ${newStatus}.`
        );
      }

      // Tidak boleh lompat.
      if (
        newIndex >
        currentIndex + 1
      ) {
        return (
          `Status hanya boleh maju satu tahap dari ${currentStatus} ke ${STATUS_FLOW[currentIndex + 1]}.`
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

      // Pending / Open tidak boleh memiliki teknisi.
      if (
        !requiresTechnician &&
        form.technician_id
      ) {
        return (
          `Status ${form.status} belum boleh memiliki teknisi.`
        );
      }

      // Assigned / Progress / Done / Close wajib punya teknisi.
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
        ["Assigned", "Progress"].includes(
          form.status
        )
      ) {
        const name =
          technician.employees?.name ||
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
    // VALIDASI DEPARTMENT
    // ==========================================================

    if (!form.department.trim()) {
      setError(
        "Department wajib dipilih."
      );
      return;
    }

    if (
      !departmentOptions.includes(
        form.department.trim()
      )
    ) {
      setError(
        "Department yang dipilih tidak valid."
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
    // TIKET BARU SELALU PENDING
    // ==========================================================

    if (
      !editingTicket &&
      form.status !== "Pending"
    ) {
      setError(
        "Tiket baru harus dimulai dari status Pending."
      );
      return;
    }

    // ==========================================================
    // CARI TEKNISI
    // ==========================================================

    let selectedTechnician = null;

    if (
      form.technician_id
    ) {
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
        "Tidak dapat membaca sesi login. Silakan login kembali."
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
      //
      // Pending / Open = selalu null.
      //
      // Assigned / Progress / Done / Close = ID teknisi.
      //
      // ========================================================

      const finalTechnicianId =
        isTechnicianRequired(
          form.status
        ) && selectedTechnician
          ? String(
              selectedTechnician.id
            )
          : null;

      // ========================================================
      // PAYLOAD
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
          form.department.trim(),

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

      // ========================================================
      // UPDATE
      // ========================================================

      if (editingTicket) {
        const {
          data,
          error: updateError,
        } = await supabase
          .from("tickets")
          .update(payload)
          .eq(
            "id",
            editingTicket.id
          )
          .select()
          .single();

        if (updateError) {
          console.error(
            "Gagal update tiket:",
            updateError
          );

          setError(
            "Gagal mengubah tiket. Silakan coba lagi."
          );

          return;
        }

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
        const insertPayload = {
          ...payload,

          // Database memiliki trigger untuk created_by
          // dan status. Nilai created_by dari client
          // tetap dikirim sesuai session login.
          created_at:
            new Date().toISOString(),

          created_by:
            currentUser.id,
        };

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
            "Gagal menambah tiket. Silakan coba lagi."
          );

          return;
        }

        // Trigger database:
        // create_ticket_log()
        //
        // otomatis membuat log CREATE.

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
        "Terjadi kesalahan saat menyimpan tiket. Silakan coba lagi."
      );
    } finally {
      setSaving(false);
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
            Semua Tiket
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

        {cardData.map((card) => {
          const isSelected =
            selectedStatus === card.label;

          return (
            <button
              type="button"
              className={`ticket-summary-card ${card.color}${
                isSelected
                  ? " selected"
                  : ""
              }`}
              key={card.label}
              onClick={() =>
                setSelectedStatus(
                  card.label
                )
              }
              aria-pressed={
                isSelected
              }
              title={
                card.label ===
                "Total"
                  ? "Tampilkan semua tiket"
                  : `Tampilkan tiket status ${card.label}`
              }
              style={{
                width: "100%",
                border: "none",
                font: "inherit",
                textAlign: "left",
                cursor: "pointer",
                appearance: "none",
                WebkitAppearance:
                  "none",
                outline: isSelected
                  ? "3px solid rgba(11, 92, 171, 0.18)"
                  : "none",
                outlineOffset:
                  "2px",
              }}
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
            </button>
          );
        })}

      </div>

      {/* ======================================================
          TABLE
      ====================================================== */}

      <section className="content-card">

        <div className="search-toolbar">

          <div>
            <div
              style={{
                fontSize: "13px",
                fontWeight: 700,
                color: "#475467",
                marginBottom: "8px",
              }}
            >
              Menampilkan:{" "}
              {selectedStatus ===
              "Total"
                ? "Semua Tiket"
                : `Tiket ${selectedStatus}`}
            </div>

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
                            ticket.technician_id,
                            ticket.status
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
                    selectedTicket.technician_id,
                    selectedTicket.status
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
              STATUS WORKFLOW
          ================================================== */}

          <div className="form-group">

            <label>
              Status
            </label>

            {/* Status tidak lagi dropdown.
                Status bergerak satu tahap melalui tombol. */}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <span
                className={`ticket-status status-${(
                  form.status ||
                  "Pending"
                )
                  .toLowerCase()
                  .replace(
                    " ",
                    "-"
                  )}`}
                style={{
                  display:
                    "inline-flex",
                  alignItems:
                    "center",
                  minHeight:
                    "36px",
                }}
              >
                {form.status}
              </span>

              {!editingTicket && (
                <span
                  style={{
                    fontSize:
                      "13px",
                    color:
                      "#667085",
                  }}
                >
                  Status awal tiket
                </span>
              )}

              {editingTicket &&
                form.status !==
                  "Close" && (
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={
                      handleAdvanceStatus
                    }
                    disabled={
                      saving
                    }
                    style={{
                      padding:
                        "8px 12px",
                    }}
                  >
                    Lanjut ke{" "}
                    {
                      getNextStatus(
                        form.status
                      )
                    }
                  </button>
                )}
            </div>

            <small
              style={{
                display:
                  "block",
                marginTop:
                  "8px",
                color:
                  "#667085",
                lineHeight:
                  1.5,
              }}
            >
              {getStatusDescription(
                form.status
              )}
            </small>

            <small
              style={{
                display:
                  "block",
                marginTop:
                  "6px",
                color:
                  "#667085",
                lineHeight:
                  1.5,
              }}
            >
              Alur: Pending → Open → Assigned → Progress → Done → Close
            </small>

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

            <select
              name="department"
              value={
                form.department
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
                Pilih Department
              </option>

              {departmentOptions.map(
                (department) => (
                  <option
                    key={
                      department
                    }
                    value={
                      department
                    }
                  >
                    {department}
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
                  "#667085",
                lineHeight:
                  1.5,
              }}
            >
            </small>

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
                  "Close" ||
                !isTechnicianAllowed(
                  form.status
                )
              }
            >

              {!isTechnicianAllowed(
                form.status
              ) ? (
                <option value="">
                  Belum ada teknisi
                </option>
              ) : (
                <>
                  <option value="">
                    Pilih Teknisi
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
                        [
                          "Assigned",
                          "Progress",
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
                </>
              )}

            </select>

            {!isTechnicianAllowed(
              form.status
            ) ? (
              <small
                style={{
                  display:
                    "block",
                  marginTop:
                    "6px",
                  color:
                    "#667085",
                  lineHeight:
                    1.5,
                }}
              >
                Teknisi belum ditentukan. Teknisi baru dipilih saat status Assigned.
              </small>
            ) : (
              <small
                style={{
                  display:
                    "block",
                  marginTop:
                    "6px",
                  color:
                    "#667085",
                  lineHeight:
                    1.5,
                }}
              >
                Angka menunjukkan jumlah tiket aktif / maksimal tiket teknisi.
              </small>
            )}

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

          💡{" "}
          <strong>
            Informasi:
          </strong>{" "}

          Pelapor berasal dari data pegawai aktif.

          <br />

          Teknisi hanya berasal dari tabel teknisi aktif.

          <br />

          Status Pending dan Open belum memiliki teknisi.

          <br />

          Status Assigned, Progress, Done, dan Close wajib memiliki teknisi.

          <br />

          Beban tiket aktif teknisi dihitung dari status Assigned dan Progress.

          <br />

          Status Done dan Close tidak dihitung sebagai tiket aktif.

          <br />

          <br />

          📝{" "}
          <strong>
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