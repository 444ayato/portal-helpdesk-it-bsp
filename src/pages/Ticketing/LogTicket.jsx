import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { supabase } from "../../lib/supabaseClient";

function LogTicket() {
  const [logs, setLogs] = useState([]);
  const [technicians, setTechnicians] = useState([]);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [month, setMonth] = useState("Semua Bulan");
  const [technician, setTechnician] =
    useState("Semua Teknisi");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ============================================================
  // STYLE
  // ============================================================

  const styles = `
    .bsp-log-page {
      --log-navy: #0f2747;
      --log-blue: #1d5fa7;
      --log-blue-dark: #174d89;
      --log-blue-soft: #edf5fd;
      --log-green: #18794e;
      --log-green-soft: #edf8f2;
      --log-orange: #b86a08;
      --log-orange-soft: #fff7e9;
      --log-red: #b42318;
      --log-red-soft: #fff1f0;
      --log-purple: #6941c6;
      --log-purple-soft: #f5f1ff;
      --log-text: #172b4d;
      --log-muted: #667085;
      --log-border: #e2e8f0;
      --log-border-dark: #d2dae5;
      --log-surface: #ffffff;
      --log-page: #f6f8fb;
      --log-shadow: 0 8px 28px rgba(16, 36, 64, .055);
      color: var(--log-text);
      width: 100%;
      box-sizing: border-box;
    }

    .bsp-log-page *,
    .bsp-log-page *::before,
    .bsp-log-page *::after {
      box-sizing: border-box;
    }

    .bsp-log-page button,
    .bsp-log-page input,
    .bsp-log-page select {
      font: inherit;
    }

    .bsp-log-header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 28px;
      margin-bottom: 22px;
    }

    .bsp-log-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      margin-bottom: 9px;
      color: var(--log-blue);
      font-size: 11px;
      line-height: 1;
      font-weight: 800;
      letter-spacing: .13em;
      text-transform: uppercase;
    }

    .bsp-log-eyebrow::before {
      content: "";
      width: 24px;
      height: 2px;
      border-radius: 999px;
      background: var(--log-blue);
    }

    .bsp-log-title {
      margin: 0;
      color: var(--log-navy);
      font-size: clamp(27px, 3vw, 34px);
      line-height: 1.15;
      letter-spacing: -.025em;
      font-weight: 800;
    }

    .bsp-log-subtitle {
      margin: 8px 0 0;
      max-width: 720px;
      color: var(--log-muted);
      font-size: 14px;
      line-height: 1.65;
    }

    .bsp-log-header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }

    .bsp-log-btn {
      height: 39px;
      padding: 0 14px;
      border-radius: 8px;
      border: 1px solid transparent;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 12px;
      font-weight: 750;
      white-space: nowrap;
      transition: all .18s ease;
    }

    .bsp-log-btn:disabled {
      cursor: not-allowed;
      opacity: .55;
    }

    .bsp-log-btn-secondary {
      border-color: var(--log-border-dark);
      background: #fff;
      color: #344054;
    }

    .bsp-log-btn-secondary:hover:not(:disabled) {
      background: #f8fafc;
      border-color: #b9c5d3;
    }

    .bsp-log-btn-excel {
      border-color: #b8d8c8;
      background: #f3faf6;
      color: var(--log-green);
    }

    .bsp-log-btn-excel:hover:not(:disabled) {
      background: #e8f6ee;
      border-color: #8fc3a8;
    }

    .bsp-log-btn-pdf {
      border-color: #e9c5c2;
      background: #fff7f6;
      color: var(--log-red);
    }

    .bsp-log-btn-pdf:hover:not(:disabled) {
      background: #fff0ef;
      border-color: #dfa29c;
    }

    .bsp-log-info {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 18px;
      padding: 14px 16px;
      border: 1px solid #dce5ee;
      border-radius: 10px;
      background: #f9fbfd;
    }

    .bsp-log-info-mark {
      width: 22px;
      height: 22px;
      flex: 0 0 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: #e7eff8;
      color: var(--log-blue);
      font-size: 11px;
      font-weight: 800;
    }

    .bsp-log-info strong {
      display: block;
      margin-bottom: 3px;
      color: #344054;
      font-size: 12px;
    }

    .bsp-log-info p {
      margin: 0;
      color: #667085;
      font-size: 11px;
      line-height: 1.55;
    }

    .bsp-log-error {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 18px;
      padding: 13px 15px;
      border: 1px solid #efc4c0;
      border-radius: 9px;
      background: var(--log-red-soft);
      color: #8f2119;
    }

    .bsp-log-error-mark {
      width: 22px;
      height: 22px;
      flex: 0 0 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: #f7d9d5;
      color: var(--log-red);
      font-size: 12px;
      font-weight: 800;
    }

    .bsp-log-error strong {
      display: block;
      margin-bottom: 2px;
      font-size: 12px;
    }

    .bsp-log-error span {
      font-size: 11px;
      line-height: 1.5;
    }

    .bsp-log-summary {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 11px;
      margin-bottom: 18px;
    }

    .bsp-log-summary-card {
      position: relative;
      min-width: 0;
      padding: 16px 17px;
      border: 1px solid var(--log-border);
      border-radius: 10px;
      background: #fff;
      box-shadow: var(--log-shadow);
      overflow: hidden;
    }

    .bsp-log-summary-card::before {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      width: 3px;
      height: 100%;
      background: #aeb9c7;
    }

    .bsp-log-summary-card.blue::before {
      background: var(--log-blue);
    }

    .bsp-log-summary-card.green::before {
      background: var(--log-green);
    }

    .bsp-log-summary-card.orange::before {
      background: #d48a1b;
    }

    .bsp-log-summary-card.purple::before {
      background: var(--log-purple);
    }

    .bsp-log-summary-card.gray::before {
      background: #667085;
    }

    .bsp-log-summary-label {
      color: #667085;
      font-size: 10px;
      line-height: 1.35;
      font-weight: 700;
    }

    .bsp-log-summary-value {
      margin-top: 6px;
      color: var(--log-navy);
      font-size: 25px;
      line-height: 1;
      font-weight: 800;
      letter-spacing: -.03em;
    }

    .bsp-log-panel {
      margin-bottom: 16px;
      border: 1px solid var(--log-border);
      border-radius: 11px;
      background: #fff;
      box-shadow: var(--log-shadow);
      overflow: hidden;
    }

    .bsp-log-panel-header {
      padding: 17px 20px;
      border-bottom: 1px solid var(--log-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
    }

    .bsp-log-panel-title {
      margin: 0;
      color: var(--log-navy);
      font-size: 14px;
      font-weight: 800;
    }

    .bsp-log-panel-description {
      margin: 4px 0 0;
      color: var(--log-muted);
      font-size: 11px;
      line-height: 1.5;
    }

    .bsp-log-reset {
      height: 34px;
      padding: 0 12px;
      border: 1px solid var(--log-border-dark);
      border-radius: 7px;
      background: #fff;
      color: #475467;
      cursor: pointer;
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
      transition: all .18s ease;
    }

    .bsp-log-reset:hover {
      background: #f8fafc;
      border-color: #b9c5d3;
    }

    .bsp-log-filter-body {
      padding: 17px 20px 20px;
    }

    .bsp-log-filter-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 13px;
    }

    .bsp-log-filter-search {
      grid-column: 1 / -1;
    }

    .bsp-log-field label {
      display: block;
      margin-bottom: 6px;
      color: #344054;
      font-size: 10px;
      font-weight: 750;
    }

    .bsp-log-field input,
    .bsp-log-field select {
      width: 100%;
      height: 38px;
      padding: 0 11px;
      border: 1px solid var(--log-border-dark);
      border-radius: 7px;
      outline: none;
      background: #fff;
      color: #344054;
      font-size: 12px;
      transition:
        border-color .18s ease,
        box-shadow .18s ease;
    }

    .bsp-log-field input::placeholder {
      color: #98a2b3;
    }

    .bsp-log-field input:focus,
    .bsp-log-field select:focus {
      border-color: #75a7d8;
      box-shadow: 0 0 0 3px rgba(29, 95, 167, .08);
    }

    .bsp-log-table-panel {
      margin-bottom: 0;
    }

    .bsp-log-table-meta {
      display: flex;
      align-items: center;
      gap: 9px;
      flex-wrap: wrap;
    }

    .bsp-log-result-badge {
      display: inline-flex;
      align-items: center;
      min-height: 26px;
      padding: 0 9px;
      border-radius: 6px;
      background: #f1f5f9;
      color: #526176;
      font-size: 10px;
      font-weight: 750;
    }

    .bsp-log-table-wrapper {
      width: 100%;
      overflow-x: auto;
      overflow-y: visible;
      -webkit-overflow-scrolling: touch;
    }

    .bsp-log-table {
      width: 100%;
      min-width: 1220px;
      border-collapse: separate;
      border-spacing: 0;
    }

    .bsp-log-table thead th {
      position: sticky;
      top: 0;
      z-index: 1;
      padding: 11px 12px;
      border-bottom: 1px solid #dce3eb;
      background: #f8fafc;
      color: #667085;
      font-size: 10px;
      line-height: 1.3;
      font-weight: 800;
      text-align: left;
      white-space: nowrap;
    }

    .bsp-log-table tbody td {
      padding: 12px;
      border-bottom: 1px solid #edf0f3;
      background: #fff;
      color: #475467;
      font-size: 11px;
      line-height: 1.45;
      vertical-align: middle;
    }

    .bsp-log-table tbody tr:hover td {
      background: #fbfdff;
    }

    .bsp-log-table tbody tr:last-child td {
      border-bottom: 0;
    }

    .bsp-log-number {
      width: 45px;
      color: #98a2b3 !important;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }

    .bsp-log-code {
      color: var(--log-blue);
      font-size: 11px;
      font-weight: 800;
      white-space: nowrap;
    }

    .bsp-log-ticket-title {
      max-width: 220px;
      color: #344054;
      font-size: 11px;
      font-weight: 700;
    }

    .bsp-log-action {
      display: inline-flex;
      align-items: center;
      min-height: 25px;
      padding: 0 8px;
      border-radius: 5px;
      font-size: 9px;
      line-height: 1;
      font-weight: 800;
      white-space: nowrap;
    }

    .bsp-log-action-create {
      background: var(--log-green-soft);
      color: var(--log-green);
    }

    .bsp-log-action-status-change {
      background: var(--log-blue-soft);
      color: var(--log-blue);
    }

    .bsp-log-action-technician-change {
      background: var(--log-purple-soft);
      color: var(--log-purple);
    }

    .bsp-log-action-update {
      background: #f2f4f7;
      color: #475467;
    }

    .bsp-log-action-delete {
      background: var(--log-red-soft);
      color: var(--log-red);
    }

    .bsp-log-action-default {
      background: #f2f4f7;
      color: #667085;
    }

    .bsp-log-status {
      display: inline-flex;
      align-items: center;
      min-height: 23px;
      padding: 0 7px;
      border-radius: 5px;
      font-size: 9px;
      line-height: 1;
      font-weight: 800;
      white-space: nowrap;
    }

    .bsp-log-status-pending,
    .bsp-log-status-open {
      background: var(--log-orange-soft);
      color: var(--log-orange);
    }

    .bsp-log-status-assigned,
    .bsp-log-status-progress {
      background: var(--log-blue-soft);
      color: var(--log-blue);
    }

    .bsp-log-status-done {
      background: var(--log-purple-soft);
      color: var(--log-purple);
    }

    .bsp-log-status-close {
      background: var(--log-green-soft);
      color: var(--log-green);
    }

    .bsp-log-note {
      min-width: 170px;
      max-width: 270px;
      color: #667085;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    .bsp-log-performer {
      max-width: 170px;
      color: #667085;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 9px;
      overflow-wrap: anywhere;
    }

    .bsp-log-date {
      min-width: 125px;
      color: #667085;
      white-space: nowrap;
      font-size: 10px;
    }

    .bsp-log-empty {
      min-height: 270px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
      text-align: center;
    }

    .bsp-log-empty-mark {
      width: 45px;
      height: 45px;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid #dce3eb;
      border-radius: 50%;
      background: #f8fafc;
      color: #667085;
      font-size: 16px;
      font-weight: 800;
    }

    .bsp-log-empty h3 {
      margin: 0;
      color: var(--log-navy);
      font-size: 14px;
      font-weight: 800;
    }

    .bsp-log-empty p {
      max-width: 430px;
      margin: 6px 0 16px;
      color: var(--log-muted);
      font-size: 11px;
      line-height: 1.6;
    }

    .bsp-log-table-footer {
      padding: 12px 16px;
      border-top: 1px solid var(--log-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
      color: #98a2b3;
      font-size: 10px;
    }

    .bsp-log-table-footer strong {
      color: #667085;
    }

    .bsp-log-loading {
      min-height: 270px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .bsp-log-loading-line {
      width: 170px;
      height: 4px;
      margin-bottom: 16px;
      border-radius: 999px;
      background: #e8edf3;
      overflow: hidden;
      position: relative;
    }

    .bsp-log-loading-line::after {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      width: 45%;
      height: 100%;
      border-radius: inherit;
      background: var(--log-blue);
      animation: bspLogLoading 1.2s ease-in-out infinite;
    }

    @keyframes bspLogLoading {
      0% { transform: translateX(-120%); }
      100% { transform: translateX(380%); }
    }

    .bsp-log-loading strong {
      color: var(--log-navy);
      font-size: 12px;
    }

    .bsp-log-loading span {
      margin-top: 5px;
      color: var(--log-muted);
      font-size: 10px;
    }

    @media (max-width: 1180px) {
      .bsp-log-summary {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .bsp-log-filter-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 820px) {
      .bsp-log-header {
        align-items: flex-start;
        flex-direction: column;
      }

      .bsp-log-header-actions {
        width: 100%;
        justify-content: flex-start;
      }

      .bsp-log-summary {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 560px) {
      .bsp-log-summary {
        grid-template-columns: 1fr;
      }

      .bsp-log-filter-grid {
        grid-template-columns: 1fr;
      }

      .bsp-log-filter-search {
        grid-column: auto;
      }

      .bsp-log-panel-header {
        align-items: flex-start;
        flex-direction: column;
      }

      .bsp-log-header-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        width: 100%;
      }

      .bsp-log-header-actions .bsp-log-btn:first-child {
        grid-column: 1 / -1;
      }

      .bsp-log-header-actions .bsp-log-btn {
        width: 100%;
      }

      .bsp-log-table-footer {
        align-items: flex-start;
        flex-direction: column;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .bsp-log-page *,
      .bsp-log-page *::before,
      .bsp-log-page *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  `;

  // ============================================================
  // MONTH MAP
  // ============================================================

  const monthMap = {
    Januari: 0,
    Februari: 1,
    Maret: 2,
    April: 3,
    Mei: 4,
    Juni: 5,
    Juli: 6,
    Agustus: 7,
    September: 8,
    Oktober: 9,
    November: 10,
    Desember: 11,
  };

  // ============================================================
  // ACTION LABEL
  // ============================================================

  const getActionLabel = (action) => {
    switch (action) {
      case "CREATE":
        return "Tiket Dibuat";

      case "STATUS_CHANGE":
        return "Perubahan Status";

      case "TECHNICIAN_CHANGE":
        return "Perubahan Teknisi";

      case "UPDATE":
        return "Data Diperbarui";

      case "DELETE":
        return "Tiket Dihapus";

      default:
        return action || "-";
    }
  };

  // ============================================================
  // ACTION CLASS
  // ============================================================

  const getActionClass = (action) => {
    switch (action) {
      case "CREATE":
        return "create";

      case "STATUS_CHANGE":
        return "status-change";

      case "TECHNICIAN_CHANGE":
        return "technician-change";

      case "UPDATE":
        return "update";

      case "DELETE":
        return "delete";

      default:
        return "default";
    }
  };

  // ============================================================
  // STATUS CLASS
  // ============================================================

  const getStatusClass = (status) => {
    return `bsp-log-status bsp-log-status-${String(
      status || ""
    )
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")}`;
  };

  // ============================================================
  // FORMAT DATE
  // ============================================================

  const formatDateTime = (value) => {
    if (!value) {
      return "-";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    return date.toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "medium",
    });
  };

  // ============================================================
  // GET DATE
  // ============================================================

  const getLogDate = (createdAt) => {
    if (!createdAt) {
      return null;
    }

    const date = new Date(
      createdAt
    );

    return Number.isNaN(
      date.getTime()
    )
      ? null
      : date;
  };

  // ============================================================
  // FETCH TECHNICIANS
  // ============================================================

  const fetchTechnicians =
    async () => {
      const {
        data,
        error: fetchError,
      } = await supabase
        .from("technicians")
        .select(`
          id,
          employee_id,
          is_active,
          employees (
            id,
            name,
            badge
          )
        `)
        .order("created_at", {
          ascending: true,
        });

      if (fetchError) {
        console.error(
          "Gagal mengambil data teknisi:",
          fetchError
        );

        setError(
          "Data teknisi tidak dapat dimuat."
        );

        setTechnicians([]);
        return;
      }

      setTechnicians(data || []);
    };

  // ============================================================
  // FETCH LOGS
  // ============================================================

  const fetchLogs = async (
    showRefreshState = false
  ) => {
    if (showRefreshState) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const {
        data,
        error: fetchError,
      } = await supabase
        .from("ticket_logs")
        .select(`
          id,
          ticket_id,
          action,
          old_status,
          new_status,
          notes,
          performed_by,
          created_at,

          tickets (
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
            created_at,
            updated_at,
            closed_at
          )
        `)
        .order("created_at", {
          ascending: false,
        });

      if (fetchError) {
        console.error(
          "Gagal mengambil log tiket:",
          fetchError
        );

        setError(
          "Riwayat aktivitas tiket tidak dapat dimuat."
        );

        setLogs([]);
        return;
      }

      setLogs(data || []);
    } catch (err) {
      console.error(
        "ERROR FETCH LOG TICKET:",
        err
      );

      setError(
        "Terjadi kendala saat memuat riwayat aktivitas."
      );

      setLogs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ============================================================
  // INITIAL LOAD
  // ============================================================

  useEffect(() => {
    const loadData =
      async () => {
        setLoading(true);
        setError("");

        await Promise.all([
          fetchLogs(),
          fetchTechnicians(),
        ]);

        setLoading(false);
      };

    loadData();
  }, []);

  // ============================================================
  // TECHNICIAN NAME
  // ============================================================

  const getTechnicianName = (
    technicianId
  ) => {
    if (!technicianId) {
      return "-";
    }

    const technicianData =
      technicians.find(
        (item) =>
          String(item.id) ===
          String(technicianId)
      );

    return (
      technicianData?.employees
        ?.name || "-"
    );
  };

  // ============================================================
  // PERFORMER
  // ============================================================

  const getPerformer = (
    performedBy
  ) => {
    if (!performedBy) {
      return "-";
    }

    return String(
      performedBy
    );
  };

  // ============================================================
  // FILTER
  // ============================================================

  const filteredLogs = useMemo(
    () => {
      const keyword =
        search
          .trim()
          .toLowerCase();

      return logs.filter(
        (log) => {
          const date =
            getLogDate(
              log.created_at
            );

          if (startDate) {
            const start =
              new Date(
                `${startDate}T00:00:00`
              );

            if (
              !date ||
              date < start
            ) {
              return false;
            }
          }

          if (endDate) {
            const end =
              new Date(
                `${endDate}T23:59:59.999`
              );

            if (
              !date ||
              date > end
            ) {
              return false;
            }
          }

          if (
            month !==
              "Semua Bulan" &&
            date &&
            date.getMonth() !==
              monthMap[
                month
              ]
          ) {
            return false;
          }

          if (
            technician !==
            "Semua Teknisi"
          ) {
            const ticketTechnicianId =
              log.tickets
                ?.technician_id;

            if (
              String(
                ticketTechnicianId
              ) !==
              String(
                technician
              )
            ) {
              return false;
            }
          }

          if (keyword) {
            const searchableText =
              [
                log.tickets?.code,
                log.tickets?.title,
                log.tickets?.reporter,
                log.tickets
                  ?.department,
                log.tickets?.area,
                log.tickets
                  ?.priority,
                log.tickets?.status,
                log.action,
                getActionLabel(
                  log.action
                ),
                log.old_status,
                log.new_status,
                log.notes,
                log.performed_by,
                getTechnicianName(
                  log.tickets
                    ?.technician_id
                ),
              ]
                .map(
                  (
                    value
                  ) =>
                    value ===
                      null ||
                    value ===
                      undefined
                      ? ""
                      : String(
                          value
                        )
                )
                .join(
                  " "
                )
                .toLowerCase();

            if (
              !searchableText.includes(
                keyword
              )
            ) {
              return false;
            }
          }

          return true;
        }
      );
    },
    [
      logs,
      startDate,
      endDate,
      month,
      technician,
      search,
      technicians,
    ]
  );

  // ============================================================
  // RESET
  // ============================================================

  const resetFilter = () => {
    setStartDate("");
    setEndDate("");
    setMonth(
      "Semua Bulan"
    );
    setTechnician(
      "Semua Teknisi"
    );
    setSearch("");
  };

  // ============================================================
  // SUMMARY
  // ============================================================

  const createCount =
    filteredLogs.filter(
      (log) =>
        log.action ===
        "CREATE"
    ).length;

  const statusChangeCount =
    filteredLogs.filter(
      (log) =>
        log.action ===
        "STATUS_CHANGE"
    ).length;

  const technicianChangeCount =
    filteredLogs.filter(
      (log) =>
        log.action ===
        "TECHNICIAN_CHANGE"
    ).length;

  const updateCount =
    filteredLogs.filter(
      (log) =>
        log.action ===
        "UPDATE"
    ).length;

  // ============================================================
  // EXPORT EXCEL
  // ============================================================

  const exportExcel = () => {
    const data =
      filteredLogs.map(
        (log, index) => ({
          No: index + 1,

          "Kode Tiket":
            log.tickets
              ?.code || "-",

          "Judul Tiket":
            log.tickets
              ?.title || "-",

          Aktivitas:
            getActionLabel(
              log.action
            ),

          Action:
            log.action || "-",

          "Status Lama":
            log.old_status ||
            "-",

          "Status Baru":
            log.new_status ||
            "-",

          Teknisi:
            getTechnicianName(
              log.tickets
                ?.technician_id
            ),

          Pelapor:
            log.tickets
              ?.reporter ||
            "-",

          Department:
            log.tickets
              ?.department ||
            "-",

          Area:
            log.tickets
              ?.area || "-",

          Prioritas:
            log.tickets
              ?.priority ||
            "-",

          Catatan:
            log.notes || "-",

          "Dilakukan Oleh":
            getPerformer(
              log.performed_by
            ),

          "Tanggal Aktivitas":
            formatDateTime(
              log.created_at
            ),
        })
      );

    const worksheet =
      XLSX.utils.json_to_sheet(
        data
      );

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Log Ticket"
    );

    XLSX.writeFile(
      workbook,
      "Log-Ticket.xlsx"
    );
  };

  // ============================================================
  // EXPORT PDF
  // ============================================================

  const exportPDF = () => {
    const doc =
      new jsPDF({
        orientation:
          "landscape",
        unit: "mm",
        format: "a4",
      });

    doc.setFontSize(16);

    doc.text(
      "Log Ticket - IT Helpdesk",
      14,
      15
    );

    doc.setFontSize(9);

    doc.text(
      `Total aktivitas: ${filteredLogs.length}`,
      14,
      22
    );

    autoTable(
      doc,
      {
        startY: 28,

        head: [[
          "No",
          "Kode",
          "Judul",
          "Aktivitas",
          "Status Lama",
          "Status Baru",
          "Teknisi",
          "Tanggal",
        ]],

        body:
          filteredLogs.map(
            (
              log,
              index
            ) => [
              index + 1,

              log.tickets
                ?.code ||
                "-",

              log.tickets
                ?.title ||
                "-",

              getActionLabel(
                log.action
              ),

              log.old_status ||
                "-",

              log.new_status ||
                "-",

              getTechnicianName(
                log.tickets
                  ?.technician_id
              ),

              formatDateTime(
                log.created_at
              ),
            ]
          ),

        styles: {
          fontSize: 7,
          cellPadding: 2,
        },

        headStyles: {
          fontStyle:
            "bold",
        },

        columnStyles: {
          0: {
            cellWidth: 10,
          },
          1: {
            cellWidth: 28,
          },
          2: {
            cellWidth: 50,
          },
          3: {
            cellWidth: 35,
          },
          4: {
            cellWidth: 25,
          },
          5: {
            cellWidth: 25,
          },
          6: {
            cellWidth: 35,
          },
          7: {
            cellWidth: 38,
          },
        },
      }
    );

    doc.save(
      "Log-Ticket.pdf"
    );
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="page bsp-log-page">
      <style>{styles}</style>

      {/* ======================================================
          HEADER
      ====================================================== */}

      <header className="bsp-log-header">
        <div>
          <div className="bsp-log-eyebrow">
            TICKETING
          </div>

          <h1 className="bsp-log-title">
            Log Ticket
          </h1>

          <p className="bsp-log-subtitle">
            Riwayat dan jejak audit seluruh aktivitas
            tiket helpdesk untuk kebutuhan pemantauan
            dan penelusuran.
          </p>
        </div>

        <div className="bsp-log-header-actions">
          <button
            type="button"
            className="bsp-log-btn bsp-log-btn-secondary"
            onClick={() =>
              fetchLogs(true)
            }
            disabled={
              loading ||
              refreshing
            }
          >
            {refreshing
              ? "Memuat..."
              : "Refresh"}
          </button>

          <button
            type="button"
            className="bsp-log-btn bsp-log-btn-excel"
            onClick={
              exportExcel
            }
            disabled={
              loading ||
              filteredLogs.length ===
                0
            }
          >
            Export Excel
          </button>

          <button
            type="button"
            className="bsp-log-btn bsp-log-btn-pdf"
            onClick={
              exportPDF
            }
            disabled={
              loading ||
              filteredLogs.length ===
                0
            }
          >
            Export PDF
          </button>
        </div>
      </header>

      {/* ======================================================
          INFORMATION
      ====================================================== */}

      <div className="bsp-log-info">
        <div className="bsp-log-info-mark">
          i
        </div>

        <div>
          <strong>
            Audit Trail Tiket
          </strong>

          <p>
            Halaman ini merupakan rekam jejak aktivitas
            tiket. Setiap perubahan status, teknisi,
            pembaruan data, dan catatan yang tercatat pada
            sistem ditampilkan di sini.
          </p>
        </div>
      </div>

      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && (
        <div className="bsp-log-error">
          <div className="bsp-log-error-mark">
            !
          </div>

          <div>
            <strong>
              Data tidak dapat dimuat
            </strong>

            <span>
              {error}
            </span>
          </div>
        </div>
      )}

      {/* ======================================================
          SUMMARY
      ====================================================== */}

      <section className="bsp-log-summary">
        <div className="bsp-log-summary-card blue">
          <div className="bsp-log-summary-label">
            Total Aktivitas
          </div>

          <div className="bsp-log-summary-value">
            {filteredLogs.length}
          </div>
        </div>

        <div className="bsp-log-summary-card green">
          <div className="bsp-log-summary-label">
            Tiket Dibuat
          </div>

          <div className="bsp-log-summary-value">
            {createCount}
          </div>
        </div>

        <div className="bsp-log-summary-card orange">
          <div className="bsp-log-summary-label">
            Perubahan Status
          </div>

          <div className="bsp-log-summary-value">
            {statusChangeCount}
          </div>
        </div>

        <div className="bsp-log-summary-card purple">
          <div className="bsp-log-summary-label">
            Perubahan Teknisi
          </div>

          <div className="bsp-log-summary-value">
            {technicianChangeCount}
          </div>
        </div>

        <div className="bsp-log-summary-card gray">
          <div className="bsp-log-summary-label">
            Pembaruan Data
          </div>

          <div className="bsp-log-summary-value">
            {updateCount}
          </div>
        </div>
      </section>

      {/* ======================================================
          FILTER PANEL
      ====================================================== */}

      <section className="bsp-log-panel">
        <div className="bsp-log-panel-header">
          <div>
            <h2 className="bsp-log-panel-title">
              Filter Riwayat
            </h2>

            <p className="bsp-log-panel-description">
              Persempit data berdasarkan periode, teknisi,
              atau kata kunci aktivitas.
            </p>
          </div>

          <button
            type="button"
            className="bsp-log-reset"
            onClick={
              resetFilter
            }
          >
            Reset Filter
          </button>
        </div>

        <div className="bsp-log-filter-body">
          <div className="bsp-log-filter-grid">
            {/* SEARCH */}

            <div className="bsp-log-field bsp-log-filter-search">
              <label htmlFor="bsp-log-search">
                Cari Aktivitas
              </label>

              <input
                id="bsp-log-search"
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Kode tiket, judul, teknisi, aktivitas, catatan..."
              />
            </div>

            {/* START DATE */}

            <div className="bsp-log-field">
              <label htmlFor="bsp-log-start-date">
                Dari Tanggal
              </label>

              <input
                id="bsp-log-start-date"
                type="date"
                value={startDate}
                onChange={(event) =>
                  setStartDate(
                    event.target.value
                  )
                }
              />
            </div>

            {/* END DATE */}

            <div className="bsp-log-field">
              <label htmlFor="bsp-log-end-date">
                Sampai Tanggal
              </label>

              <input
                id="bsp-log-end-date"
                type="date"
                value={endDate}
                onChange={(event) =>
                  setEndDate(
                    event.target.value
                  )
                }
              />
            </div>

            {/* MONTH */}

            <div className="bsp-log-field">
              <label htmlFor="bsp-log-month">
                Bulan
              </label>

              <select
                id="bsp-log-month"
                value={month}
                onChange={(event) =>
                  setMonth(
                    event.target.value
                  )
                }
              >
                <option>
                  Semua Bulan
                </option>

                <option>
                  Januari
                </option>

                <option>
                  Februari
                </option>

                <option>
                  Maret
                </option>

                <option>
                  April
                </option>

                <option>
                  Mei
                </option>

                <option>
                  Juni
                </option>

                <option>
                  Juli
                </option>

                <option>
                  Agustus
                </option>

                <option>
                  September
                </option>

                <option>
                  Oktober
                </option>

                <option>
                  November
                </option>

                <option>
                  Desember
                </option>
              </select>
            </div>

            {/* TECHNICIAN */}

            <div className="bsp-log-field">
              <label htmlFor="bsp-log-technician">
                Teknisi
              </label>

              <select
                id="bsp-log-technician"
                value={
                  technician
                }
                onChange={(event) =>
                  setTechnician(
                    event.target.value
                  )
                }
              >
                <option value="Semua Teknisi">
                  Semua Teknisi
                </option>

                {technicians.map(
                  (tech) => (
                    <option
                      key={tech.id}
                      value={tech.id}
                    >
                      {tech.employees
                        ?.name ||
                        "Teknisi"}

                      {tech
                        .employees
                        ?.badge
                        ? ` — ${tech.employees.badge}`
                        : ""}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          LOG TABLE
      ====================================================== */}

      <section className="bsp-log-panel bsp-log-table-panel">
        <div className="bsp-log-panel-header">
          <div>
            <h2 className="bsp-log-panel-title">
              Riwayat Aktivitas Tiket
            </h2>

            <p className="bsp-log-panel-description">
              Data aktivitas ditampilkan dari yang terbaru
              ke yang paling lama.
            </p>
          </div>

          {!loading && (
            <div className="bsp-log-table-meta">
              <span className="bsp-log-result-badge">
                {filteredLogs.length} aktivitas
              </span>
            </div>
          )}
        </div>

        {/* LOADING */}

        {loading && (
          <div className="bsp-log-loading">
            <div className="bsp-log-loading-line"></div>

            <strong>
              Memuat riwayat aktivitas
            </strong>

            <span>
              Mohon tunggu sebentar.
            </span>
          </div>
        )}

        {/* EMPTY */}

        {!loading &&
          filteredLogs.length ===
            0 && (
            <div className="bsp-log-empty">
              <div className="bsp-log-empty-mark">
                —
              </div>

              <h3>
                Tidak ada aktivitas ditemukan
              </h3>

              <p>
                Tidak ada data yang sesuai dengan filter
                atau pencarian yang digunakan.
              </p>

              {(search ||
                startDate ||
                endDate ||
                month !==
                  "Semua Bulan" ||
                technician !==
                  "Semua Teknisi") && (
                <button
                  type="button"
                  className="bsp-log-reset"
                  onClick={
                    resetFilter
                  }
                >
                  Tampilkan Semua
                </button>
              )}
            </div>
          )}

        {/* TABLE */}

        {!loading &&
          filteredLogs.length >
            0 && (
            <>
              <div className="bsp-log-table-wrapper">
                <table className="bsp-log-table">
                  <thead>
                    <tr>
                      <th>
                        No
                      </th>

                      <th>
                        Kode Tiket
                      </th>

                      <th>
                        Judul Tiket
                      </th>

                      <th>
                        Aktivitas
                      </th>

                      <th>
                        Status Lama
                      </th>

                      <th>
                        Status Baru
                      </th>

                      <th>
                        Teknisi
                      </th>

                      <th>
                        Catatan
                      </th>

                      <th>
                        Dilakukan Oleh
                      </th>

                      <th>
                        Tanggal
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredLogs.map(
                      (
                        log,
                        index
                      ) => {
                        const actionClass =
                          getActionClass(
                            log.action
                          );

                        return (
                          <tr
                            key={
                              log.id
                            }
                          >
                            {/* NO */}

                            <td className="bsp-log-number">
                              {index +
                                1}
                            </td>

                            {/* CODE */}

                            <td>
                              <span className="bsp-log-code">
                                {log
                                  .tickets
                                  ?.code ||
                                  "-"}
                              </span>
                            </td>

                            {/* TITLE */}

                            <td>
                              <div className="bsp-log-ticket-title">
                                {log
                                  .tickets
                                  ?.title ||
                                  "-"}
                              </div>
                            </td>

                            {/* ACTION */}

                            <td>
                              <span
                                className={`bsp-log-action bsp-log-action-${actionClass}`}
                              >
                                {getActionLabel(
                                  log.action
                                )}
                              </span>
                            </td>

                            {/* OLD STATUS */}

                            <td>
                              {log.old_status ? (
                                <span
                                  className={getStatusClass(
                                    log.old_status
                                  )}
                                >
                                  {
                                    log.old_status
                                  }
                                </span>
                              ) : (
                                "-"
                              )}
                            </td>

                            {/* NEW STATUS */}

                            <td>
                              {log.new_status ? (
                                <span
                                  className={getStatusClass(
                                    log.new_status
                                  )}
                                >
                                  {
                                    log.new_status
                                  }
                                </span>
                              ) : (
                                "-"
                              )}
                            </td>

                            {/* TECHNICIAN */}

                            <td>
                              {getTechnicianName(
                                log
                                  .tickets
                                  ?.technician_id
                              )}
                            </td>

                            {/* NOTE */}

                            <td>
                              <div className="bsp-log-note">
                                {log.notes ||
                                  "-"}
                              </div>
                            </td>

                            {/* PERFORMER */}

                            <td>
                              <div
                                className="bsp-log-performer"
                                title={
                                  log.performed_by ||
                                  ""
                                }
                              >
                                {getPerformer(
                                  log.performed_by
                                )}
                              </div>
                            </td>

                            {/* DATE */}

                            <td>
                              <div className="bsp-log-date">
                                {formatDateTime(
                                  log.created_at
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

              <div className="bsp-log-table-footer">
                <span>
                  Menampilkan{" "}
                  <strong>
                    {filteredLogs.length}
                  </strong>{" "}
                  aktivitas.
                </span>

                <span>
                  Riwayat diurutkan berdasarkan waktu terbaru.
                </span>
              </div>
            </>
          )}
      </section>
    </div>
  );
}

export default LogTicket;