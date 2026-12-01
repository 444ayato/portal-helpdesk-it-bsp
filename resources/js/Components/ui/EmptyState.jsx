import { Inbox } from "lucide-react";

export function EmptyState({
  icon: Icon = Inbox,
  title = "Tidak ada data",
  description = "Belum ada rekaman data yang tersedia.",
  action = null,
  className = "",
}) {
  return (
    <div className={`py-12 px-4 text-center ${className}`}>
      <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-500 mx-auto mb-3 flex items-center justify-center">
        <Icon className="w-5 h-5" strokeWidth={1.75} />
      </div>
      <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
      {description && <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default EmptyState;
