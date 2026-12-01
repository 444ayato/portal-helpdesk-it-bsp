export function FormField({
  label,
  htmlFor,
  error,
  required = false,
  hint,
  children,
  className = "",
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className="text-xs font-medium text-slate-700">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-[11px] text-slate-500">{hint}</p>}
      {error && <p className="text-xs text-rose-600 mt-0.5">{error}</p>}
    </div>
  );
}

export function Input({ error, className = "", ...props }) {
  return (
    <input
      className={`h-9 px-3 text-[13px] rounded-md border bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F294A]/10 disabled:bg-slate-50 disabled:text-slate-500 ${
        error
          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10"
          : "border-slate-300 focus:border-[#0F294A]"
      } ${className}`}
      {...props}
    />
  );
}

export function Select({ error, children, className = "", ...props }) {
  return (
    <select
      className={`h-9 px-3 text-[13px] rounded-md border bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F294A]/10 disabled:bg-slate-50 disabled:text-slate-500 ${
        error
          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10"
          : "border-slate-300 focus:border-[#0F294A]"
      } ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ error, rows = 3, className = "", ...props }) {
  return (
    <textarea
      rows={rows}
      className={`p-3 text-[13px] rounded-md border bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F294A]/10 disabled:bg-slate-50 disabled:text-slate-500 ${
        error
          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10"
          : "border-slate-300 focus:border-[#0F294A]"
      } ${className}`}
      {...props}
    />
  );
}

export default FormField;
