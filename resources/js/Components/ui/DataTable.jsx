import EmptyState from "./EmptyState";

export function DataTable({
  columns = [],
  data = [],
  keyField = "id",
  emptyTitle = "Tidak ada data",
  emptyDescription = "Belum ada rekaman data yang sesuai kriteria.",
  className = "",
}) {
  if (!data || data.length === 0) {
    return (
      <div className={`bg-white border border-slate-200 rounded-lg ${className}`}>
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <div className={`bg-white border border-slate-200 rounded-lg overflow-x-auto ${className}`}>
      <table className="w-full text-left border-collapse text-[13px]">
        <thead>
          <tr className="bg-slate-50/80 border-b border-slate-200">
            {columns.map((col, index) => (
              <th
                key={col.key || index}
                className={`px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 ${
                  col.align === "right"
                    ? "text-right"
                    : col.align === "center"
                    ? "text-center"
                    : "text-left"
                }`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.map((row, rowIndex) => (
            <tr key={row[keyField] || rowIndex} className="hover:bg-slate-50/70 transition-colors">
              {columns.map((col, colIndex) => (
                <td
                  key={col.key || colIndex}
                  className={`px-4 py-3 text-slate-700 ${
                    col.mono ? "font-mono text-xs tabular-nums" : ""
                  } ${
                    col.align === "right"
                      ? "text-right"
                      : col.align === "center"
                      ? "text-center"
                      : "text-left"
                  }`}
                >
                  {col.render ? col.render(row, rowIndex) : row[col.key] ?? "-"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
