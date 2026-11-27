import { useEffect, useMemo, useRef, useState } from "react";
import { router } from "@inertiajs/react";

import { apiGet } from "@/Services/api";

const bspHero = "/images/pt bsp.jpeg";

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



  // Tren tiket berdasarkan created_at dari API Laravel selama 7 hari terakhir.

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



    tickets.forEach((ticket) => {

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

  }, [tickets]);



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
          grid-template-columns: minmax(0, 1fr);
          align-items: start;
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



      <section className="dashboard-hero">

        <img

          src={bspHero}

          alt="PT Bumi Siak Pusako"

          className="dashboard-hero-image"

        />



        <div className="dashboard-hero-overlay" />



        <div className="dashboard-hero-content">

          <div className="dashboard-hero-top">

            <span className="dashboard-hero-label">

              PT BUMI SIAK PUSAKO

            </span>



            <span className="dashboard-hero-status">

              <span />

              SYSTEM ONLINE

            </span>

          </div>



          <div className="dashboard-hero-copy">

            <span>

              INFORMATION TECHNOLOGY

            </span>



            <h2>

              IT Helpdesk Portal

            </h2>



            <p>

              Satu pusat kendali

              untuk monitoring,

              pengelolaan, dan

              penyelesaian layanan IT.

            </p>

          </div>

        </div>

      </section>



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

                      ? "—"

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

                        ? "—"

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

          <span className="dashboard-count-badge">

            {loading ? "—" : `${ticketTrendData.reduce((sum, day) => sum + day.count, 0)} Tiket`}

          </span>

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

            <span>

              TICKETING

            </span>



            <h2>

              Tiket Aktif

            </h2>



            <p>

              Tiket yang masih

              membutuhkan penanganan

              tim IT.

            </p>

          </div>



          <span className="dashboard-count-badge">

            {loading

              ? "—"

              : `${activeTickets.length} Aktif`}

          </span>

        </div>



        <div className="table-wrapper dashboard-active-ticket-scroll">

          <table className="dashboard-table">

            <thead>

              <tr>

                <th>

                  Kode

                </th>



                <th>

                  Judul

                </th>



                <th>

                  Pelapor

                </th>



                <th>

                  Teknisi

                </th>



                <th>

                  Status

                </th>



                <th>

                  Umur

                </th>

              <th>
                  Status SLA
                </th>
              </tr>

            </thead>



            <tbody>

              {loading ? (

                <tr>

                  <td

                    colSpan="7"

                    className="table-state"

                  >

                    Memuat data tiket...

                  </td>

                </tr>

              ) : activeTickets.length ===

                0 ? (

                <tr>

                  <td

                    colSpan="7"

                    className="table-state"

                  >

                    <strong>

                      Tidak ada tiket aktif

                    </strong>



                    <span>

                      Semua tiket telah

                      ditangani atau ditutup.

                    </span>

                  </td>

                </tr>

              ) : (

                activeTicketsOldest.slice(0, 10).map(

                  (ticket) => {

                    const age =

                      getTicketAge(

                        ticket.created_at

                      );



                    const statusMeta =

                      getStatusMeta(

                        ticket.status

                      );



                    const technicianName =

                      getTechnicianName(

                        ticket.technician_id

                      );



                    return (

                      <tr

                        key={

                          ticket.id

                        }

                      >

                        <td>

                          <strong className="code-text">

                            {

                              ticket.code

                            }

                          </strong>

                        </td>



                        <td>

                          <div className="dashboard-ticket-title">

                            <strong>

                              {

                                ticket.title

                              }

                            </strong>



                            {ticket.department && (

                              <span>

                                {

                                  ticket.department

                                }

                              </span>

                            )}

                          </div>

                        </td>



                        <td>

                          {

                            ticket.reporter ||

                            "-"

                          }

                        </td>



                        <td>

                          <div className="dashboard-technician-cell">

                            <span className="mini-avatar">

                              {ticket.technician_id

                                ? technicianName

                                    .charAt(

                                      0

                                    )

                                    .toUpperCase()

                                : "-"}

                            </span>



                            <span>

                              {

                                technicianName

                              }

                            </span>

                          </div>

                        </td>



                        <td>

                          <span

                            className={`ticket-status status-${statusMeta.tone}`}

                          >

                            {

                              statusMeta.label

                            }

                          </span>

                        </td>



                        <td>

                          <span

                            className={

                              age >= 3

                                ? "age-danger"

                                : "age-normal"

                            }

                          >

                            {

                              age

                            }{" "}

                            hari

                          </span>

                        </td>
                        <td>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              padding: "4px 8px",
                              borderRadius: "999px",
                              fontSize: "11px",
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                              background:
                                String(ticket.sla_status || "").toLowerCase() === "aman"
                                  ? "#ecfdf3"
                                  : String(ticket.sla_status || "").toLowerCase() === "hampir terlambat"
                                  ? "#fffaeb"
                                  : String(ticket.sla_status || "").toLowerCase() === "terlambat"
                                  ? "#fef3f2"
                                  : "#f2f4f7",
                              color:
                                String(ticket.sla_status || "").toLowerCase() === "aman"
                                  ? "#027a48"
                                  : String(ticket.sla_status || "").toLowerCase() === "hampir terlambat"
                                  ? "#b54708"
                                  : String(ticket.sla_status || "").toLowerCase() === "terlambat"
                                  ? "#b42318"
                                  : "#475467",
                              border: "1px solid #eaecf0",
                            }}
                          >
                            {ticket.sla_status || "Belum tersedia"}
                          </span>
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

                  ? "—"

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

                  ? "—"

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

                {loading ? "—" : activeSlaWarningCount}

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
             <p>Distribusi pencapaian SLA berdasarkan perhitungan dari Laravel.</p>
           </div>
           <span className="dashboard-count-badge">
             {loading ? "—" : `${slaWarningCount} Perlu Perhatian`}
           </span>
         </div>

         <div style={{
           display: "grid",
           gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
           gap: "12px",
         }}>
           {[
             { label: "Aman", value: slaCounts.Aman, color: "#027a48", background: "#ecfdf3" },
             { label: "Hampir Terlambat", value: slaCounts["Hampir Terlambat"], color: "#b54708", background: "#fffaeb" },
             { label: "Terlambat", value: slaCounts.Terlambat, color: "#b42318", background: "#fef3f2" },
             { label: "Tepat Waktu", value: slaCounts["Tepat Waktu"], color: "#175cd3", background: "#eff8ff" },
             { label: "Selesai Terlambat", value: slaCounts["Selesai Terlambat"], color: "#b42318", background: "#fef3f2" },
           ].map((item) => (
             <article key={item.label} style={{
               padding: "16px",
               borderRadius: "12px",
               background: item.background,
               border: `1px solid ${item.color}22`,
             }}>
               <strong style={{ display: "block", fontSize: "24px", color: item.color }}>
                 {loading ? "—" : item.value}
               </strong>
               <span style={{ display: "block", marginTop: "4px", fontSize: "12px", fontWeight: 700, color: item.color }}>
                 {item.label}
               </span>
             </article>
           ))}
         </div>

         {!loading && slaCounts["Belum tersedia"] > 0 && (
           <p style={{ margin: "12px 0 0", color: "#667085", fontSize: "12px" }}>
             {slaCounts["Belum tersedia"]} tiket belum memiliki informasi SLA dari API.
           </p>
         )}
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

              {loading ? "—" : `${technicianDashboardData.length} Teknisi`}

            </span>

          </div>



          <div className="technician-list">

            {loading ? (

              <div className="dashboard-empty-state">

                <strong>

                  Memuat data teknisi

                </strong>



                <span>

                  Data terbaru sedang

                  diproses.

                </span>

              </div>

            ) : technicianDashboardData.length ===

              0 ? (

              <div className="dashboard-empty-state">

                <strong>

                  Belum ada teknisi

                </strong>



                <span>

                  Data teknisi aktif

                  belum tersedia.

                </span>

              </div>

            ) : (

              technicianDashboardData.map(

                (tech) => {

                  const loadStatus =

                    getTechnicianLoadStatus(

                      tech.activeCount,

                      tech.maxTickets

                    );



                  const percentage =

                    Math.min(

                      (

                        tech.activeCount /

                        tech.maxTickets

                      ) *

                        100,

                      100

                    );



                  const name = getTechnicianDisplayName(tech);



                  return (

                    <div

                      className="technician-row"

                      key={

                        tech.id

                      }

                    >

                      <div className="technician-avatar">

                        {name

                          .charAt(

                            0

                          )

                          .toUpperCase()}

                      </div>



                      <div className="technician-info">

                        <strong>

                          {name}

                        </strong>



                        <span>

                          {getTechnicianPosition(tech)}

                        </span>

                      </div>



                      <div className="technician-load">

                        <div className="load-number">

                          <strong>

                            {

                              tech.activeCount

                            }

                          </strong>



                          <span>

                            /{" "}

                            {

                              tech.maxTickets

                            }

                          </span>

                        </div>



                        <div className="load-bar">

                          <span

                            className={`load-progress ${loadStatus.tone}`}

                            style={{

                              width: `${percentage}%`,

                            }}

                          />

                        </div>

                      </div>




                    </div>

                  );

                }

              )

            )}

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

            <span>Total tiket ditugaskan · {selectedLoadMonthLabel}</span>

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

<section className="dashboard-card">

        <div className="dashboard-card-heading">

          <div>

            <span>

              PRIORITAS

            </span>



            <h2>

              Distribusi Prioritas

            </h2>



            <p>

              Komposisi tiket

              berdasarkan tingkat prioritas.

            </p>

          </div>

        </div>



        <div className="priority-grid">

          {PRIORITY_META.map(

            (item) => {

              const value =

                priorityCounts[

                  item.key

                ];



              const percentage =

                tickets.length >

                0

                  ? (

                      value /

                      tickets.length

                    ) *

                    100

                  : 0;



              return (

                <article

                  className={`priority-item ${item.tone}`}

                  key={

                    item.key

                  }

                >

                  <div className="priority-top">

                    <span>

                      {item.label}

                    </span>



                    <strong>

                      {loading

                        ? "—"

                        : value}

                    </strong>

                  </div>



                  <div className="priority-progress">

                    <span

                      style={{

                        width: `${percentage}%`,

                      }}

                    />

                  </div>



                  <small>

                    {loading

                      ? "Memuat..."

                      : `${percentage.toFixed(

                          0

                        )}% dari seluruh tiket`}

                  </small>

                </article>

              );

            }

          )}

        </div>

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
              <button type="button" className="dashboard-status-modal-close" onClick={() => setSelectedStatus(null)} aria-label="Tutup">×</button>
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