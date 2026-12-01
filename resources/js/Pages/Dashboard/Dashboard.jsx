import { useEffect, useMemo, useRef, useState } from "react";
import { router } from "@inertiajs/react";
import StatusBadge from "@/Components/ui/StatusBadge";
import { apiGet } from "@/Services/api";

import "./Dashboard.css";



const STATUS_FLOW = [

  "Pending",

  "Open",

  "Assigned",

  "Progress",

  "Done",

  "Close",

];



const STATUS_META = {

  Pending: {

    label: "Pending",

    tone: "pending",

    mark: "01",

  },

  Open: {

    label: "Open",

    tone: "open",

    mark: "02",

  },

  Assigned: {

    label: "Assigned",

    tone: "assigned",

    mark: "03",

  },

  Progress: {

    label: "Progress",

    tone: "progress",

    mark: "04",

  },

  Done: {

    label: "Done",

    tone: "done",

    mark: "05",

  },

  Close: {

    label: "Close",

    tone: "close",

    mark: "06",

  },

};



const PRIORITY_META = [

  {

    key: "Low",

    label: "Low",

    tone: "low",

  },

  {

    key: "Medium",

    label: "Medium",

    tone: "medium",

  },

  {

    key: "High",

    label: "High",

    tone: "high",

  },

  {

    key: "Critical",

    label: "Critical",

    tone: "critical",

  },

];



function formatDate(date) {

  return date.toLocaleDateString(

    "id-ID",

    {

      weekday: "long",

      day: "numeric",

      month: "long",

      year: "numeric",

    }

  );

}



function getTodayString() {

  const now = new Date();



  const year =

    now.getFullYear();



  const month = String(

    now.getMonth() + 1

  ).padStart(2, "0");



  const day = String(

    now.getDate()

  ).padStart(2, "0");



  return `${year}-${month}-${day}`;

}



function getTicketAge(createdAt) {

  if (!createdAt) {

    return 0;

  }



  const created =

    new Date(createdAt);



  if (

    Number.isNaN(

      created.getTime()

    )

  ) {

    return 0;

  }



  const diff = Math.floor(

    (

      Date.now() -

      created.getTime()

    ) /

    (1000 * 60 * 60 * 24)

  );



  return Math.max(

    diff,

    0

  );

}



function getStatusMeta(status) {

  return (

    STATUS_META[status] || {

      label: status || "-",

      tone: "default",

      mark: "--",

    }

  );

}



function getTechnicianLoadStatus(

  count,

  maxTickets

) {

  const max =

    Number(maxTickets) || 5;



  if (count >= max) {

    return {

      label: "Maksimal",

      tone: "danger",

    };

  }



  if (

    count >=

    max * 0.6

  ) {

    return {

      label: "Hampir penuh",

      tone: "warning",

    };

  }



  return {

    label: "Normal",

    tone: "success",

  };

}



function getRowsFromApiResponse(result, resourceName) {

  if (Array.isArray(result)) {

    return result;

  }



  const candidates = [

    result?.[resourceName],

    result?.data,

    result?.data?.[resourceName],

    result?.data?.data,

  ];



  return candidates.find(Array.isArray) || [];

}



function normalizeTicketStatus(status) {

  const value = String(status || "").trim().toLowerCase();



  return STATUS_FLOW.find(

    (item) => item.toLowerCase() === value

  ) || String(status || "").trim();

}



function normalizePriority(priority) {

  const value = String(priority || "").trim().toLowerCase();



  return PRIORITY_META.find(

    (item) => item.key.toLowerCase() === value

  )?.key || String(priority || "").trim();

}



function getTechnicianDisplayName(technician) {

  return (

    technician?.employee_name ||

    technician?.employee?.name ||

    technician?.employees?.name ||

    technician?.name ||

    "Teknisi"

  );

}



function getTechnicianPosition(technician) {

  return (

    technician?.employee_position ||

    technician?.employee_jabatan ||

    technician?.position ||

    technician?.jabatan ||
    technician?.employee?.position ||
    technician?.employee?.jabatan ||
    technician?.employees?.jabatan ||
    "Teknisi IT"
  );
}

function getTicketAgeInDays(createdAt) {
  if (!createdAt) return 0;
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return 0;
  return Math.floor(Math.max(0, Date.now() - created.getTime()) / (1000 * 60 * 60 * 24));
}

function SlaDonutChart({ counts, loading }) {
  const items = [
    { label: "Aman", value: counts.Aman || 0, color: "#10b981", bg: "#ecfdf5" },
    { label: "Hampir Terlambat", value: counts["Hampir Terlambat"] || 0, color: "#f59e0b", bg: "#fffbeb" },
    { label: "Terlambat", value: counts.Terlambat || 0, color: "#ef4444", bg: "#fef2f2" },
    { label: "Tepat Waktu", value: counts["Tepat Waktu"] || 0, color: "#0284c7", bg: "#f0f9ff" },
    { label: "Selesai Terlambat", value: counts["Selesai Terlambat"] || 0, color: "#be123c", bg: "#fff1f2" },
  ];

  const total = items.reduce((sum, item) => sum + item.value, 0);
  const radius = 64;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-around", gap: "24px", padding: "16px 8px" }}>
      <div style={{ position: "relative", width: "170px", height: "170px", flexShrink: 0 }}>
        <svg viewBox="0 0 170 170" width="170" height="170" style={{ transform: "rotate(-90deg)" }}>
          <circle
            cx="85"
            cy="85"
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {!loading && total > 0 && items.map((item) => {
            if (item.value === 0) return null;
            const sliceLength = (item.value / total) * circumference;
            const strokeDasharray = `${sliceLength} ${circumference}`;
            const strokeDashoffset = -accumulated;
            accumulated += sliceLength;
            return (
              <circle
                key={item.label}
                cx="85"
                cy="85"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                style={{ transition: "stroke-dasharray 0.4s ease" }}
              />
            );
          })}
        </svg>
        <div style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}>
          <strong style={{ fontSize: "24px", fontWeight: 700, color: "#0f172a", lineHeight: 1 }} className="tabular-nums">
            {loading ? "â€”" : total}
          </strong>
          <span style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>Total SLA</span>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "8px", minWidth: "220px", flex: "1 1 240px" }}>
        {items.map((item) => {
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          return (
            <div
              key={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 12px",
                borderRadius: "6px",
                background: item.value > 0 ? item.bg : "#f8fafc",
                border: `1px solid ${item.color}25`,
                fontSize: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: item.color }} />
                <span style={{ fontWeight: 500, color: "#1e293b" }}>{item.label}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <strong style={{ color: item.color, fontWeight: 700 }} className="tabular-nums">
                  {loading ? "â€”" : item.value}
                </strong>
                <span style={{ fontSize: "11px", color: "#64748b", width: "36px", textAlign: "right" }} className="tabular-nums">
                  ({pct}%)
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TechnicianLoadChart({ technicians, loading, getTechnicianDisplayName }) {
  if (loading) {
    return <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "12px" }}>Memuat beban teknisi...</div>;
  }
  if (!technicians || technicians.length === 0) {
    return <div style={{ padding: "24px", textAlign: "center", color: "#64748b", fontSize: "12px" }}>Belum ada data teknisi aktif.</div>;
  }

  // Diurutkan secara menurun (descending) dari jumlah tiket aktif terbanyak di posisi paling atas
  const sorted = [...technicians].sort((a, b) => b.activeCount - a.activeCount);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "12px 0" }}>
      {sorted.map((tech) => {
        const name = getTechnicianDisplayName ? getTechnicianDisplayName(tech) : (tech.employees?.name || "Teknisi");
        const max = Number(tech.maxTickets) || 5;
        const count = tech.activeCount || 0;
        const ratio = count / max;
        const barPct = Math.min(Math.round(ratio * 100), 100);

        let barColor = "#10b981";
        let badgeBg = "#ecfdf5";
        let badgeText = "#065f46";
        let statusLabel = "Normal";

        if (count >= max) {
          barColor = "#ef4444";
          badgeBg = "#fef2f2";
          badgeText = "#991b1b";
          statusLabel = "Penuh";
        } else if (ratio >= 0.7) {
          barColor = "#f59e0b";
          badgeBg = "#fffbeb";
          badgeText = "#92400e";
          statusLabel = "Tinggi";
        }

        return (
          <div
            key={tech.id}
            style={{
              padding: "10px 14px",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    background: "#f1f5f9",
                    color: "#334155",
                    fontSize: "11px",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {name.charAt(0).toUpperCase()}
                </span>
                <span style={{ fontSize: "13px", fontWeight: 600, color: "#0f172a" }}>{name}</span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>({tech.specialty || "Umum"})</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    padding: "2px 6px",
                    borderRadius: "4px",
                    background: badgeBg,
                    color: badgeText,
                  }}
                >
                  {statusLabel}
                </span>
                <strong style={{ fontSize: "12px", color: "#0f172a" }} className="tabular-nums">
                  {count} / {max} Tiket
                </strong>
              </div>
            </div>

            {/* Horizontal Bar Chart */}
            <div
              style={{
                width: "100%",
                height: "8px",
                background: "#f1f5f9",
                borderRadius: "999px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${barPct}%`,
                  height: "100%",
                  background: barColor,
                  borderRadius: "999px",
                  transition: "width 0.4s ease",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PriorityHalfDonutChart({ priorityCounts, totalTickets }) {
  const items = [
    { key: "Critical", label: "Critical", count: priorityCounts.Critical || 0, color: "#ef4444", bg: "#fef2f2" },
    { key: "High", label: "High", count: priorityCounts.High || 0, color: "#f59e0b", bg: "#fffbeb" },
    { key: "Medium", label: "Medium", count: priorityCounts.Medium || 0, color: "#0ea5e9", bg: "#f0f9ff" },
    { key: "Low", label: "Low", count: priorityCounts.Low || 0, color: "#64748b", bg: "#f8fafc" },
  ];

  const total = totalTickets || items.reduce((sum, item) => sum + item.count, 0);
  const radius = 70;
  const strokeWidth = 20;
  const halfCircumference = Math.PI * radius;
  const fullCircumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div style={{ maxWidth: "380px", margin: "0 auto", padding: "10px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: "14px" }}>
      <div style={{ position: "relative", width: "190px", height: "110px", overflow: "hidden" }}>
        <svg viewBox="0 0 190 110" width="190" height="110">
          <circle
            cx="95"
            cy="95"
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
            strokeDasharray={`${halfCircumference} ${fullCircumference}`}
            strokeDashoffset={0}
            style={{ transform: "rotate(180deg)", transformOrigin: "95px 95px" }}
          />
          {total > 0 && items.map((item) => {
            if (item.count === 0) return null;
            const sliceLength = (item.count / total) * halfCircumference;
            const offset = -accumulated;
            accumulated += sliceLength;
            return (
              <circle
                key={item.key}
                cx="95"
                cy="95"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${sliceLength} ${fullCircumference}`}
                strokeDashoffset={offset}
                style={{
                  transform: "rotate(180deg)",
                  transformOrigin: "95px 95px",
                  transition: "stroke-dasharray 0.4s ease",
                }}
              />
            );
          })}
        </svg>

        <div style={{
          position: "absolute",
          bottom: "4px",
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}>
          <strong style={{ fontSize: "22px", fontWeight: 700, color: "#0f172a", lineHeight: 1 }} className="tabular-nums">
            {total}
          </strong>
          <span style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>Total Tiket</span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", width: "100%" }}>
        {items.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          return (
            <div
              key={item.key}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "6px 10px",
                borderRadius: "6px",
                background: item.bg,
                border: `1px solid ${item.color}25`,
                fontSize: "11px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: item.color }} />
                <span style={{ fontWeight: 600, color: "#1e293b" }}>{item.label}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <strong style={{ color: item.color }} className="tabular-nums">{item.count}</strong>
                <span style={{ color: "#64748b", fontSize: "10px" }} className="tabular-nums">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ActiveTicketsCards({ tickets, getTechnicianName, onSelectTicket }) {
  if (!tickets || tickets.length === 0) {
    return (
      <div style={{ padding: "30px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
        Tidak ada tiket aktif yang membutuhkan penanganan saat ini.
      </div>
    );
  }

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))",
      gap: "12px",
      padding: "8px 0",
    }}>
      {tickets.map((ticket) => {
        const ageDays = getTicketAgeInDays(ticket.created_at);
        let borderAccent = "#e2e8f0";
        let cardBg = "#ffffff";
        let ageLabel = "Baru (< 24 jam)";
        let ageBadgeColor = "#0284c7";
        let ageBadgeBg = "#f0f9ff";

        if (ageDays >= 3) {
          borderAccent = "#fca5a5";
          cardBg = "#fff5f5";
          ageLabel = `${ageDays} hari (Overdue)`;
          ageBadgeColor = "#b91c1c";
          ageBadgeBg = "#fee2e2";
        } else if (ageDays >= 1) {
          borderAccent = "#fcd34d";
          cardBg = "#fffdf5";
          ageLabel = `${ageDays} hari aktif`;
          ageBadgeColor = "#b45309";
          ageBadgeBg = "#fef3c7";
        }

        const techName = getTechnicianName(ticket.technician_id, ticket.status);

        return (
          <div
            key={ticket.id}
            onClick={() => onSelectTicket(ticket)}
            style={{
              padding: "14px",
              background: cardBg,
              border: `1px solid ${borderAccent}`,
              borderRadius: "8px",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
            title="Klik untuk melihat detail tiket"
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
              <span style={{ fontFamily: "monospace", fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>
                {ticket.code || "-"}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <StatusBadge type="status" value={ticket.status} />
                <StatusBadge type="priority" value={ticket.priority} />
              </div>
            </div>

            <h4 style={{ margin: "2px 0 0", fontSize: "14px", fontWeight: 600, color: "#0f172a", lineHeight: 1.3 }}>
              {ticket.title || "(Tanpa Judul)"}
            </h4>

            {/* Info Pemohon dengan pemisah vertikal | */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px", fontSize: "11px", color: "#475569" }}>
              <span style={{ fontWeight: 600, color: "#1e293b" }}>{ticket.reporter || "Anonim"}</span>
              <span style={{ color: "#cbd5e1" }}>|</span>
              <span>{ticket.department || "-"}</span>
              <span style={{ color: "#cbd5e1" }}>|</span>
              <span>{ticket.area || "-"}</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", marginTop: "auto", paddingTop: "8px", borderTop: "1px solid rgba(0,0,0,0.06)", fontSize: "11px" }}>
              <span style={{ color: "#64748b" }}>
                Teknisi: <strong style={{ color: "#1e293b" }}>{techName}</strong>
              </span>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 600,
                  padding: "2px 6px",
                  borderRadius: "4px",
                  background: ageBadgeBg,
                  color: ageBadgeColor,
                }}
                className="tabular-nums"
              >
                {ageLabel}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}



function Dashboard({
  setCurrentPage,
  tickets: initialTickets = [],
  employees: initialEmployees = [],
  technicians: initialTechnicians = [],
}) {

  const mountedRef = useRef(true);



  const [

    employees,

    setEmployees,

  ] = useState(initialEmployees);



  const [

    tickets,

    setTickets,

  ] = useState(initialTickets);



  const [

    technicians,

    setTechnicians,

  ] = useState(initialTechnicians);



  const [

    loading,

    setLoading,

  ] = useState(initialTickets.length === 0);



  const [

    error,

    setError,

  ] = useState("");



  const [selectedLoadMonth, setSelectedLoadMonth] = useState(

    String(new Date().getMonth() + 1).padStart(2, "0")

  );

  const [selectedLoadYear, setSelectedLoadYear] = useState(

    String(new Date().getFullYear())

  );

  const [selectedStatus, setSelectedStatus] = useState(null);



  const loadDashboard = async () => {

    setLoading(true);

    setError("");



    try {

      // Ambil data langsung dari endpoint Laravel yang tersedia.

      const [employeesResult, ticketsResult, techniciansResult] =

        await Promise.all([

          apiGet("employees"),

          apiGet("tickets"),

          apiGet("technicians"),

        ]);



      const failedResult = [

        employeesResult,

        ticketsResult,

        techniciansResult,

      ].find((result) => result?.success === false);



      if (failedResult) {

        throw new Error(

          failedResult.message ||

          "Gagal memuat data Dashboard dari API Laravel."

        );

      }



      if (!mountedRef.current) return;



      setEmployees(getRowsFromApiResponse(employeesResult, "employees"));

      setTickets(getRowsFromApiResponse(ticketsResult, "tickets"));

      setTechnicians(getRowsFromApiResponse(techniciansResult, "technicians"));

    } catch (err) {

      console.error("Gagal memuat Dashboard:", err);



      if (!mountedRef.current) return;



      setEmployees([]);

      setTickets([]);

      setTechnicians([]);



      setError(

        err instanceof Error

          ? err.message

          : "Gagal memuat data Dashboard. Silakan coba lagi."

      );

    } finally {

      if (mountedRef.current) {

        setLoading(false);

      }

    }

  };



  useEffect(() => {

    mountedRef.current = true;

    loadDashboard();



    return () => {

      mountedRef.current = false;

    };

  }, []);



  const today =

    useMemo(

      () => new Date(),

      []

    );



  const formattedDate =

    useMemo(

      () =>

        formatDate(

          today

        ),

      [today]

    );



  const todayString =

    useMemo(

      () =>

        getTodayString(),

      []

    );



  const activeTickets =

    useMemo(

      () =>

        tickets.filter(

          (ticket) =>

            !["Done", "Close"].includes(

              normalizeTicketStatus(ticket.status)

            )

        ),

      [tickets]

    );



  const activeTicketsOldest = useMemo(
    () =>
      [...activeTickets].sort((a, b) => {
        const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return dateA - dateB;
      }),
    [activeTickets]
  );

  const todayTicketCount =

    useMemo(

      () =>

        tickets.filter(

          (ticket) =>

            ticket.created_at &&

            String(

              ticket.created_at

            ).slice(

              0,

              10

            ) ===

            todayString

        ).length,

      [

        tickets,

        todayString,

      ]

    );



  const [selectedTrendDepartment, setSelectedTrendDepartment] = useState("all");

  const trendDepartmentList = useMemo(() => {
    const depts = new Set();
    tickets.forEach((t) => {
      if (t.department && t.department.trim()) depts.add(t.department.trim());
    });
    return Array.from(depts).sort();
  }, [tickets]);

  // Tren tiket berdasarkan created_at dari API Laravel selama 7 hari terakhir (mendukung filter departemen).
  const ticketTrendData = useMemo(() => {
    const days = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() - offset);

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const key = `${year}-${month}-${day}`;

      days.push({
        key,
        label: date.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
        count: 0,
      });
    }

    const countsByDate = new Map(days.map((day) => [day.key, 0]));

    const filtered = selectedTrendDepartment === "all"
      ? tickets
      : tickets.filter((t) => (t.department || "").trim().toLowerCase() === selectedTrendDepartment.trim().toLowerCase());

    filtered.forEach((ticket) => {
      if (!ticket.created_at) return;
      const dateKey = String(ticket.created_at).slice(0, 10);
      if (countsByDate.has(dateKey)) {
        countsByDate.set(dateKey, countsByDate.get(dateKey) + 1);
      }
    });

    return days.map((day) => ({
      ...day,
      count: countsByDate.get(day.key) || 0,
    }));
  }, [tickets, selectedTrendDepartment]);



  const ticketTrendMax = useMemo(

    () => Math.max(1, ...ticketTrendData.map((day) => day.count)),

    [ticketTrendData]

  );



  const statusCounts =

    useMemo(() => {

      const result =

        STATUS_FLOW.reduce(

          (

            acc,

            status

          ) => {

            acc[status] = 0;

            return acc;

          },

          {}

        );



      tickets.forEach(

        (ticket) => {

          if (

            Object.prototype.hasOwnProperty.call(

              result,

              normalizeTicketStatus(ticket.status)

            )

          ) {

            result[

              normalizeTicketStatus(ticket.status)

            ] += 1;

          }

        }

      );



      return result;

    }, [tickets]);



  const priorityCounts =

    useMemo(() => {

      const result = {

        Low: 0,

        Medium: 0,

        High: 0,

        Critical: 0,

      };



      tickets.forEach(

        (ticket) => {

          if (

            Object.prototype.hasOwnProperty.call(

              result,

              normalizePriority(ticket.priority)

            )

          ) {

            result[

              normalizePriority(ticket.priority)

            ] += 1;

          }

        }

      );



      return result;

    }, [tickets]);



  const unassignedTickets =

    useMemo(

      () =>

        activeTickets.filter(

          (ticket) =>

            !ticket.technician_id

        ).length,

      [activeTickets]

    );



  // Status SLA dihitung di backend Laravel berdasarkan prioritas dan created_at.
  const slaCounts = useMemo(() => {
    const result = {
      Aman: 0,
      "Hampir Terlambat": 0,
      Terlambat: 0,
      "Tepat Waktu": 0,
      "Selesai Terlambat": 0,
      "Belum tersedia": 0,
    };

    tickets.forEach((ticket) => {
      const normalized = String(ticket.sla_status || "").trim().toLowerCase();
      const matched = Object.keys(result).find(
        (label) => label.toLowerCase() === normalized
      );
      if (matched) result[matched] += 1;
      else result["Belum tersedia"] += 1;
    });

    return result;
  }, [tickets]);

  const slaWarningCount =
    slaCounts["Hampir Terlambat"] + slaCounts.Terlambat;

  const activeSlaWarningCount = useMemo(
    () =>
      activeTickets.filter((ticket) =>
        ["hampir terlambat", "terlambat"].includes(
          String(ticket.sla_status || "").trim().toLowerCase()
        )
      ).length,
    [activeTickets]
  );



  const getTechnicianActiveTickets =

    (

      technicianId

    ) =>

      activeTickets.filter(

        (ticket) =>

          String(

            ticket.technician_id

          ) ===

          String(

            technicianId

          )

      ).length;



  const technicianDashboardData =

    useMemo(

      () =>

        technicians.map(

          (technician) => {

            const activeCount =

              getTechnicianActiveTickets(

                technician.id

              );



            const maxTickets =

              Number(

                technician.max_active_tickets

              ) || 5;



            return {

              ...technician,

              activeCount,

              maxTickets,

            };

          }

        ),

      [

        technicians,

        activeTickets,

      ]

    );



  const technicianMonthlyLoadData = useMemo(() => {

    const monthPrefix = `${selectedLoadYear}-${selectedLoadMonth}`;

    const counts = new Map();

    technicians.forEach((technician) => counts.set(String(technician.id), 0));



    tickets.forEach((ticket) => {

      if (!ticket.technician_id || !ticket.created_at) return;

      if (String(ticket.created_at).slice(0, 7) !== monthPrefix) return;

      const key = String(ticket.technician_id);

      if (counts.has(key)) counts.set(key, counts.get(key) + 1);

    });



    return technicians.map((technician) => ({

      ...technician,

      monthlyCount: counts.get(String(technician.id)) || 0,

    })).sort((a, b) => b.monthlyCount - a.monthlyCount);

  }, [technicians, tickets, selectedLoadMonth, selectedLoadYear]);



  const technicianMonthlyLoadMax = Math.max(

    1,

    ...technicianMonthlyLoadData.map((item) => item.monthlyCount)

  );



  const availableLoadYears = useMemo(() => {

    const years = new Set([String(new Date().getFullYear())]);

    tickets.forEach((ticket) => {

      if (ticket.created_at) {

        const year = String(ticket.created_at).slice(0, 4);
        if (/^\d{4}$/.test(year)) years.add(year);

      }

    });

    return Array.from(years).sort((a, b) => Number(b) - Number(a));

  }, [tickets]);



  const selectedLoadMonthLabel = new Date(

    Number(selectedLoadYear),

    Number(selectedLoadMonth) - 1,

    1

  ).toLocaleDateString("id-ID", { month: "long", year: "numeric" });



  const getTechnicianName =

    (technicianId) => {

      if (!technicianId) {

        return "Belum ditugaskan";

      }



      const technician =

        technicians.find(

          (item) =>

            String(

              item.id

            ) ===

            String(

              technicianId

            )

        );



      return getTechnicianDisplayName(technician);

    };



  const statCards = [

    {

      title:

        "Total Pegawai",

      value:

        employees.length,

      subtitle:

        "Pegawai aktif terdaftar",

      mark: "PG",

      tone: "blue",

    },

    {

      title:

        "Total Tiket",

      value:

        tickets.length,

      subtitle:

        "Seluruh tiket tercatat",

      mark: "TK",

      tone: "navy",

    },

    {

      title:

        "Tiket Aktif",

      value:

        activeTickets.length,

      subtitle:

        "Masih membutuhkan penanganan",

      mark: "AT",

      tone: "red",

    },

    {

      title:

        "Tiket Hari Ini",

      value:

        todayTicketCount,

      subtitle:

        "Tiket masuk hari ini",

      mark: "TD",

      tone: "orange",

    },

  ];



  return (

    <div className="page dashboard-page">

      <style>{`

        .dashboard-insight-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 20px;
          align-items: stretch;
          margin-top: 20px;
        }
        .dashboard-insight-grid > .dashboard-card {
          min-width: 0;
          margin-top: 0;
        }
        .dashboard-active-ticket-scroll {
          max-height: 390px;
          overflow: auto;
        }
        .dashboard-active-ticket-scroll table {
          min-width: 650px;
        }
        @media (max-width: 900px) {
          .dashboard-insight-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
        .dashboard-ticket-trend {

          display: grid;

          grid-template-columns: repeat(7, minmax(0, 1fr));

          gap: 12px;

          align-items: end;

          min-height: 220px;

          padding: 18px 8px 8px;

          overflow-x: auto;

        }

        .ticket-trend-column {

          min-width: 0;

          display: flex;

          flex-direction: column;

          align-items: center;

          justify-content: flex-end;

          gap: 8px;

          height: 200px;

        }

        .ticket-trend-column > strong {

          font-size: 13px;

          color: var(--text-primary, #1f2937);

        }

        .ticket-trend-bar-area {

          height: 155px;

          width: min(100%, 44px);

          display: flex;

          align-items: flex-end;

          justify-content: center;

          border-bottom: 1px solid var(--border-color, #e5e7eb);

        }

        .ticket-trend-bar {

          display: block;

          width: 100%;

          max-width: 36px;

          min-height: 4px;

          border-radius: 8px 8px 3px 3px;

          background: linear-gradient(180deg, #60a5fa, #2563eb);

          transition: height 180ms ease;

        }

        .ticket-trend-bar.today {

          background: linear-gradient(180deg, #34d399, #059669);

        }

        .ticket-trend-column > small {

          color: var(--text-secondary, #6b7280);

          font-size: 11px;

          text-align: center;

          white-space: nowrap;

        }

        .dashboard-trend-note {

          margin: 4px 0 0;

          color: var(--text-secondary, #6b7280);

          font-size: 13px;

        }

        /* Samakan tinggi kedua kartu teknisi dan jadikan daftar teknisi area scroll. */

        .dashboard-two-column {

          align-items: stretch;

        }

        .dashboard-two-column > .dashboard-card {

          display: flex;

          flex-direction: column;

          height: 620px;

          min-height: 620px;

          max-height: 620px;

          min-width: 0;

          overflow: hidden;

        }

        .dashboard-two-column > .dashboard-card > .dashboard-card-heading {

          flex: 0 0 auto;

        }

        .dashboard-two-column > .dashboard-card > .technician-list {

          flex: 1 1 auto;

          min-height: 0;

          max-height: none;

          overflow-y: auto;

          overflow-x: hidden;

          overscroll-behavior: contain;

          scrollbar-width: thin;

          scrollbar-color: #9bb6d0 #edf3f8;

          padding-right: 6px;

        }

        .dashboard-two-column > .dashboard-card > .technician-list::-webkit-scrollbar {

          width: 7px;

        }

        .dashboard-two-column > .dashboard-card > .technician-list::-webkit-scrollbar-track {

          background: #edf3f8;

          border-radius: 10px;

        }

        .dashboard-two-column > .dashboard-card > .technician-list::-webkit-scrollbar-thumb {

          background: #9bb6d0;

          border-radius: 10px;

        }

        .dashboard-two-column > .dashboard-card.technician-monthly-card {

          overflow: hidden;

        }

        .dashboard-two-column > .dashboard-card.technician-monthly-card > .technician-line-chart {

          flex: 1 1 auto;

          min-height: 0;

        }

        @media (max-width: 900px) {

          .dashboard-two-column > .dashboard-card {

            height: 560px;

            min-height: 560px;

            max-height: 560px;

          }

        }

        @media (max-width: 680px) {

          .dashboard-two-column > .dashboard-card {

            height: auto;

            min-height: 0;

            max-height: none;

          }

          .dashboard-two-column > .dashboard-card > .technician-list {

            flex: 0 1 auto;

            max-height: 420px;

            min-height: 160px;

          }

          .dashboard-two-column > .dashboard-card.technician-monthly-card {

            min-height: 480px;

          }

        }

        @media (max-width: 520px) {

          .dashboard-ticket-trend { gap: 6px; padding-inline: 0; }

          .ticket-trend-column > small { font-size: 10px; }

          .ticket-trend-column > strong { font-size: 12px; }

        }


        .dashboard-two-column {
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.95fr);
          gap: 20px;
          align-items: stretch;
          margin-top: 20px;
        }
        @media (max-width: 960px) {
          .dashboard-two-column {
            grid-template-columns: minmax(0, 1fr);
          }
        }
        .dashboard-two-column > .dashboard-card {
          height: auto;
          min-height: 0;
          max-height: none;
        }
        .dashboard-two-column > .dashboard-card > .technician-list {
          flex: 0 1 auto;
          min-height: 0;
          max-height: 460px;
          overflow-y: auto;
          overflow-x: hidden;
        }
        .technician-monthly-card {
          width: 100%;
          min-width: 0;
          max-width: 100%;
          height: auto;
          min-height: 0;
          max-height: none;
          overflow: hidden;
        }
        .technician-monthly-card .technician-line-chart {
          width: 100%;
          min-width: 0;
        }
        .technician-monthly-card .technician-line-chart-scroll {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
          overflow-y: hidden;
        }
        .technician-monthly-card .technician-line-chart-svg {
          display: block;
          width: 100%;
          min-width: 0;
          max-width: 100%;
          height: auto;
        }
        @media (max-width: 680px) {
          .dashboard-two-column > .dashboard-card > .technician-list {
            max-height: 420px;
          }
          .technician-monthly-card { min-height: 0; }
          .technician-monthly-card .technician-line-chart-svg { min-width: 0; }
        }

      `}</style>

      <section className="dashboard-page-header">

        <div>

          <span className="dashboard-eyebrow">

            IT HELPDESK / OVERVIEW

          </span>



          <h1>

            Dashboard

          </h1>



          <p>

            Pusat monitoring layanan

            IT Helpdesk PT Bumi Siak

            Pusako. Informasi

            operasional ditampilkan

            berdasarkan data sistem.

          </p>

        </div>



        <div className="dashboard-date-card">

          <span className="date-card-label">

            Tanggal sistem

          </span>



          <strong>

            {formattedDate}

          </strong>

        </div>

      </section>



      {error && (

        <div

          className="dashboard-alert"

          role="alert"

        >

          <div className="dashboard-alert-mark">

            !

          </div>



          <div>

            <strong>

              Dashboard tidak dapat dimuat

            </strong>



            <p>

              {error}

            </p>

          </div>



          <button

            type="button"

            onClick={

              loadDashboard

            }

          >

            Coba lagi

          </button>

        </div>

      )}

      <section className="dashboard-section">

        <div className="dashboard-section-heading">

          <div>

            <span>

              RINGKASAN

            </span>



            <h2>

              Ringkasan Operasional

            </h2>



            <p>

              Indikator utama kondisi

              layanan IT Helpdesk saat ini.

            </p>

          </div>

        </div>



        <div className="dashboard-stat-grid">

          {statCards.map(

            (card) => (

              <article

                className={`dashboard-stat-card ${card.tone}`}

                key={

                  card.title

                }

              >

                <div className="dashboard-stat-mark">

                  {card.mark}

                </div>



                <div>

                  <span>

                    {card.title}

                  </span>



                  <strong>

                    {loading

                      ? "â€”"

                      : card.value}

                  </strong>



                  <small>

                    {card.subtitle}

                  </small>

                </div>

              </article>

            )

          )}

        </div>

      </section>



      <section className="dashboard-card">

        <div className="dashboard-card-heading">

          <div>

            <span>

              TICKETING

            </span>



            <h2>

              Status Tiket

            </h2>



            <p>

              Distribusi tiket

              berdasarkan tahapan proses.

            </p>

          </div>



          <span className="dashboard-live-badge">

            <span />

            LIVE

          </span>

        </div>



        <div className="dashboard-status-grid">

          {STATUS_FLOW.map(

            (status) => {

              const meta =

                STATUS_META[

                status

                ];



              return (

                <button

                  type="button"

                  className={`dashboard-status-item ${meta.tone}`}

                  key={

                    status

                  }

                  onClick={() => setSelectedStatus(status)}

                  disabled={loading}

                  aria-label={`Lihat tiket dengan status ${status}`}

                >

                  <span className="dashboard-status-mark">

                    {meta.mark}

                  </span>



                  <div>

                    <strong>

                      {loading

                        ? "â€”"

                        : statusCounts[

                        status

                        ]}

                    </strong>



                    <span>

                      {meta.label}

                    </span>

                  </div>

                </button>

              );

            }

          )}

        </div>

      </section>

      <div className="dashboard-insight-grid">
        <section className="dashboard-card dashboard-trend-card">

          <div className="dashboard-card-heading">
            <div>
              <span>ANALYTICS</span>
              <h2>Tren Tiket 7 Hari Terakhir</h2>
              <p>Jumlah tiket yang dibuat setiap hari berdasarkan tanggal dari sistem.</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "var(--dash-muted)" }}>
                <span>Departemen:</span>
                <select
                  value={selectedTrendDepartment}
                  onChange={(event) => setSelectedTrendDepartment(event.target.value)}
                  aria-label="Filter Departemen Tren Tiket"
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "4px 8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#0f172a",
                  }}
                >
                  <option value="all">Semua Departemen</option>
                  {trendDepartmentList.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </label>
              <span className="dashboard-count-badge">
                {loading ? "â€”" : `${ticketTrendData.reduce((sum, day) => sum + day.count, 0)} Tiket`}
              </span>
            </div>
          </div>



          <div

            className="dashboard-ticket-trend"

            role="img"

            aria-label="Grafik jumlah tiket yang dibuat selama tujuh hari terakhir"

          >

            {loading ? (

              <div className="chart-empty-state">Memuat data tiket...</div>

            ) : (

              ticketTrendData.map((day) => {

                const barHeight = day.count === 0

                  ? 4

                  : Math.max(12, (day.count / ticketTrendMax) * 150);



                return (

                  <div className="ticket-trend-column" key={day.key}>

                    <strong>{day.count}</strong>

                    <div className="ticket-trend-bar-area">

                      <span

                        className={`ticket-trend-bar ${day.key === todayString ? "today" : ""}`}

                        style={{ height: `${barHeight}px` }}

                        title={`${day.label}: ${day.count} tiket`}

                      />

                    </div>

                    <small>{day.label}</small>

                  </div>

                );

              })

            )}

          </div>

          {!loading && tickets.length === 0 && (

            <p className="dashboard-trend-note">

              Belum ada data tiket untuk ditampilkan. Grafik akan terisi setelah tiket tersedia di sistem.

            </p>

          )}

        </section>

        <section className="dashboard-card">
          <div className="dashboard-card-heading">
            <div>
              <span>TICKETING</span>
              <h2>Tiket Aktif</h2>
              <p>Tiket yang masih membutuhkan penanganan tim IT.</p>
            </div>
            <span className="dashboard-count-badge">
              {loading ? "â€”" : `${activeTickets.length} Aktif`}
            </span>
          </div>

          <div className="dashboard-active-ticket-scroll" style={{ overflowY: "auto", padding: "12px 16px" }}>
            {loading ? (
              <div style={{ padding: "30px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
                Memuat data tiket aktif...
              </div>
            ) : (
              <ActiveTicketsCards
                tickets={activeTicketsOldest.slice(0, 12)}
                getTechnicianName={getTechnicianName}
                onSelectTicket={(ticket) => {
                  if (typeof setCurrentPage === "function") {
                    setCurrentPage("semua-tiket");
                  } else {
                    router.visit("/admin/semua-tiket");
                  }
                }}
              />
            )}
          </div>
        </section>
      </div>



      <section className="dashboard-section">

        <div className="dashboard-section-heading">

          <div>

            <span>

              MONITORING

            </span>



            <h2>

              Monitoring Layanan

            </h2>



            <p>

              Informasi teknisi,

              tiket belum ditugaskan,

              dan perhatian SLA.

            </p>

          </div>

        </div>



        <div className="dashboard-monitoring-grid">

          <article className="dashboard-monitor-card">

            <div className="monitor-mark">

              TEK

            </div>



            <div>

              <span>

                Teknisi Aktif

              </span>



              <strong>

                {loading

                  ? "â€”"

                  : technicians.length}

              </strong>



              <small>

                Teknisi aktif terdaftar

              </small>

            </div>



            <b className="monitor-status success">

              Aktif

            </b>

          </article>



          <article className="dashboard-monitor-card">

            <div className="monitor-mark">

              UN

            </div>



            <div>

              <span>

                Belum Ditugaskan

              </span>



              <strong>

                {loading

                  ? "â€”"

                  : unassignedTickets}

              </strong>



              <small>

                Tiket tanpa teknisi

              </small>

            </div>



            <b className="monitor-status warning">

              Perhatian

            </b>

          </article>



          <article className="dashboard-monitor-card">

            <div className="monitor-mark">

              SLA

            </div>



            <div>

              <span>

                SLA Perlu Perhatian

              </span>



              <strong>

                {loading ? "â€”" : activeSlaWarningCount}

              </strong>



              <small>

                Tiket aktif hampir melewati atau sudah melewati target SLA

              </small>

            </div>



            <b className="monitor-status danger">

              Monitoring

            </b>

          </article>

        </div>

      </section>



      <section className="dashboard-card">
        <div className="dashboard-card-heading">
          <div>
            <span>SERVICE LEVEL AGREEMENT</span>
            <h2>Ringkasan SLA</h2>
            <p>Distribusi pencapaian SLA berdasarkan status pemenuhan target waktu penanganan.</p>
          </div>
          <span className="dashboard-count-badge">
            {loading ? "â€”" : `${slaWarningCount} Perlu Perhatian`}
          </span>
        </div>

        <div style={{ padding: "12px 20px" }}>
          <SlaDonutChart counts={slaCounts} loading={loading} />
          {!loading && slaCounts["Belum tersedia"] > 0 && (
            <p style={{ margin: "4px 0 10px", textAlign: "center", color: "#667085", fontSize: "11px" }}>
              {slaCounts["Belum tersedia"]} tiket belum memiliki informasi SLA dari API.
            </p>
          )}
        </div>
      </section>

      <div className="dashboard-two-column">

        <section className="dashboard-card">

          <div className="dashboard-card-heading">

            <div>

              <span>

                TEKNISI

              </span>



              <h2>

                Beban Teknisi

              </h2>



              <p>

                Kapasitas tiket aktif

                setiap teknisi.

              </p>

            </div>

            <span className="technician-count-badge">

              {loading ? "â€”" : `${technicianDashboardData.length} Teknisi`}

            </span>

          </div>



          <div style={{ padding: "12px 20px" }}>
            <TechnicianLoadChart
              technicians={technicianDashboardData}
              loading={loading}
              getTechnicianDisplayName={getTechnicianDisplayName}
            />
          </div>

        </section>



        <section className="dashboard-card">
          <div className="dashboard-card-heading">
            <div>
              <span>PRIORITAS</span>
              <h2>Distribusi Prioritas</h2>
              <p>Komposisi tiket berdasarkan tingkat prioritas penanganan.</p>
            </div>
            <span className="dashboard-count-badge">
              {loading ? "â€”" : `${tickets.length} Tiket`}
            </span>
          </div>
          <div style={{ padding: "16px 20px" }}>
            <PriorityHalfDonutChart
              priorityCounts={priorityCounts}
              totalTickets={tickets.length}
            />
          </div>
        </section>

      </div>

      <section className="dashboard-card technician-monthly-card">

        <div className="dashboard-card-heading">

          <div>

            <span>ANALYTICS</span>

            <h2>Beban Tiket Teknisi</h2>

            <p>Jumlah tiket yang ditugaskan kepada setiap teknisi pada bulan terpilih.</p>

          </div>

        </div>

        <div className="technician-chart-filters">

          <label>

            <span>Bulan</span>

            <select value={selectedLoadMonth} onChange={(event) => setSelectedLoadMonth(event.target.value)} aria-label="Pilih bulan">

              {Array.from({ length: 12 }, (_, index) => {

                const value = String(index + 1).padStart(2, "0");

                const label = new Date(2000, index, 1).toLocaleDateString("id-ID", { month: "long" });

                return <option key={value} value={value}>{label}</option>;

              })}

            </select>

          </label>

          <label>

            <span>Tahun</span>

            <select value={selectedLoadYear} onChange={(event) => setSelectedLoadYear(event.target.value)} aria-label="Pilih tahun">

              {availableLoadYears.map((year) => <option key={year} value={year}>{year}</option>)}

            </select>

          </label>

        </div>

        <div className="technician-chart-summary">

          <strong>{technicianMonthlyLoadData.reduce((sum, tech) => sum + tech.monthlyCount, 0)}</strong>

          <span>Total tiket ditugaskan Â· {selectedLoadMonthLabel}</span>

        </div>

        <div className="technician-line-chart">

          {loading ? (

            <div className="chart-empty-state">Memuat data...</div>

          ) : technicianMonthlyLoadData.length === 0 ? (

            <div className="chart-empty-state">Belum ada data teknisi.</div>

          ) : technicianMonthlyLoadData.every((tech) => tech.monthlyCount === 0) ? (

            <div className="chart-empty-state">Tidak ada tiket yang ditugaskan pada {selectedLoadMonthLabel}.</div>

          ) : (

            <div className="technician-line-chart-scroll">

              <svg

                className="technician-line-chart-svg"

                viewBox={`0 0 ${Math.max(760, technicianMonthlyLoadData.length * 105 + 100)} 310`}

                role="img"

                aria-label={`Grafik garis beban tiket teknisi bulan ${selectedLoadMonthLabel}`}

              >

                {Array.from({ length: 5 }, (_, index) => {

                  const y = 245 - index * 52;

                  const value = Math.round((technicianMonthlyLoadMax * index) / 4);

                  return (

                    <g key={`grid-${index}`}>

                      <line x1="54" y1={y} x2={Math.max(730, technicianMonthlyLoadData.length * 105 + 55)} y2={y} className="technician-line-grid" />

                      <text x="42" y={y + 4} textAnchor="end" className="technician-line-axis-label">{value}</text>

                    </g>

                  );

                })}

                <polyline

                  className="technician-line-path"

                  points={technicianMonthlyLoadData.map((tech, index) => {

                    const x = 70 + index * (Math.max(730, technicianMonthlyLoadData.length * 105 + 55) - 70) / Math.max(technicianMonthlyLoadData.length - 1, 1);

                    const y = 245 - (tech.monthlyCount / technicianMonthlyLoadMax) * 208;

                    return `${x},${y}`;

                  }).join(" ")}

                />

                {technicianMonthlyLoadData.map((tech, index) => {

                  const x = 70 + index * (Math.max(730, technicianMonthlyLoadData.length * 105 + 55) - 70) / Math.max(technicianMonthlyLoadData.length - 1, 1);

                  const y = 245 - (tech.monthlyCount / technicianMonthlyLoadMax) * 208;

                  const name = getTechnicianDisplayName(tech);

                  return (

                    <g key={tech.id}>

                      <line x1={x} y1="245" x2={x} y2="251" className="technician-line-tick" />

                      <circle cx={x} cy={y} r="6" className="technician-line-point">

                        <title>{`${name}: ${tech.monthlyCount} tiket`}</title>

                      </circle>

                      <text x={x} y={y - 13} textAnchor="middle" className="technician-line-value">{tech.monthlyCount}</text>

                      <text x={x} y="270" textAnchor="middle" className="technician-line-name">{name.length > 14 ? `${name.slice(0, 13)}…` : name}</text>

                    </g>

                  );

                })}

                <line x1="54" y1="245" x2={Math.max(730, technicianMonthlyLoadData.length * 105 + 55)} y2="245" className="technician-line-axis" />

              </svg>

            </div>

          )}

        </div>

        <div className="chart-legend technician-line-legend">

          <span><i className="legend-dot normal" /> Jumlah tiket per teknisi</span>

        </div>

        <p className="technician-chart-note">

          Dihitung dari tanggal tiket dibuat dan teknisi yang ditugaskan. Semua status tiket ikut dihitung.

        </p>

      </section>





      {selectedStatus && (
        <div className="dashboard-status-modal-backdrop" onClick={() => setSelectedStatus(null)}>
          <section
            className="dashboard-status-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dashboard-status-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dashboard-status-modal-header">
              <div>
                <span>DAFTAR TIKET</span>
                <h2 id="dashboard-status-modal-title">Tiket {selectedStatus}</h2>
                <p>{tickets.filter((ticket) => normalizeTicketStatus(ticket.status) === selectedStatus).length} tiket dengan status {selectedStatus}</p>
              </div>
              <button type="button" className="dashboard-status-modal-close" onClick={() => setSelectedStatus(null)} aria-label="Tutup">Ã—</button>
            </div>

            <div className="dashboard-status-modal-list">
              {tickets.filter((ticket) => normalizeTicketStatus(ticket.status) === selectedStatus).length === 0 ? (
                <div className="dashboard-status-modal-empty">Belum ada tiket dengan status {selectedStatus}.</div>
              ) : (
                tickets.filter((ticket) => normalizeTicketStatus(ticket.status) === selectedStatus).map((ticket, index) => (
                  <div className="dashboard-status-modal-ticket" key={ticket.id || ticket.ticket_number || index}>
                    <div>
                      <strong>{ticket.ticket_number || ticket.ticket_code || `Tiket #${ticket.id || index + 1}`}</strong>
                      <span>{ticket.title || ticket.subject || ticket.judul || ticket.description || "Tidak ada judul tiket"}</span>
                      <small>{ticket.employee_name || ticket.employee?.name || ticket.requester_name || ticket.user?.name || "Pemohon tidak tercantum"}</small>
                    </div>
                    <button type="button" onClick={() => { setSelectedStatus(null); if (typeof setCurrentPage === "function") { setCurrentPage("semua-tiket"); } else { router.visit("/admin/semua-tiket"); } }}>Buka Semua Tiket</button>
                  </div>
                ))
              )}
            </div>

            <div className="dashboard-status-modal-footer">
              <button type="button" className="secondary" onClick={() => setSelectedStatus(null)}>Tutup</button>
              <button type="button" onClick={() => { setSelectedStatus(null); if (typeof setCurrentPage === "function") { setCurrentPage("semua-tiket"); } else { router.visit("/admin/semua-tiket"); } }}>Lihat di Halaman Semua Tiket</button>
            </div>
          </section>
        </div>
      )}

      <div className="dashboard-footer-note">

        <span>

          Data dashboard terhubung

          langsung dengan sistem

          IT Helpdesk PT Bumi Siak Pusako.

        </span>



        <strong>

          LIVE DATA

        </strong>

      </div>

    </div>

  );

}



export default Dashboard;


