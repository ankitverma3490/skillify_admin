import { useEffect, useState } from "react";
import { Inbox, Phone, Mail, Building2, CheckCircle2, XCircle, RefreshCw, Search } from "lucide-react";
import { api, formatApiError } from "../api/client";

export default function FranchiseLeadsSection({ salonId, onConvertToStore, onStatus }) {
  const [tab, setTab] = useState("enquiries"); // enquiries | demo
  const [enquiries, setEnquiries] = useState([]);
  const [demoLeads, setDemoLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadAll = async () => {
    setLoading(true);
    try {
      const [enqRes, demoRes] = await Promise.allSettled([
        api.get("/super-admin/franchise/enquiries", { params: salonId ? { salonId } : {} }),
        api.get("/super-admin/demo-leads")
      ]);
      setEnquiries(enqRes.status === "fulfilled" && Array.isArray(enqRes.value.data) ? enqRes.value.data : []);
      setDemoLeads(demoRes.status === "fulfilled" && Array.isArray(demoRes.value.data) ? demoRes.value.data : []);
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Failed to load franchise leads"), success: "" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [salonId]);

  const handleApproveDemo = async (lead) => {
    setBusyId(lead.id);
    try {
      await api.post(`/super-admin/demo-leads/${lead.id}/approve`, {
        salonName: lead.businessName || `Styluxe Salon - ${lead.name}`
      });
      onStatus?.({ error: "", success: `Approved demo lead for ${lead.name}.` });
      await loadAll();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Could not approve demo lead"), success: "" });
    } finally {
      setBusyId("");
    }
  };

  const handleRejectDemo = async (lead) => {
    setBusyId(lead.id);
    try {
      await api.post(`/super-admin/demo-leads/${lead.id}/reject`, {
        reason: "Rejected from Super Admin Panel"
      });
      onStatus?.({ error: "", success: `Rejected demo lead for ${lead.name}.` });
      await loadAll();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Could not reject demo lead"), success: "" });
    } finally {
      setBusyId("");
    }
  };

  const q = search.trim().toLowerCase();
  const filteredEnquiries = enquiries.filter((e) => {
    if (!q) return true;
    return [e.name, e.phone, e.email, e.notes, e.source].some((v) => String(v || "").toLowerCase().includes(q));
  });
  const filteredDemos = demoLeads.filter((d) => {
    if (!q) return true;
    return [d.name, d.email, d.phone, d.businessName, d.city].some((v) => String(v || "").toLowerCase().includes(q));
  });

  return (
    <div>
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: "18px 22px", marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 8 }}>
              <Inbox size={19} color="#0d3b26" /> Franchise Leads &amp; Enquiries
            </h2>
            <p style={{ margin: "3px 0 0", fontSize: 13, color: "#64748b" }}>
              Review franchise enquiries from Styluxe Web and convert qualified applicants directly into live Franchise Stores.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
          >
            <RefreshCw size={13} /> Refresh
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setTab("enquiries")}
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                border: tab === "enquiries" ? "1px solid #0d3b26" : "1px solid #e2e8f0",
                background: tab === "enquiries" ? "#0d3b26" : "#f8fafc",
                color: tab === "enquiries" ? "#fff" : "#334155",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer"
              }}
            >
              Website Enquiries ({enquiries.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("demo")}
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                border: tab === "demo" ? "1px solid #0d3b26" : "1px solid #e2e8f0",
                background: tab === "demo" ? "#0d3b26" : "#f8fafc",
                color: tab === "demo" ? "#fff" : "#334155",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer"
              }}
            >
              Demo Leads ({demoLeads.length})
            </button>
          </div>

          <div style={{ position: "relative", minWidth: 230 }}>
            <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
            <input
              type="text"
              placeholder="Search leads..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: "100%", padding: "8px 12px 8px 32px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
            />
          </div>
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontSize: 13 }}>Loading leads...</div>
        ) : tab === "enquiries" ? (
          filteredEnquiries.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontSize: 13 }}>
              No website franchise enquiries received yet.
            </div>
          ) : (
            <div>
              {filteredEnquiries.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: "16px 20px",
                    borderBottom: "1px solid #f1f5f9",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 14
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <strong style={{ fontSize: 15, color: "#0f172a" }}>{item.name}</strong>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "#fef3c7", color: "#92400e" }}>
                        {item.status || "NEW"}
                      </span>
                      <span style={{ fontSize: 11, color: "#94a3b8" }}>
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : ""}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12, color: "#475569" }}>
                      {item.phone && <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Phone size={12} /> {item.phone}</span>}
                      {item.email && <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Mail size={12} /> {item.email}</span>}
                    </div>
                    {item.notes && <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{item.notes}</div>}
                  </div>

                  <button
                    type="button"
                    onClick={() => onConvertToStore?.(item)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "9px 14px",
                      borderRadius: 8,
                      border: "none",
                      background: "#0d3b26",
                      color: "#fff",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer"
                    }}
                  >
                    <Building2 size={14} /> Convert to Franchise Store →
                  </button>
                </div>
              ))}
            </div>
          )
        ) : filteredDemos.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontSize: 13 }}>No demo leads found.</div>
        ) : (
          <div>
            {filteredDemos.map((lead) => (
              <div
                key={lead.id}
                style={{
                  padding: "16px 20px",
                  borderBottom: "1px solid #f1f5f9",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 14
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <strong style={{ fontSize: 15, color: "#0f172a" }}>{lead.name}</strong>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "#eff6ff", color: "#1d4ed8" }}>
                      {lead.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "#475569" }}>
                    {lead.businessName || "Salon Lead"} · {lead.email} · {lead.phone || "No phone"}
                  </div>
                </div>
                {lead.status === "PENDING" && (
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      disabled={busyId === lead.id}
                      onClick={() => handleApproveDemo(lead)}
                      style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "7px 12px", borderRadius: 8, border: "none", background: "#15803d", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                    >
                      <CheckCircle2 size={13} /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === lead.id}
                      onClick={() => handleRejectDemo(lead)}
                      style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "7px 12px", borderRadius: 8, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                    >
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
