export function StatusBadge({ type = "status", value = "", className = "" }) {
  const normalized = String(value || "").trim().toLowerCase();

  let styles = "bg-slate-100 text-slate-700 border-slate-200";

  if (type === "status") {
    switch (normalized) {
      case "pending":
        styles = "bg-slate-100 text-slate-700 border-slate-200";
        break;
      case "open":
        styles = "bg-sky-50 text-sky-700 border-sky-200";
        break;
      case "assigned":
      case "progress":
        styles = "bg-amber-50 text-amber-700 border-amber-200";
        break;
      case "done":
        styles = "bg-emerald-50 text-emerald-700 border-emerald-200";
        break;
      case "close":
        styles = "bg-zinc-100 text-zinc-600 border-zinc-200";
        break;
      default:
        styles = "bg-slate-100 text-slate-700 border-slate-200";
    }
  } else if (type === "priority") {
    switch (normalized) {
      case "critical":
        styles = "bg-rose-50 text-rose-700 border-rose-200";
        break;
      case "high":
        styles = "bg-amber-50 text-amber-700 border-amber-200";
        break;
      case "medium":
        styles = "bg-sky-50 text-sky-700 border-sky-200";
        break;
      case "low":
        styles = "bg-slate-100 text-slate-700 border-slate-200";
        break;
      default:
        styles = "bg-slate-100 text-slate-700 border-slate-200";
    }
  } else if (type === "sla") {
    switch (normalized) {
      case "terlambat":
      case "selesai terlambat":
      case "overdue":
        styles = "bg-rose-50 text-rose-700 border-rose-200";
        break;
      case "hampir terlambat":
        styles = "bg-amber-50 text-amber-700 border-amber-200";
        break;
      case "aman":
      case "tepat waktu":
        styles = "bg-emerald-50 text-emerald-700 border-emerald-200";
        break;
      default:
        styles = "bg-slate-100 text-slate-700 border-slate-200";
    }
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border ${styles} ${className}`}
    >
      {value || "-"}
    </span>
  );
}

export default StatusBadge;
