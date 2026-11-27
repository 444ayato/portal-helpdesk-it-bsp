import { useEffect, useMemo, useState } from "react";
import { useForm, router } from "@inertiajs/react";
import { useToast } from "@/Components/Toast";

function KelolaKategori({ categories: initialCategories = [] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const toast = useToast();

  const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
    name: "",
    description: "",
    sla_hours: 24,
  });

  useEffect(() => {
    if (initialCategories) {
      setCategories(initialCategories);
    }
  }, [initialCategories]);

  const filteredCategories = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return categories;
    return categories.filter((item) =>
      `${item.name || ""} ${item.description || ""}`.toLowerCase().includes(keyword)
    );
  }, [categories, search]);

  const resetForm = () => {
    reset();
    clearErrors();
    setEditingId(null);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setData(name, value);
  };

  const handleEdit = (category) => {
    setEditingId(category.id);
    setData({
      name: category.name || "",
      description: category.description || "",
      sla_hours: category.sla_hours || 24,
    });
    clearErrors();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (editingId) {
      put(`/admin/kategori/${editingId}`, {
        preserveScroll: true,
        onSuccess: () => {
          resetForm();
        },
      });
    } else {
      post("/admin/kategori", {
        preserveScroll: true,
        onSuccess: () => {
          resetForm();
        },
      });
    }
  };

  const handleDelete = (category) => {
    const count = Number(category.tickets_count ?? category.ticketsCount ?? 0);
    const promptMsg = count > 0
      ? `Kategori “${category.name}” digunakan oleh ${count} tiket. Yakin ingin menghapusnya?`
      : `Hapus kategori “${category.name}”?`;

    if (!window.confirm(promptMsg)) return;

    setDeletingId(category.id);
    router.delete(`/admin/kategori/${category.id}`, {
      preserveScroll: true,
      onFinish: () => {
        setDeletingId(null);
        if (String(editingId) === String(category.id)) resetForm();
      },
    });
  };

  return (
    <div className="category-page">
      <style>{`
        .category-page{padding:24px;max-width:1200px;margin:0 auto;color:#172033;font-family:inherit}
        .category-header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:22px}
        .category-eyebrow{font-size:11px;font-weight:700;color:#64748b;letter-spacing:.08em;text-transform:uppercase;margin-bottom:4px}
        .category-header h1{font-size:24px;font-weight:800;color:#0f172a;margin:0 0 6px}
        .category-header p{margin:0;font-size:13px;color:#64748b}
        .category-layout{display:grid;grid-template-columns:minmax(280px,360px) minmax(0,1fr);gap:18px;align-items:start}
        .category-panel{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:20px;box-shadow:0 1px 3px rgba(15,23,42,.04)}
        .category-panel h2{font-size:16px;font-weight:700;color:#0f172a;margin:0 0 16px}
        .category-field{display:flex;flex-direction:column;gap:6px;margin-bottom:14px}
        .category-field span{font-size:12px;font-weight:600;color:#334155}
        .category-field input,.category-field textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:10px;padding:9px 12px;font-size:13px;color:#0f172a;background:#fff;outline:none}
        .category-field input:focus,.category-field textarea:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
        .category-field textarea{min-height:90px;resize:vertical}
        .category-field-error{font-size:11px;color:#dc2626;font-weight:600}
        .category-actions{display:flex;gap:8px;margin-top:16px}
        .category-btn{display:inline-flex;align-items:center;justify-content:center;padding:9px 16px;font-size:13px;font-weight:600;border-radius:10px;border:none;cursor:pointer;transition:background-color .15s ease}
        .category-btn:disabled{opacity:.6;cursor:not-allowed}
        .category-btn-primary{background:#2563eb;color:#fff}
        .category-btn-primary:hover:not(:disabled){background:#1d4ed8}
        .category-btn-muted{background:#f1f5f9;color:#334155}
        .category-btn-muted:hover:not(:disabled){background:#e2e8f0}
        .category-btn-danger{background:#fee2e2;color:#b91c1c;padding:6px 10px;font-size:12px;border-radius:8px}
        .category-btn-danger:hover:not(:disabled){background:#fecaca}
        .category-btn-secondary{background:#eff6ff;color:#1d4ed8;padding:6px 10px;font-size:12px;border-radius:8px}
        .category-btn-secondary:hover:not(:disabled){background:#dbeafe}
        .category-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px}
        .category-search{width:100%;max-width:260px;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:10px;padding:8px 12px;font-size:12px}
        .category-count{font-size:12px;color:#64748b;font-weight:600}
        .category-table{width:100%;border-collapse:collapse;font-size:13px}
        .category-table th{text-align:left;padding:10px 12px;background:#f8fafc;color:#475569;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:1px solid #e2e8f0}
        .category-table td{padding:12px;border-bottom:1px solid #f1f5f9;vertical-align:top}
        .category-table tr:hover td{background:#fafafa}
        .category-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#e0f2fe;color:#0369a1}
        .category-empty{padding:32px;text-align:center;color:#64748b;font-size:13px}
        .category-help{margin-top:14px;font-size:11px;line-height:1.5;color:#64748b}
        @media(max-width:850px){.category-layout{grid-template-columns:1fr}.category-header{flex-direction:column}.category-page{padding:16px}.category-toolbar{align-items:stretch;flex-direction:column}.category-search{max-width:none}}
      `}</style>

      <div className="category-header">
        <div>
          <div className="category-eyebrow">Ticketing / Master Data</div>
          <h1>Kelola Kategori Masalah</h1>
          <p>Atur kategori yang digunakan saat membuat dan memfilter tiket helpdesk.</p>
        </div>
      </div>

      <div className="category-layout">
        <section className="category-panel">
          <h2>{editingId ? "Edit Kategori" : "Tambah Kategori"}</h2>
          <form onSubmit={handleSubmit}>
            <label className="category-field">
              <span>Nama Kategori *</span>
              <input
                name="name"
                value={data.name}
                onChange={handleChange}
                maxLength={100}
                placeholder="Contoh: Jaringan dan Internet"
                required
              />
              {errors.name && <span className="category-field-error">{errors.name}</span>}
            </label>

            <label className="category-field">
              <span>SLA Target (Jam) *</span>
              <input
                type="number"
                name="sla_hours"
                value={data.sla_hours}
                onChange={handleChange}
                min={1}
                max={720}
                required
              />
              {errors.sla_hours && <span className="category-field-error">{errors.sla_hours}</span>}
            </label>

            <label className="category-field">
              <span>Deskripsi</span>
              <textarea
                name="description"
                value={data.description}
                onChange={handleChange}
                placeholder="Keterangan singkat kategori (opsional)"
              />
              {errors.description && <span className="category-field-error">{errors.description}</span>}
            </label>

            <div className="category-actions">
              <button className="category-btn category-btn-primary" type="submit" disabled={processing}>
                {processing ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Tambah Kategori"}
              </button>
              {editingId && (
                <button className="category-btn category-btn-muted" type="button" onClick={resetForm} disabled={processing}>
                  Batal
                </button>
              )}
            </div>
          </form>
          <p className="category-help">
            Kategori yang sudah dipakai pada tiket sebaiknya tidak dihapus. Validasi diatur via FormRequest di sisi server.
          </p>
        </section>

        <section className="category-panel">
          <div className="category-toolbar">
            <h2 style={{ margin: 0 }}>Daftar Kategori</h2>
            <span className="category-count">{categories.length} kategori</span>
          </div>

          <div className="category-toolbar">
            <input
              className="category-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari kategori..."
              aria-label="Cari kategori"
            />
          </div>

          <table className="category-table">
            <thead>
              <tr>
                <th>Nama Kategori</th>
                <th>SLA</th>
                <th>Deskripsi</th>
                <th style={{ textAlign: "center" }}>Tiket Terkait</th>
                <th style={{ textAlign: "right" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="category-empty">
                    {search ? "Tidak ada kategori yang cocok dengan pencarian." : "Belum ada kategori masalah."}
                  </td>
                </tr>
              ) : (
                filteredCategories.map((category) => (
                  <tr key={category.id}>
                    <td><strong>{category.name}</strong></td>
                    <td>{category.sla_hours ? `${category.sla_hours} Jam` : "-"}</td>
                    <td style={{ color: "#64748b" }}>{category.description || "-"}</td>
                    <td style={{ textAlign: "center" }}>
                      <span className="category-badge">
                        {category.tickets_count ?? category.ticketsCount ?? 0}
                      </span>
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <button
                        className="category-btn category-btn-secondary"
                        type="button"
                        onClick={() => handleEdit(category)}
                        style={{ marginRight: 6 }}
                      >
                        Edit
                      </button>
                      <button
                        className="category-btn category-btn-danger"
                        type="button"
                        onClick={() => handleDelete(category)}
                        disabled={deletingId === category.id}
                      >
                        {deletingId === category.id ? "Menghapus..." : "Hapus"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

export default KelolaKategori;
