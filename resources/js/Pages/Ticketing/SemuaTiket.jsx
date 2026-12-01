import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { router } from "@inertiajs/react";
import Modal from "@/Components/Modal";
import { useToast } from "@/Components/Toast";
import StatusBadge from "@/Components/ui/StatusBadge";
import { apiGet, apiPost, apiPut } from "@/Services/api";

// ============================================================
// KONSTANTA TICKETING
// ============================================================

const TICKET_AREAS = [
  "Head Office",
  "Plant",
  "Warehouse",
  "Workshop",
  "Site",
  "Other",
];

const PRIORITIES = ["Low", "Medium", "High", "Critical"];

const STATUS_FLOW = [
  "Pending",
  "Open",
  "Assigned",
  "Progress",
  "Done",
  "Close",
];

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

const ACTIVE_TICKET_STATUSES = ["Assigned", "Progress"];

const EMPTY_FORM = {
  title: "",
  category_id: "",
  reporter: "",
  reporter_employee_id: "",
  department: "",
  area: "",
  technician_id: "",
  priority: "Medium",
  status: "Pending",
  description: "",
  attachment: null,
};

// ============================================================
// HELPER DI LUAR KOMPONEN
// ============================================================

const isValidUUID = (value) => {
  if (!value) return false;

  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value)
  );
};

const isActiveValue = (value) => {
  if (value === true || value === 1) return true;

  const normalized = String(value ?? "").trim().toLowerCase();

  return ["1", "true", "yes", "active", "aktif"].includes(normalized);
};

const getErrorMessage = (error, fallback) => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.response?.data?.errors) {
    const validationErrors = error.response.data.errors;
    const firstError = Object.values(validationErrors).flat()[0];

    if (firstError) return firstError;
  }

  if (error?.message) return error.message;

  return fallback;
};

const normalizeStatus = (value) => {
  const normalized = String(value ?? "").trim().toLowerCase();

  return (
    STATUS_FLOW.find(
      (status) => status.toLowerCase() === normalized
    ) || String(value ?? "").trim()
  );
};

const getRowsFromResponse = (response, resourceName) => {
  const candidates = [
    response,
    response?.data,
    response?.data?.data,
    response?.[resourceName],
    response?.data?.[resourceName],
    response?.data?.data?.[resourceName],
  ];

  return candidates.find(Array.isArray) || [];
};

const getEntityFromResponse = (response, resourceName) => {
  const candidates = [
    response?.data,
    response?.[resourceName],
    response?.data?.[resourceName],
    response?.data?.data,
    response?.data?.data?.[resourceName],
    response,
  ];

  return (
    candidates.find(
      (candidate) =>
        candidate &&
        typeof candidate === "object" &&
        !Array.isArray(candidate) &&
        candidate.id !== undefined &&
        candidate.id !== null
    ) ||
    candidates.find(
      (candidate) =>
        candidate &&
        typeof candidate === "object" &&
        !Array.isArray(candidate) &&
        (candidate.code || candidate.title)
    ) ||
    null
  );
};

const formatDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getTicketAge = (createdAt) => {
  if (!createdAt) return 0;

  const created = new Date(createdAt);

  if (Number.isNaN(created.getTime())) return 0;

  return Math.max(
    0,
    Math.floor((Date.now() - created.getTime()) / (1000 * 60 * 60 * 24))
  );
};

const formatSlaDuration = (minutes) => {
  if (minutes === null || minutes === undefined || minutes === "") return "-";

  const totalMinutes = Math.max(0, Math.floor(Number(minutes)));
  if (!Number.isFinite(totalMinutes)) return "-";

  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const remainingMinutes = totalMinutes % 60;
  const parts = [];

  if (days > 0) parts.push(`${days} hari`);
  if (hours > 0) parts.push(`${hours} jam`);
  if (remainingMinutes > 0 || parts.length === 0) {
    parts.push(`${remainingMinutes} menit`);
  }

  return parts.join(" ");
};

const getSlaStatusStyle = (status) => {
  const normalized = String(status || "").toLowerCase();

  if (normalized === "aman" || normalized === "tepat waktu") {
    return { background: "#ecfdf3", color: "#027a48", border: "1px solid #abefc6" };
  }

  if (normalized === "hampir terlambat") {
    return { background: "#fffaeb", color: "#b54708", border: "1px solid #fedf89" };
  }

  if (normalized === "terlambat" || normalized === "selesai terlambat") {
    return { background: "#fef3f2", color: "#b42318", border: "1px solid #fecdca" };
  }

  return { background: "#f2f4f7", color: "#475467", border: "1px solid #eaecf0" };
};

const getSlaTimeDescription = (ticket) => {
  const status = String(ticket?.sla_status || "").toLowerCase();

  if (status === "terlambat" || status === "selesai terlambat") {
    return `Terlambat ${formatSlaDuration(ticket?.sla_overdue_minutes)}`;
  }

  if (status === "aman" || status === "hampir terlambat") {
    return `Sisa ${formatSlaDuration(ticket?.sla_remaining_minutes)}`;
  }

  if (status === "tepat waktu") return "Selesai sesuai target";

  return "-";
};

const createTicketCode = () => {
  const now = new Date();

  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");

  const time = [
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join("");

  const random = Math.random().toString(36).slice(2, 6).toUpperCase();

  return `TKT-${date}-${time}-${random}`;
};

// ============================================================
// KOMPONEN UTAMA
// ============================================================

function SemuaTiket({
  tickets: initialTickets = [],
  categories: initialCategories = [],
  employees: initialEmployees = [],
  technicians: initialTechnicians = [],
}) {
  const toast = useToast();
  const mountedRef = useRef(true);

  // ==========================================================
  // STATE
  // ==========================================================

  const [tickets, setTickets] = useState(initialTickets);
  const [categories, setCategories] = useState(initialCategories);
  const [employees, setEmployees] = useState(initialEmployees);
  const [technicians, setTechnicians] = useState(initialTechnicians);

  const [loading, setLoading] = useState(initialTickets.length === 0);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [editingTicket, setEditingTicket] = useState(null);

  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("Total");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const [error, setError] = useState("");
  const [form, setForm] = useState({ ...EMPTY_FORM });

  // ==========================================================
  // STATUS HELPER
  // ==========================================================

  const getStatusIndex = (status) => STATUS_FLOW.indexOf(status);

  const getNextStatus = (status) => {
    const index = getStatusIndex(status);

    if (index < 0 || index >= STATUS_FLOW.length - 1) {
      return null;
    }

    return STATUS_FLOW[index + 1];
  };

  const isTechnicianRequired = (status) => {
    return ["Assigned", "Progress", "Done", "Close"].includes(status);
  };

  const isTechnicianAllowed = (status) => {
    return isTechnicianRequired(status);
  };

  const getStatusDescription = (status) => {
    const descriptions = {
      Pending: "Tiket baru masuk dan belum diproses.",
      Open: "Tiket sudah dibuka untuk ditangani, tetapi belum ditugaskan ke teknisi.",
      Assigned: "Tiket sudah ditugaskan kepada teknisi.",
      Progress: "Teknisi sedang mengerjakan tiket.",
      Done: "Pekerjaan sudah selesai dan menunggu penutupan tiket.",
      Close: "Tiket sudah ditutup.",
    };

    return descriptions[status] || "";
  };

  // ==========================================================
  // DEPARTMENT OPTIONS
  // ==========================================================

  const departmentOptions = useMemo(() => {
    const values = [...BSP_DEPARTMENTS];

    if (form.department?.trim()) {
      values.push(form.department.trim());
    }

    return [...new Set(values)].sort((a, b) =>
      a.localeCompare(b, "id")
    );
  }, [form.department]);

  // ==========================================================
  // FETCH TICKETS
  // ==========================================================

  const fetchTickets = useCallback(async () => {
    const response = await apiGet("tickets");

    const rows = [...getRowsFromResponse(response, "tickets")];

    rows.sort(
      (a, b) =>
        new Date(b?.created_at || 0) - new Date(a?.created_at || 0)
    );

    if (mountedRef.current) {
      setTickets(rows);
    }

    return rows;
  }, []);

  // ==========================================================
  // FETCH PROBLEM CATEGORIES
  // ==========================================================

  const fetchCategories = useCallback(async () => {
    const response = await apiGet("problem-categories");
    const rows = getRowsFromResponse(response, "categories");

    const normalized = rows
      .filter((category) => category?.id && category?.name)
      .sort((a, b) => a.name.localeCompare(b.name, "id"));

    if (mountedRef.current) {
      setCategories(normalized);
    }

    return normalized;
  }, []);

  // ==========================================================
  // FETCH EMPLOYEES
  // ==========================================================

  const fetchEmployees = useCallback(async () => {
    const response = await apiGet("employees");

    const rows = getRowsFromResponse(response, "employees");
    const activeRows = rows.filter(
      (employee) =>
        employee?.is_active === undefined ||
        isActiveValue(employee.is_active)
    );

    if (mountedRef.current) {
      setEmployees(activeRows);
    }

    return activeRows;
  }, []);

  // ==========================================================
  // FETCH TECHNICIANS
  // ==========================================================

  const fetchTechnicians = useCallback(async () => {
    const response = await apiGet("technicians");

    const rows = getRowsFromResponse(response, "technicians");

    const normalized = rows
      .map((technician) => ({
        ...technician,

        is_active: isActiveValue(technician.is_active),

        max_active_tickets:
          Number(technician.max_active_tickets) || 5,

        employees:
          technician.employee_id && technician.employee_name
            ? {
                id: technician.employee_id,
                name: technician.employee_name,
                badge: technician.employee_badge || "",
                jabatan: technician.employee_jabatan || "",
                department: technician.employee_department || "",
                area: technician.employee_area || "",
                email: technician.employee_email || "",
              }
            : null,
      }))
      .filter(
        (technician) =>
          technician.is_active &&
          technician.employee_id &&
          technician.employees
      );

    if (mountedRef.current) {
      setTechnicians(normalized);
    }

    return normalized;
  }, []);

  // ==========================================================
  // LOAD DATA
  // ==========================================================

  const loadData = useCallback(async (showNotification = false) => {
    if (mountedRef.current) {
      setLoading(true);
    }

    const results = await Promise.allSettled([
      fetchTickets(),
      fetchCategories(),
      fetchEmployees(),
      fetchTechnicians(),
    ]);

    const failed = results.filter(
      (result) => result.status === "rejected"
    );

    if (failed.length > 0) {
      console.error("Sebagian data ticketing gagal dimuat:", failed);

      if (showNotification && mountedRef.current) {
        toast.error(
          "Sebagian data gagal diperbarui. Silakan periksa koneksi dan server."
        );
      }
    }

    if (mountedRef.current) {
      setLoading(false);
    }

    return failed.length === 0;
  }, [fetchTickets, fetchCategories, fetchEmployees, fetchTechnicians, toast]);

  useEffect(() => {
    mountedRef.current = true;

    const initialize = async () => {
      setLoading(true);

      const results = await Promise.allSettled([
        fetchTickets(),
        fetchCategories(),
        fetchEmployees(),
        fetchTechnicians(),
      ]);

      if (!mountedRef.current) return;

      const hasError = results.some(
        (result) => result.status === "rejected"
      );

      if (hasError) {
        console.error("Gagal memuat sebagian data ticketing:", results);

        toast.error(
          "Sebagian data ticketing gagal dimuat. Periksa koneksi Laravel."
        );
      }

      setLoading(false);
    };

    initialize();

    return () => {
      mountedRef.current = false;
    };
  }, [fetchTickets, fetchCategories, fetchEmployees, fetchTechnicians, toast]);

  // ==========================================================
  // FILTER TIKET
  // ==========================================================

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    let result = [...tickets];

    if (selectedStatus !== "Total") {
      result = result.filter(
        (ticket) =>
          normalizeStatus(ticket.status) === selectedStatus
      );
    }

    if (selectedCategory !== "all") {
      result = result.filter(
        (ticket) => String(ticket.category_id || ticket.category?.id || "") === String(selectedCategory)
      );
    }

    if (!keyword) return result;

    return result.filter((ticket) => {
      const technician = technicians.find(
        (item) =>
          String(item.id) === String(ticket.technician_id)
      );

      const searchableValues = [
        ticket.code,
        ticket.title,
        ticket.category?.name,
        ticket.reporter,
        ticket.department,
        ticket.area,
        ticket.priority,
        ticket.status,
        ticket.description,
        technician?.employees?.name,
        technician?.employee_name,
      ];

      return searchableValues
        .filter((value) => value !== null && value !== undefined)
        .join(" ")
        .toLowerCase()
        .includes(keyword);
    });
  }, [tickets, search, selectedStatus, selectedCategory, technicians]);

  // ==========================================================
  // STATISTIK STATUS
  // ==========================================================

  const statusCount = (status) => {
    return tickets.filter(
      (ticket) => normalizeStatus(ticket.status) === status
    ).length;
  };

  const cardData = useMemo(
    () => [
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
    ],
    [tickets]
  );

  // ==========================================================
  // FORM HANDLER
  // ==========================================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  // ==========================================================
  // OPEN ADD MODAL
  // ==========================================================

  const openAddModal = () => {
    setEditingTicket(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setShowModal(true);
  };

  // ==========================================================
  // OPEN EDIT MODAL
  // ==========================================================

  const openEditModal = (ticket) => {
    if (normalizeStatus(ticket.status) === "Close") {
      toast.warning("Tiket yang sudah Close tidak dapat diedit.");
      return;
    }

    const ticketStatus = normalizeStatus(ticket.status);
    const technicianAllowed = isTechnicianAllowed(ticketStatus);

    setEditingTicket(ticket);

    setForm({
      title: ticket.title || "",
      category_id: ticket.category_id || ticket.category?.id || "",
      reporter: ticket.reporter || "",

      reporter_employee_id: ticket.reporter_employee_id
        ? String(ticket.reporter_employee_id)
        : "",

      department: ticket.department || "",
      area: ticket.area || "",

      technician_id:
        technicianAllowed && ticket.technician_id
          ? String(ticket.technician_id)
          : "",

      priority: ticket.priority || "Medium",
      status: ticketStatus || "Pending",
      description: ticket.description || "",
    });

    setError("");
    setShowModal(true);
  };

  // ==========================================================
  // DETAIL TIKET
  // ==========================================================

  const handleDetail = (ticket) => {
    setSelectedTicket(ticket);
    setShowDetailModal(true);
  };

  const closeDetailModal = () => {
    setShowDetailModal(false);
    setSelectedTicket(null);
  };

  // ==========================================================
  // CLOSE FORM MODAL
  // ==========================================================

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingTicket(null);
    setForm({ ...EMPTY_FORM });
    setError("");
  };

  // ==========================================================
  // REPORTER CHANGE
  // ==========================================================

  const handleReporterChange = (event) => {
    const employeeId = event.target.value;

    const employee = employees.find(
      (item) => String(item.id) === String(employeeId)
    );

    if (!employee) {
      setForm((previous) => ({
        ...previous,
        reporter: "",
        reporter_employee_id: "",
        department: "",
        area: "",
      }));

      setError("");
      return;
    }

    setForm((previous) => ({
      ...previous,
      reporter: employee.name || "",
      reporter_employee_id: String(employee.id),
      department: employee.department || "",
      area: employee.area || "",
    }));

    setError("");
  };

  // ==========================================================
  // TECHNICIAN NAME
  // ==========================================================

  const getTechnicianName = (
    technicianId,
    ticketStatus = null
  ) => {
    if (
      normalizeStatus(ticketStatus) === "Pending" ||
      normalizeStatus(ticketStatus) === "Open"
    ) {
      return "-";
    }

    if (!technicianId) return "-";

    const technician = technicians.find(
      (item) => String(item.id) === String(technicianId)
    );

    if (!technician) return "-";

    return (
      technician.employees?.name ||
      technician.employee_name ||
      "-"
    );
  };

  // ==========================================================
  // JUMLAH TIKET AKTIF TEKNISI
  // ==========================================================

  const getTechnicianActiveTicketCount = (
    technicianId,
    excludeTicketId = null
  ) => {
    if (!technicianId) return 0;

    return tickets.filter((ticket) => {
      if (
        excludeTicketId &&
        String(ticket.id) === String(excludeTicketId)
      ) {
        return false;
      }

      return (
        String(ticket.technician_id) === String(technicianId) &&
        ACTIVE_TICKET_STATUSES.includes(normalizeStatus(ticket.status))
      );
    }).length;
  };

  // ==========================================================
  // CHANGE TECHNICIAN
  // ==========================================================

  const handleTechnicianChange = (event) => {
    const technicianId = event.target.value;

    if (!isTechnicianAllowed(form.status)) {
      setForm((previous) => ({
        ...previous,
        technician_id: "",
      }));

      setError(
        "Teknisi baru dapat dipilih ketika status tiket Assigned atau setelahnya."
      );

      return;
    }

    if (!technicianId) {
      setForm((previous) => ({
        ...previous,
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
        String(technician.id) === String(technicianId)
    );

    if (!selected) {
      setError(
        "Teknisi tidak ditemukan. Silakan pilih teknisi kembali."
      );
      return;
    }

    if (!selected.is_active) {
      setError("Teknisi yang dipilih tidak aktif.");
      return;
    }

    const activeCount = getTechnicianActiveTicketCount(
      selected.id,
      editingTicket?.id || null
    );

    const maxTickets =
      Number(selected.max_active_tickets) || 5;

    if (
      activeCount >= maxTickets &&
      ACTIVE_TICKET_STATUSES.includes(form.status)
    ) {
      const name =
        selected.employees?.name || "Teknisi tersebut";

      setError(
        `${name} sudah menangani ${activeCount}/${maxTickets} tiket aktif.`
      );

      return;
    }

    setForm((previous) => ({
      ...previous,
      technician_id: String(selected.id),
    }));

    setError("");
  };

  // ==========================================================
  // ADVANCE STATUS
  // ==========================================================

  const handleAdvanceStatus = () => {
    if (!editingTicket) return;

    const nextStatus = getNextStatus(form.status);

    if (!nextStatus) {
      setError("Tiket sudah berada pada status terakhir.");
      return;
    }

    if (isTechnicianRequired(nextStatus)) {
      setForm((previous) => ({
        ...previous,
        status: nextStatus,
      }));

      setError(
        `Status berubah ke ${nextStatus}. Silakan pilih teknisi sebelum menyimpan.`
      );

      return;
    }

    setForm((previous) => ({
      ...previous,
      status: nextStatus,
      technician_id: "",
    }));

    setError("");
  };

  // ==========================================================
  // VALIDASI PERUBAHAN STATUS
  // ==========================================================

  const validateStatusTransition = () => {
    if (!form.status) {
      return "Status tiket wajib diisi.";
    }

    if (!editingTicket) {
      if (form.status !== "Pending") {
        return "Tiket baru harus dimulai dari status Pending.";
      }

      return null;
    }

    const currentStatus = normalizeStatus(editingTicket.status);
    const newStatus = form.status;

    if (currentStatus === "Close") {
      return "Tiket yang sudah Close tidak dapat diubah statusnya.";
    }

    const currentIndex = getStatusIndex(currentStatus);
    const newIndex = getStatusIndex(newStatus);

    if (currentIndex === -1 || newIndex === -1) {
      return "Status tiket tidak valid.";
    }

    if (newIndex < currentIndex) {
      return `Status tidak boleh mundur dari ${currentStatus} ke ${newStatus}.`;
    }

    if (newIndex > currentIndex + 1) {
      return `Status hanya boleh maju satu tahap dari ${currentStatus} ke ${STATUS_FLOW[currentIndex + 1]}.`;
    }

    return null;
  };

  // ==========================================================
  // VALIDASI TEKNISI
  // ==========================================================

  const validateTechnician = () => {
    const requiresTechnician = isTechnicianRequired(form.status);

    if (!requiresTechnician && form.technician_id) {
      return `Status ${form.status} belum boleh memiliki teknisi.`;
    }

    if (requiresTechnician && !form.technician_id) {
      return `Teknisi wajib dipilih ketika status ${form.status}.`;
    }

    if (!form.technician_id) return null;

    if (!isValidUUID(form.technician_id)) {
      return "ID teknisi tidak valid.";
    }

    const technician = technicians.find(
      (item) => String(item.id) === String(form.technician_id)
    );

    if (!technician) {
      return "Teknisi yang dipilih tidak ditemukan.";
    }

    if (!technician.is_active) {
      return "Teknisi yang dipilih sudah tidak aktif.";
    }

    const activeCount = getTechnicianActiveTicketCount(
      technician.id,
      editingTicket?.id || null
    );

    const maxTickets =
      Number(technician.max_active_tickets) || 5;

    if (
      activeCount >= maxTickets &&
      ACTIVE_TICKET_STATUSES.includes(form.status)
    ) {
      const name =
        technician.employees?.name || "Teknisi tersebut";

      return `${name} sudah menangani ${activeCount}/${maxTickets} tiket aktif. Silakan pilih teknisi lain.`;
    }

    return null;
  };

  // ==========================================================
  // VALIDASI FORM
  // ==========================================================

  const validateForm = () => {
    if (!form.title.trim()) {
      return "Judul tiket wajib diisi.";
    }

    if (!form.reporter_employee_id) {
      return "Pelapor wajib dipilih.";
    }

    if (!isValidUUID(form.reporter_employee_id)) {
      return "ID pelapor tidak valid. Silakan pilih pelapor kembali.";
    }

    if (!form.department.trim()) {
      return "Department wajib dipilih.";
    }

    if (!departmentOptions.includes(form.department.trim())) {
      return "Department yang dipilih tidak valid.";
    }

    if (!form.priority) {
      return "Prioritas wajib dipilih.";
    }

    const statusError = validateStatusTransition();

    if (statusError) return statusError;

    const technicianError = validateTechnician();

    if (technicianError) return technicianError;

    if (!editingTicket && form.status !== "Pending") {
      return "Tiket baru harus dimulai dari status Pending.";
    }

    return null;
  };

  // ==========================================================
  // SIMPAN TIKET
  // ==========================================================

  const handleSubmit = async () => {
    if (saving) return;

    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    const selectedTechnician = form.technician_id
      ? technicians.find(
          (technician) =>
            String(technician.id) === String(form.technician_id)
        )
      : null;

    if (form.technician_id && !selectedTechnician) {
      setError("Teknisi tidak ditemukan.");
      return;
    }

    const finalTechnicianId =
      isTechnicianRequired(form.status) && selectedTechnician
        ? String(selectedTechnician.id)
        : null;

    const payload = {
      title: form.title.trim(),
      category_id: form.category_id || null,
      reporter: form.reporter.trim() || null,
      reporter_employee_id: String(form.reporter_employee_id),
      department: form.department.trim(),
      area: form.area.trim() || null,
      technician_id: finalTechnicianId,
      priority: form.priority,
      status: form.status,
      description: form.description.trim() || null,
      attachment: form.attachment || null,
    };

    setSaving(true);

    if (editingTicket) {
      const updateData =
        form.attachment instanceof File
          ? { ...payload, _method: "PUT" }
          : payload;
      const updateMethod =
        form.attachment instanceof File ? router.post : router.put;

      updateMethod(`/admin/semua-tiket/${editingTicket.id}`, updateData, {
        preserveScroll: true,
        onSuccess: () => {
          setShowModal(false);
          setEditingTicket(null);
          setForm({ ...EMPTY_FORM });
          setSaving(false);
          setError("");
        },
        onError: (errs) => {
          setSaving(false);
          const message = Object.values(errs)[0] || "Gagal memperbarui tiket.";
          setError(message);
          toast.error(message);
        },
      });
    } else {
      router.post(
        "/admin/semua-tiket",
        {
          ...payload,
          code: createTicketCode(),
        },
        {
          preserveScroll: true,
          onSuccess: () => {
            setShowModal(false);
            setEditingTicket(null);
            setForm({ ...EMPTY_FORM });
            setSaving(false);
            setError("");
          },
          onError: (errs) => {
            setSaving(false);
            const message = Object.values(errs)[0] || "Gagal membuat tiket.";
            setError(message);
            toast.error(message);
          },
        }
      );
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
          <div className="eyebrow">TICKETING</div>

          <h1>Semua Tiket</h1>

          <p>Kelola seluruh tiket IT Helpdesk.</p>
        </div>

        <button
          type="button"
          className="primary-button large"
          onClick={openAddModal}
          disabled={loading}
        >
          + Buat Tiket
        </button>
      </div>

      {/* ======================================================
          SUMMARY STATUS
      ====================================================== */}

      <div className="ticket-summary-grid">
        {cardData.map((card) => {
          const isSelected = selectedStatus === card.label;

          return (
            <button
              type="button"
              key={card.label}
              className={`ticket-summary-card ${card.color}${
                isSelected ? " selected" : ""
              }`}
              onClick={() => setSelectedStatus(card.label)}
              aria-pressed={isSelected}
              title={
                card.label === "Total"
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
                WebkitAppearance: "none",
                outline: isSelected
                  ? "3px solid rgba(11, 92, 171, 0.18)"
                  : "none",
                outlineOffset: "2px",
              }}
            >
              <div className="summary-icon">{card.icon}</div>

              <div>
                <strong>{card.value}</strong>
                <span>{card.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* ======================================================
          TABEL TIKET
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
              {selectedStatus === "Total"
                ? "Semua Tiket"
                : `Tiket ${selectedStatus}`}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <div className="search-box">
                <span aria-hidden="true">🔎</span>

                <input
                  type="search"
                  placeholder="Cari kode, judul, pelapor, kategori, teknisi..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Cari tiket"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(event) => setSelectedCategory(event.target.value)}
                aria-label="Filter kategori tiket"
                style={{ minWidth: "190px" }}
              >
                <option value="all">Semua Kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={String(category.id)}>
                    {category.name}
                  </option>
                ))}
              </select>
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
                <th>Kategori</th>
                <th>Pelapor</th>
                <th>Department</th>
                <th>Area</th>
                <th>Teknisi</th>
                <th>Prioritas</th>
                <th>Status</th>
                <th>Umur Tiket</th>
                <th>SLA</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="13"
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
                    colSpan="13"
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
                  const age = getTicketAge(ticket.created_at);

                  const priorityClass = (
                    ticket.priority || ""
                  ).toLowerCase();

                  const displayStatus = normalizeStatus(ticket.status);
                  const statusClass = displayStatus
                    .toLowerCase()
                    .replace(/\s+/g, "-");

                  return (
                    <tr key={ticket.id}>
                      <td>{index + 1}</td>

                      <td>
                        <strong className="code-text">
                          {ticket.code || "-"}
                        </strong>
                      </td>

                      <td>
                        <strong>{ticket.title || "-"}</strong>
                      </td>

                      <td>{ticket.category?.name || "-"}</td>

                      <td>{ticket.reporter || "-"}</td>

                      <td>{ticket.department || "-"}</td>

                      <td>{ticket.area || "-"}</td>

                      <td>
                        {getTechnicianName(
                          ticket.technician_id,
                          ticket.status
                        )}
                      </td>

                      <td>
                        <span className={`priority ${priorityClass}`}>
                          {ticket.priority || "-"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`ticket-status status-${statusClass}`}
                        >
                          {displayStatus || "-"}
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
                        <div style={{ minWidth: "125px" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              padding: "4px 8px",
                              borderRadius: "999px",
                              fontSize: "11px",
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                              ...getSlaStatusStyle(ticket.sla_status),
                            }}
                          >
                            {ticket.sla_status || "Belum tersedia"}
                          </span>
                          <div
                            style={{
                              marginTop: "5px",
                              color: "#667085",
                              fontSize: "11px",
                              lineHeight: 1.4,
                            }}
                          >
                            {getSlaTimeDescription(ticket)}
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="detail-button"
                            title="Lihat Detail"
                            aria-label={`Lihat detail tiket ${ticket.code || ""}`}
                            onClick={() => handleDetail(ticket)}
                          >
                            👁️
                          </button>

                          <button
                            type="button"
                            className="edit-button"
                            title={
                              normalizeStatus(ticket.status) === "Close"
                                ? "Tiket Close tidak dapat diedit"
                                : "Edit tiket"
                            }
                            aria-label={`Edit tiket ${ticket.code || ""}`}
                            disabled={normalizeStatus(ticket.status) === "Close"}
                            onClick={() => openEditModal(ticket)}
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

        {!loading && (
          <div
            style={{
              padding: "12px 16px",
              color: "#667085",
              fontSize: "13px",
            }}
          >
            Menampilkan {filtered.length} dari {tickets.length} tiket.
          </div>
        )}
      </section>

      {/* ======================================================
          MODAL DETAIL TIKET
      ====================================================== */}

      <Modal
        isOpen={showDetailModal}
        title="Detail Tiket"
        onClose={closeDetailModal}
        width="800px"
      >
        {selectedTicket && (
          <div className="space-y-4 text-slate-800" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {/* Header info box with vertical divider | */}
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "16px" }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "8px" }}>
                <span style={{ fontFamily: "monospace", fontSize: "14px", fontWeight: 700, color: "#0f172a", letterSpacing: "0.5px" }}>
                  {selectedTicket.code || "-"}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <StatusBadge type="status" value={selectedTicket.status} />
                  <StatusBadge type="priority" value={selectedTicket.priority} />
                </div>
              </div>

              <h3 style={{ margin: "4px 0 8px", fontSize: "16px", fontWeight: 700, color: "#0f172a", lineHeight: 1.4 }}>
                {selectedTicket.title || "(Tanpa Judul)"}
              </h3>

              {/* Applicant Info with vertical separator | */}
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", fontSize: "12px", color: "#475569", paddingTop: "8px", borderTop: "1px solid #e2e8f0" }}>
                <span style={{ fontWeight: 600, color: "#1e293b" }}>
                  {selectedTicket.reporter || "Anonim"}
                </span>
                <span style={{ color: "#cbd5e1" }}>|</span>
                <span>{selectedTicket.department || "-"}</span>
                <span style={{ color: "#cbd5e1" }}>|</span>
                <span>{selectedTicket.area || "-"}</span>
              </div>
            </div>

            {/* Read-only info grid */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "12px",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "16px",
              fontSize: "12px",
            }}>
              <div>
                <span style={{ display: "block", color: "#64748b", marginBottom: "2px" }}>Kategori Masalah</span>
                <strong style={{ color: "#0f172a" }}>{selectedTicket.category?.name || "-"}</strong>
              </div>

              <div>
                <span style={{ display: "block", color: "#64748b", marginBottom: "2px" }}>Teknisi Penanggung Jawab</span>
                <strong style={{ color: "#0f172a" }}>
                  {getTechnicianName(selectedTicket.technician_id, selectedTicket.status)}
                </strong>
              </div>

              <div>
                <span style={{ display: "block", color: "#64748b", marginBottom: "2px" }}>Target SLA</span>
                <strong style={{ color: "#0f172a" }} className="tabular-nums">
                  {selectedTicket.sla_target_hours !== null && selectedTicket.sla_target_hours !== undefined
                    ? `${selectedTicket.sla_target_hours} jam`
                    : "-"}
                </strong>
              </div>

              <div>
                <span style={{ display: "block", color: "#64748b", marginBottom: "2px" }}>Status SLA</span>
                <StatusBadge type="sla" value={selectedTicket.sla_status || "Belum tersedia"} />
              </div>

              <div>
                <span style={{ display: "block", color: "#64748b", marginBottom: "2px" }}>Batas Waktu SLA</span>
                <strong style={{ color: "#0f172a", fontFamily: "monospace" }} className="tabular-nums">
                  {formatDate(selectedTicket.sla_due_at)}
                </strong>
              </div>

              <div>
                <span style={{ display: "block", color: "#64748b", marginBottom: "2px" }}>Sisa / Keterlambatan SLA</span>
                <strong style={{ color: "#0f172a" }}>{getSlaTimeDescription(selectedTicket)}</strong>
              </div>

              <div>
                <span style={{ display: "block", color: "#64748b", marginBottom: "2px" }}>Waktu Dibuat</span>
                <span style={{ color: "#334155" }} className="tabular-nums">{formatDate(selectedTicket.created_at)}</span>
              </div>

              <div>
                <span style={{ display: "block", color: "#64748b", marginBottom: "2px" }}>Terakhir Diperbarui</span>
                <span style={{ color: "#334155" }} className="tabular-nums">{formatDate(selectedTicket.updated_at)}</span>
              </div>

              {selectedTicket.closed_at && (
                <div>
                  <span style={{ display: "block", color: "#64748b", marginBottom: "2px" }}>Waktu Ditutup</span>
                  <span style={{ color: "#334155" }} className="tabular-nums">{formatDate(selectedTicket.closed_at)}</span>
                </div>
              )}
            </div>

            {/* Description */}
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px", fontSize: "12px" }}>
              <span style={{ display: "block", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>Deskripsi / Keluhan</span>
              <p style={{ margin: 0, fontSize: "13px", color: "#0f172a", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                {selectedTicket.description || "Tidak ada deskripsi keluhan."}
              </p>
            </div>

            {/* Attachment */}
            {selectedTicket.attachment_path && (
              <div style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px" }}>
                <span style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#475569", marginBottom: "8px" }}>
                  📎 Lampiran Bukti
                </span>
                {/\.(jpg|jpeg|png)$/i.test(selectedTicket.attachment_path) ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <img
                      src={`/storage/${selectedTicket.attachment_path}`}
                      alt="Lampiran Bukti"
                      style={{ maxHeight: "280px", borderRadius: "6px", border: "1px solid #e2e8f0", objectFit: "contain" }}
                    />
                    <a
                      href={`/storage/${selectedTicket.attachment_path}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ alignSelf: "flex-start", fontSize: "12px", color: "#0284c7", fontWeight: 500, textDecoration: "underline" }}
                    >
                      🔍 Buka Ukuran Penuh
                    </a>
                  </div>
                ) : (
                  <a
                    href={`/storage/${selectedTicket.attachment_path}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "8px 12px",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: "#1e293b",
                      background: "#f1f5f9",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      textDecoration: "none",
                    }}
                  >
                    📄 Unduh / Buka Dokumen Lampiran (PDF)
                  </a>
                )}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "8px" }}>
              <button
                type="button"
                className="secondary-button"
                onClick={closeDetailModal}
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ======================================================
          MODAL TAMBAH / EDIT TIKET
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
          {/* KODE TIKET */}

          <div className="form-group">
            <label>Kode Tiket</label>

            <input
              value={
                editingTicket
                  ? editingTicket.code || "-"
                  : "AUTO"
              }
              readOnly
            />
          </div>

          {/* STATUS */}

          <div className="form-group">
            <label>Status</label>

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
                  form.status || "Pending"
                )
                  .toLowerCase()
                  .replace(/\s+/g, "-")}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  minHeight: "36px",
                }}
              >
                {form.status}
              </span>

              {!editingTicket && (
                <span
                  style={{
                    fontSize: "13px",
                    color: "#667085",
                  }}
                >
                  Status awal tiket
                </span>
              )}

              {editingTicket && form.status !== "Close" && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleAdvanceStatus}
                  disabled={saving}
                  style={{
                    padding: "8px 12px",
                  }}
                >
                  Lanjut ke {getNextStatus(form.status)}
                </button>
              )}
            </div>

            <small
              style={{
                display: "block",
                marginTop: "8px",
                color: "#667085",
                lineHeight: 1.5,
              }}
            >
              {getStatusDescription(form.status)}
            </small>

            <small
              style={{
                display: "block",
                marginTop: "6px",
                color: "#667085",
                lineHeight: 1.5,
              }}
            >
              Alur: Pending → Open → Assigned → Progress → Done → Close
            </small>
          </div>

          {/* JUDUL */}

          <div className="form-group full">
            <label>Judul Tiket</label>

            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Masukkan judul tiket"
              disabled={saving}
            />
          </div>

          {/* KATEGORI MASALAH */}

          <div className="form-group">
            <label>Kategori Masalah</label>
            <select
              name="category_id"
              value={form.category_id || ""}
              onChange={handleChange}
              disabled={saving}
            >
              <option value="">Pilih Kategori (opsional)</option>
              {categories.map((category) => (
                <option key={category.id} value={String(category.id)}>
                  {category.name}
                </option>
              ))}
            </select>
            <small
              style={{
                display: "block",
                marginTop: "6px",
                color: "#667085",
                lineHeight: 1.5,
              }}
            >
              Pilih kategori yang paling sesuai dengan permasalahan tiket.
            </small>
          </div>

          {/* PELAPOR */}

          <div className="form-group">
            <label>Pelapor</label>

            <select
              value={form.reporter_employee_id}
              onChange={handleReporterChange}
              disabled={saving}
            >
              <option value="">Pilih pelapor</option>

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

          {/* DEPARTMENT */}

          <div className="form-group">
            <label>Department</label>

            <select
              name="department"
              value={form.department}
              onChange={handleChange}
              disabled={saving}
            >
              <option value="">Pilih Department</option>

              {departmentOptions.map((department) => (
                <option
                  key={department}
                  value={department}
                >
                  {department}
                </option>
              ))}
            </select>
          </div>

          {/* AREA */}

          <div className="form-group">
            <label>Area</label>

            <select
              name="area"
              value={form.area}
              onChange={handleChange}
              disabled={saving}
            >
              <option value="">Pilih Area</option>

              {TICKET_AREAS.map((area) => (
                <option
                  key={area}
                  value={area}
                >
                  {area}
                </option>
              ))}
            </select>
          </div>

          {/* TEKNISI */}

          <div className="form-group">
            <label>Teknisi</label>

            <select
              name="technician_id"
              value={form.technician_id || ""}
              onChange={handleTechnicianChange}
              disabled={
                saving || !isTechnicianAllowed(form.status)
              }
            >
              {!isTechnicianAllowed(form.status) ? (
                <option value="">Belum ada teknisi</option>
              ) : (
                <>
                  <option value="">Pilih Teknisi</option>

                  {technicians.map((technician) => {
                    const activeCount =
                      getTechnicianActiveTicketCount(
                        technician.id,
                        editingTicket?.id || null
                      );

                    const maxTickets =
                      Number(technician.max_active_tickets) || 5;

                    const full = activeCount >= maxTickets;

                    const name =
                      technician.employees?.name || "Teknisi";

                    const disabled =
                      full &&
                      ACTIVE_TICKET_STATUSES.includes(form.status) &&
                      String(form.technician_id) !==
                        String(technician.id);

                    return (
                      <option
                        key={technician.id}
                        value={String(technician.id)}
                        disabled={disabled}
                      >
                        {name} ({activeCount}/{maxTickets})
                        {full ? " — PENUH" : ""}
                      </option>
                    );
                  })}
                </>
              )}
            </select>

            {!isTechnicianAllowed(form.status) ? (
              <small
                style={{
                  display: "block",
                  marginTop: "6px",
                  color: "#667085",
                  lineHeight: 1.5,
                }}
              >
                Teknisi belum ditentukan. Teknisi baru dipilih saat status Assigned.
              </small>
            ) : (
              <small
                style={{
                  display: "block",
                  marginTop: "6px",
                  color: "#667085",
                  lineHeight: 1.5,
                }}
              >
                Angka menunjukkan jumlah tiket aktif / maksimal tiket teknisi.
              </small>
            )}
          </div>

          {/* PRIORITAS */}

          <div className="form-group">
            <label>Prioritas</label>

            <select
              name="priority"
              value={form.priority}
              onChange={handleChange}
              disabled={saving}
            >
              {PRIORITIES.map((priority) => (
                <option
                  key={priority}
                  value={priority}
                >
                  {priority}
                </option>
              ))}
            </select>
          </div>

          {/* DESKRIPSI */}

          <div className="form-group full">
            <label>Deskripsi / Keluhan</label>

            <textarea
              name="description"
              rows="5"
              value={form.description}
              onChange={handleChange}
              placeholder="Tuliskan detail permasalahan..."
              disabled={saving}
            />
          </div>

          {/* LAMPIRAN */}
          <div className="form-group full">
            <label>Lampiran Bukti (Opsional - JPG, PNG, PDF maks 2MB)</label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setForm((prev) => ({ ...prev, attachment: file }));
              }}
              disabled={saving}
              style={{ padding: "8px" }}
            />
            {form.attachment && (
              <small style={{ color: "#2563eb", marginTop: "4px", display: "block" }}>
                File terpilih: {form.attachment.name} ({(form.attachment.size / 1024).toFixed(1)} KB)
              </small>
            )}
            {editingTicket?.attachment_path && !form.attachment && (
              <small style={{ color: "#6b7280", marginTop: "4px", display: "block" }}>
                Lampiran saat ini:{" "}
                <a
                  href={`/storage/${editingTicket.attachment_path}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "#2563eb", textDecoration: "underline" }}
                >
                  Lihat lampiran
                </a>
              </small>
            )}
          </div>
        </div>

        {/* INFORMASI */}

        <div className="modal-info">
          💡 <strong>Informasi:</strong>

          <br />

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

          📝 <strong>Log tiket:</strong>{" "}
          Setiap pembuatan dan perubahan tiket dicatat otomatis oleh database.
        </div>

        {/* VALIDASI FORM */}

        {error && (
          <div
            className="login-error"
            role="alert"
            aria-live="assertive"
            style={{
              marginTop: "14px",
              overflowWrap: "anywhere",
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {/* TOMBOL */}

        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={closeModal}
            disabled={saving}
          >
            Kembali
          </button>

          {normalizeStatus(editingTicket?.status) !== "Close" && (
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
