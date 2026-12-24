import { useEffect, useState } from "react";
import { LifeBuoy, Send, RefreshCw } from "lucide-react";
import { api, formatApiError } from "../api/client";

export default function SupportDeskSection({ onStatus }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [replyText, setReplyText] = useState({});
  const [sendingId, setSendingId] = useState("");

  const loadTickets = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/super-admin/support-tickets", {
        params: statusFilter ? { status: statusFilter } : {}
      });
      setTickets(Array.isArray(data) ? data : []);
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Failed to load support tickets"), success: "" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [statusFilter]);

  const handleReply = async (ticketId) => {
    const message = (replyText[ticketId] || "").trim();
    if (!message) return;
    setSendingId(ticketId);
    try {
      await api.post(`/super-admin/support-tickets/${ticketId}/messages`, { message });
      setReplyText((prev) => ({ ...prev, [ticketId]: "" }));
      onStatus?.({ error: "", success: "Reply sent to franchise store." });
      await loadTickets();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Could not send reply"), success: "" });
    } finally {
      setSendingId("");
    }
  };

  const handleStatusChange = async (ticketId, status) => {
    try {
      await api.patch(`/super-admin/support-tickets/${ticketId}`, { status });
      onStatus?.({ error: "", success: `Ticket updated to ${status}.` });
      await loadTickets();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Could not update ticket"), success: "" });
    }
  };

  return (
    <div>
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: "18px 22px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 8 }}>
            <LifeBuoy size={19} color="#0d3b26" /> Franchise Support Desk ({tickets.length})
          </h2>
          <p style={{ margin: "3px 0 0", fontSize: 13, color: "#64748b" }}>
            Respond to support tickets raised by franchise store owners.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 12, fontWeight: 600 }}>
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>
          <button type="button" onClick={loadTickets} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "8px 13px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontSize: 13 }}>Loading support tickets...</div>
      ) : tickets.length === 0 ? (
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 40, textAlign: "center", color: "#64748b", fontSize: 13 }}>
          No support tickets in this view.
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {tickets.map((t) => (
            <div key={t.id} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>{t.title || t.subject || "Support Ticket"}</div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                    {t.salon?.name || "Franchise"} · {t.category || "General"} · Priority: <strong>{t.priority || "MEDIUM"}</strong>
                  </div>
                </div>
                <select
                  value={t.status}
                  onChange={(e) => handleStatusChange(t.id, e.target.value)}
                  style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 12, fontWeight: 600 }}
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>
              {t.description && <p style={{ margin: "0 0 12px", fontSize: 13, color: "#334155" }}>{t.description}</p>}
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="text"
                  placeholder="Write a reply to the franchise owner..."
                  value={replyText[t.id] || ""}
                  onChange={(e) => setReplyText((prev) => ({ ...prev, [t.id]: e.target.value }))}
                  style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
                <button
                  type="button"
                  disabled={sendingId === t.id}
                  onClick={() => handleReply(t.id)}
                  style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "8px 14px", borderRadius: 8, border: "none", background: "#0d3b26", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                >
                  <Send size={13} /> Send
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
