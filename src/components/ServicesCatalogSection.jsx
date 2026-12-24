import { useMemo, useState } from "react";
import { Scissors, Search, Eye, EyeOff } from "lucide-react";
import { api, formatApiError } from "../api/client";

export default function ServicesCatalogSection({ salonId, services = [], categories = [], onReload, onStatus }) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [busyId, setBusyId] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;

  const cleanCategories = useMemo(() => {
    const seen = new Map();
    categories.forEach((c) => {
      const name = String(c?.name || "").trim();
      if (!name || /^\d+$/.test(name)) return;
      const key = name.toLowerCase();
      if (!seen.has(key)) seen.set(key, name);
    });
    return Array.from(seen.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      const catName = String(s.category?.name || "").trim();
      const matchCat = catFilter === "all" || catName.toLowerCase() === catFilter;
      const matchSearch =
        !q ||
        String(s.name || "").toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [services, search, catFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const togglePublic = async (srv) => {
    setBusyId(srv.id);
    try {
      const nextVal = srv.isPublicVisible === false;
      await api.patch(`/super-admin/franchise/services/${srv.id}`, {
        salonId,
        isPublicVisible: nextVal
      });
      onStatus?.({
        error: "",
        success: `"${srv.name}" is now ${nextVal ? "visible on" : "hidden from"} Styluxe Web.`
      });
      await onReload?.();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Could not update service visibility"), success: "" });
    } finally {
      setBusyId("");
    }
  };

  return (
    <div>
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: "18px 22px", marginBottom: 16 }}>
        <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 8 }}>
          <Scissors size={19} color="#0d3b26" /> Global Services &amp; Categories ({services.length})
        </h2>
        <p style={{ margin: "0 0 14px", fontSize: 13, color: "#64748b" }}>
          Control which salon services appear on Styluxe Web (`/services` and Online Booking).
        </p>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: "1 1 240px" }}>
            <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
            <input
              type="text"
              placeholder="Search services..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              style={{ width: "100%", padding: "8px 12px 8px 32px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13, minWidth: 190 }}
          >
            <option value="all">All Categories</option>
            {cleanCategories.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f8fafc", textAlign: "left", color: "#64748b" }}>
              <th style={{ padding: "11px 14px" }}>Service Name</th>
              <th style={{ padding: "11px 14px" }}>Category</th>
              <th style={{ padding: "11px 14px" }}>Price</th>
              <th style={{ padding: "11px 14px" }}>Duration</th>
              <th style={{ padding: "11px 14px" }}>Styluxe Web</th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((s) => {
              const isVisible = s.isPublicVisible !== false;
              return (
                <tr key={s.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "11px 14px", fontWeight: 600, color: "#0f172a" }}>{s.name}</td>
                  <td style={{ padding: "11px 14px", color: "#475569" }}>{s.category?.name || "General"}</td>
                  <td style={{ padding: "11px 14px", fontWeight: 600 }}>₹{Number(s.price || 0).toFixed(0)}</td>
                  <td style={{ padding: "11px 14px", color: "#64748b" }}>{s.durationMinutes || 30} min</td>
                  <td style={{ padding: "11px 14px" }}>
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => togglePublic(s)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "5px 10px",
                        borderRadius: 999,
                        border: isVisible ? "1px solid #bbf7d0" : "1px solid #e2e8f0",
                        background: isVisible ? "#f0fdf4" : "#f8fafc",
                        color: isVisible ? "#15803d" : "#64748b",
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer"
                      }}
                    >
                      {isVisible ? <Eye size={12} /> : <EyeOff size={12} />}
                      {isVisible ? "Public" : "Hidden"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderTop: "1px solid #e2e8f0", fontSize: 12 }}>
            <span style={{ color: "#64748b" }}>
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button type="button" disabled={currentPage <= 1} onClick={() => setPage((p) => p - 1)} style={{ padding: "5px 11px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>Prev</button>
              <span>Page {currentPage} / {totalPages}</span>
              <button type="button" disabled={currentPage >= totalPages} onClick={() => setPage((p) => p + 1)} style={{ padding: "5px 11px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
