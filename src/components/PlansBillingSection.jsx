import { useEffect, useState } from "react";
import { CreditCard, Plus, RefreshCw } from "lucide-react";
import { api, formatApiError } from "../api/client";

export default function PlansBillingSection({ onStatus }) {
  const [plans, setPlans] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewPlan, setShowNewPlan] = useState(false);
  const [newPlan, setNewPlan] = useState({
    name: "",
    monthlyPrice: 4999,
    yearlyPrice: 49990,
    trialDays: 7,
    branchLimit: 5,
    userLimit: 25,
    customerLimit: 5000,
    invoiceLimit: 10000,
    storageLimit: 20
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pRes, sRes] = await Promise.allSettled([
        api.get("/super-admin/plans"),
        api.get("/super-admin/subscriptions")
      ]);
      setPlans(pRes.status === "fulfilled" && Array.isArray(pRes.value.data) ? pRes.value.data : []);
      setSubscriptions(sRes.status === "fulfilled" && Array.isArray(sRes.value.data) ? sRes.value.data : []);
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Failed to load plans & billing"), success: "" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    try {
      await api.post("/super-admin/plans", newPlan);
      setShowNewPlan(false);
      setNewPlan({ ...newPlan, name: "" });
      onStatus?.({ error: "", success: `Plan "${newPlan.name}" created.` });
      await loadAll();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Could not create plan"), success: "" });
    }
  };

  const inputStyle = { width: "100%", padding: "8px 11px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 };
  const labelStyle = { display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 };

  return (
    <div>
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: "18px 22px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 8 }}>
            <CreditCard size={19} color="#0d3b26" /> Plans &amp; Franchise Subscriptions
          </h2>
          <p style={{ margin: "3px 0 0", fontSize: 13, color: "#64748b" }}>
            Manage SaaS / franchise royalty plans and active store subscriptions.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={loadAll} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
            <RefreshCw size={13} /> Refresh
          </button>
          <button type="button" onClick={() => setShowNewPlan((v) => !v)} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 15px", borderRadius: 8, border: "none", background: "#0d3b26", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
            <Plus size={14} /> New Plan
          </button>
        </div>
      </div>

      {showNewPlan && (
        <form onSubmit={handleCreatePlan} style={{ background: "#fff", border: "1px solid #bbf7d0", borderRadius: 14, padding: 18, marginBottom: 16 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#0d3b26" }}>Create Franchise Plan</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
            <div>
              <label style={labelStyle}>Plan Name *</label>
              <input required style={inputStyle} placeholder="Franchise Pro" value={newPlan.name} onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })} />
            </div>
            <div>
              <label style={labelStyle}>Monthly Price (₹)</label>
              <input type="number" style={inputStyle} value={newPlan.monthlyPrice} onChange={(e) => setNewPlan({ ...newPlan, monthlyPrice: Number(e.target.value) })} />
            </div>
            <div>
              <label style={labelStyle}>Yearly Price (₹)</label>
              <input type="number" style={inputStyle} value={newPlan.yearlyPrice} onChange={(e) => setNewPlan({ ...newPlan, yearlyPrice: Number(e.target.value) })} />
            </div>
            <div>
              <label style={labelStyle}>Branch Limit</label>
              <input type="number" style={inputStyle} value={newPlan.branchLimit} onChange={(e) => setNewPlan({ ...newPlan, branchLimit: Number(e.target.value) })} />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
            <button type="button" onClick={() => setShowNewPlan(false)} style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
            <button type="submit" style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#0d3b26", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Save Plan</button>
          </div>
        </form>
      )}

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontSize: 13 }}>Loading plans &amp; subscriptions...</div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14, marginBottom: 20 }}>
            {plans.map((p) => (
              <div key={p.id} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 18 }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>{p.name}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#0d3b26", margin: "6px 0" }}>
                  ₹{Number(p.monthlyPrice || 0).toLocaleString("en-IN")} <span style={{ fontSize: 12, color: "#64748b", fontWeight: 500 }}>/mo</span>
                </div>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  Yearly: ₹{Number(p.yearlyPrice || 0).toLocaleString("en-IN")} · Branches: {p.branchLimit} · Users: {p.userLimit}
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 18 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 700 }}>Active Subscriptions ({subscriptions.length})</h3>
            {subscriptions.length === 0 ? (
              <div style={{ fontSize: 13, color: "#64748b" }}>No subscriptions recorded yet.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #e2e8f0", textAlign: "left", color: "#64748b" }}>
                      <th style={{ padding: "8px" }}>Brand / Salon</th>
                      <th style={{ padding: "8px" }}>Plan</th>
                      <th style={{ padding: "8px" }}>Status</th>
                      <th style={{ padding: "8px" }}>Ends At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscriptions.map((sub) => (
                      <tr key={sub.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "10px 8px", fontWeight: 600 }}>{sub.salon?.name || "-"}</td>
                        <td style={{ padding: "10px 8px" }}>{sub.plan?.name || "-"}</td>
                        <td style={{ padding: "10px 8px" }}>
                          <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: sub.status === "ACTIVE" ? "#dcfce7" : "#fef3c7", color: sub.status === "ACTIVE" ? "#166534" : "#92400e" }}>
                            {sub.status}
                          </span>
                        </td>
                        <td style={{ padding: "10px 8px", color: "#64748b" }}>
                          {sub.endsAt ? new Date(sub.endsAt).toLocaleDateString("en-IN") : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
