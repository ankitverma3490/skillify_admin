import { useEffect, useState } from "react";
import { Shield, Save, Activity } from "lucide-react";
import { api, formatApiError } from "../api/client";

export default function PlatformSettingsSection({ onStatus }) {
  const [settings, setSettings] = useState({
    maintenanceMode: false,
    supportEmail: "",
    supportPhone: "",
    defaultTrialDays: 7
  });
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.allSettled([
      api.get("/super-admin/settings"),
      api.get("/super-admin/audit-logs")
    ])
      .then(([sRes, lRes]) => {
        if (sRes.status === "fulfilled" && sRes.value.data) {
          setSettings((prev) => ({ ...prev, ...sRes.value.data }));
        }
        if (lRes.status === "fulfilled" && Array.isArray(lRes.value.data)) {
          setLogs(lRes.value.data);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/super-admin/settings", settings);
      onStatus?.({ error: "", success: "Platform settings saved." });
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Failed to save settings"), success: "" });
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = { width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 };
  const labelStyle = { display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 5 };

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontSize: 13 }}>Loading platform settings...</div>;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <form onSubmit={handleSave} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 20 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 17, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
          <Shield size={18} color="#0d3b26" /> Global Platform Settings
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 14 }}>
          <div>
            <label style={labelStyle}>HQ Support Email</label>
            <input style={inputStyle} value={settings.supportEmail || ""} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} />
          </div>
          <div>
            <label style={labelStyle}>HQ Support Phone</label>
            <input style={inputStyle} value={settings.supportPhone || ""} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} />
          </div>
          <div>
            <label style={labelStyle}>Default Trial Days</label>
            <input type="number" style={inputStyle} value={settings.defaultTrialDays ?? 7} onChange={(e) => setSettings({ ...settings, defaultTrialDays: Number(e.target.value) })} />
          </div>
        </div>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, color: "#b91c1c", cursor: "pointer", marginBottom: 14 }}>
          <input
            type="checkbox"
            checked={Boolean(settings.maintenanceMode)}
            onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
          />
          Enable Global Maintenance Mode (pauses franchise logins)
        </label>
        <div>
          <button
            type="submit"
            disabled={saving}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 8, border: "none", background: "#0d3b26", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
          >
            <Save size={14} /> {saving ? "Saving..." : "Save Platform Settings"}
          </button>
        </div>
      </form>

      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 20 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", gap: 7 }}>
          <Activity size={16} color="#0d3b26" /> Recent Platform Activity ({logs.length})
        </h3>
        {logs.length === 0 ? (
          <div style={{ fontSize: 13, color: "#64748b" }}>No recent activity logs.</div>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {logs.slice(0, 15).map((log) => (
              <div key={log.id} style={{ padding: "10px 12px", borderRadius: 8, background: "#f8fafc", border: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12 }}>
                <div>
                  <span style={{ fontWeight: 700, color: "#0d3b26", marginRight: 8 }}>{log.type}</span>
                  <span style={{ color: "#334155" }}>{log.action}</span>
                </div>
                <span style={{ color: "#94a3b8", whiteSpace: "nowrap" }}>
                  {log.createdAt ? new Date(log.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
