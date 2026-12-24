import { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  ShieldCheck,
  Edit2,
  Trash2,
  Search,
  Eye,
  EyeOff,
  X,
  CheckSquare,
  Square,
  Power
} from "lucide-react";
import { api, formatApiError } from "../api/client";
import {
  ACTION_LABELS,
  PERMISSION_GROUPS,
  ROLE_PRESETS,
  buildFullPermissions,
  normalizePermissions,
  countEnabledModules
} from "../config/permissionsConfig";

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  designation: "",
  department: "Operations",
  phone: "",
  role: "STAFF",
  permissions: { overview: ["view"] },
  status: "active"
};

export default function TeamPermissionsSection({ currentUserId, onStatus }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadTeam = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/super-admin/team");
      setMembers(Array.isArray(data) ? data : []);
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Failed to load HQ staff & permissions"), success: "" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeam();
  }, []);

  const openAdd = () => {
    setEditingMember(null);
    setFormData(EMPTY_FORM);
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const openEdit = (member) => {
    setEditingMember(member);
    setFormData({
      name: member.name || "",
      email: member.email || "",
      password: "",
      designation: member.designation || "",
      department: member.department || "Operations",
      phone: member.phone || "",
      role: member.role || "STAFF",
      permissions: normalizePermissions(member.permissions, member.role),
      status: member.status || "active"
    });
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const handleApplyPreset = (preset) => {
    setFormData((prev) => ({
      ...prev,
      role: preset.role,
      designation: prev.designation || preset.designation,
      permissions: JSON.parse(JSON.stringify(preset.permissions))
    }));
  };

  const handleToggleAction = (moduleKey, action) => {
    setFormData((prev) => {
      const next = { ...(prev.permissions || { overview: ["view"] }) };
      const existing = Array.isArray(next[moduleKey]) ? [...next[moduleKey]] : [];
      if (existing.includes(action)) {
        if (action === "view") {
          delete next[moduleKey];
        } else {
          next[moduleKey] = existing.filter((a) => a !== action);
        }
      } else {
        next[moduleKey] = Array.from(new Set([...existing, action, "view"]));
      }
      next.overview = ["view"];
      return { ...prev, permissions: next };
    });
  };

  const handleToggleModuleAll = (mod) => {
    setFormData((prev) => {
      const next = { ...(prev.permissions || { overview: ["view"] }) };
      const existing = Array.isArray(next[mod.key]) ? next[mod.key] : [];
      if (existing.length === mod.actions.length) {
        if (mod.key !== "overview") delete next[mod.key];
      } else {
        next[mod.key] = [...mod.actions];
      }
      next.overview = ["view"];
      return { ...prev, permissions: next };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    onStatus?.({ error: "", success: "" });
    try {
      if (editingMember) {
        await api.patch(`/super-admin/team/${editingMember.id}`, formData);
        onStatus?.({ error: "", success: `Updated permissions for ${formData.name}.` });
      } else {
        await api.post("/super-admin/team", formData);
        onStatus?.({ error: "", success: `Created HQ team account for ${formData.name}.` });
      }
      setIsModalOpen(false);
      await loadTeam();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Failed to save team member"), success: "" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (member) => {
    if (member.id === currentUserId) return;
    const nextStatus = member.status === "active" ? "inactive" : "active";
    try {
      await api.patch(`/super-admin/team/${member.id}`, { status: nextStatus });
      onStatus?.({ error: "", success: `${member.name} is now ${nextStatus}.` });
      await loadTeam();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Could not change status"), success: "" });
    }
  };

  const handleDeactivate = async (member) => {
    if (member.id === currentUserId) return;
    if (!window.confirm(`Deactivate HQ access for "${member.name}"?`)) return;
    try {
      await api.delete(`/super-admin/team/${member.id}`);
      onStatus?.({ error: "", success: `Deactivated ${member.name}.` });
      await loadTeam();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Could not deactivate member"), success: "" });
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const matchQ =
        !q ||
        (m.name || "").toLowerCase().includes(q) ||
        (m.email || "").toLowerCase().includes(q) ||
        (m.designation || "").toLowerCase().includes(q);
      const matchRole = roleFilter === "all" || (m.role || "STAFF").toUpperCase() === roleFilter;
      return matchQ && matchRole;
    });
  }, [members, search, roleFilter]);

  const inputStyle = { width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 };
  const labelStyle = { display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 5 };

  return (
    <div>
      {/* Header */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: "18px 22px", marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 8 }}>
              <Users size={19} color="#0d3b26" /> HQ Staff &amp; Permissions ({members.length})
            </h2>
            <p style={{ margin: "3px 0 0", fontSize: 13, color: "#64748b" }}>
              Create HQ team accounts (Franchise Managers, Content Writers, Support Executives) with granular module &amp; action permissions.
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "10px 16px",
              borderRadius: 10,
              border: "none",
              background: "#0d3b26",
              color: "#fff",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer"
            }}
          >
            <UserPlus size={15} /> Add HQ Team Member
          </button>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 340 }}>
            <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
            <input
              type="text"
              placeholder="Search by name, email, or designation..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ ...inputStyle, paddingLeft: 32 }}
            />
          </div>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={{ ...inputStyle, width: "auto", minWidth: 160 }}>
            <option value="all">All Roles</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="MANAGER">Manager</option>
            <option value="STAFF">Staff</option>
          </select>
        </div>
      </div>

      {/* Team Table */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontSize: 13 }}>Loading HQ team...</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left", color: "#64748b", fontSize: 11, textTransform: "uppercase" }}>
                  <th style={{ padding: "12px 16px" }}>Member</th>
                  <th style={{ padding: "12px 14px" }}>Role &amp; Designation</th>
                  <th style={{ padding: "12px 14px" }}>Permissions</th>
                  <th style={{ padding: "12px 14px" }}>Status</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => {
                  const isSelf = m.id === currentUserId;
                  const modCount = countEnabledModules(m.permissions, m.role);
                  return (
                    <tr key={m.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>
                          {m.name} {isSelf && <span style={{ fontSize: 10, color: "#15803d", background: "#dcfce7", padding: "2px 6px", borderRadius: 999, marginLeft: 4 }}>You</span>}
                        </div>
                        <div style={{ fontSize: 12, color: "#64748b" }}>{m.email}</div>
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6, background: m.role === "SUPER_ADMIN" ? "#fef3c7" : "#eff6ff", color: m.role === "SUPER_ADMIN" ? "#92400e" : "#1d4ed8" }}>
                          {m.role}
                        </span>
                        <div style={{ fontSize: 12, color: "#475569", marginTop: 3 }}>{m.designation}</div>
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: 12, color: "#334155" }}>
                        {m.role === "SUPER_ADMIN" ? (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "#15803d", fontWeight: 700 }}>
                            <ShieldCheck size={14} /> Full Unrestricted Access
                          </span>
                        ) : (
                          <span>{modCount} modules enabled</span>
                        )}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 999, background: m.status === "active" ? "#dcfce7" : "#fee2e2", color: m.status === "active" ? "#166534" : "#991b1b" }}>
                          {m.status === "active" ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", gap: 4 }}>
                          <button type="button" onClick={() => openEdit(m)} title="Edit Member & Permissions" style={{ padding: 6, borderRadius: 7, border: "1px solid #cbd5e1", background: "#fff", color: "#0d3b26", cursor: "pointer" }}>
                            <Edit2 size={14} />
                          </button>
                          {!isSelf && (
                            <>
                              <button type="button" onClick={() => handleToggleStatus(m)} title={m.status === "active" ? "Disable" : "Enable"} style={{ padding: 6, borderRadius: 7, border: "1px solid #cbd5e1", background: "#fff", color: "#475569", cursor: "pointer" }}>
                                <Power size={14} />
                              </button>
                              <button type="button" onClick={() => handleDeactivate(m)} title="Deactivate" style={{ padding: 6, borderRadius: 7, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", cursor: "pointer" }}>
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD / EDIT TEAM MEMBER & PERMISSIONS MODAL */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15, 23, 42, 0.55)", backdropFilter: "blur(3px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: "100%", maxWidth: 860, maxHeight: "92vh", background: "#fff", borderRadius: 16, overflow: "hidden", display: "flex", flexDirection: "column" }}
          >
            <div style={{ background: "#0d3b26", color: "#fff", padding: "16px 22px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
                  {editingMember ? `Edit HQ Member — ${editingMember.name}` : "Add HQ Team Member & Permissions"}
                </h3>
                <div style={{ fontSize: 12, color: "#bbf7d0", marginTop: 2 }}>
                  Assign a role preset or customize granular module permissions below.
                </div>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: "rgba(255,255,255,0.14)", color: "#fff", border: "none", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ padding: 22, overflowY: "auto", display: "grid", gap: 18 }}>
              {/* Profile Details */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
                <div>
                  <label style={labelStyle}>Full Name *</label>
                  <input required style={inputStyle} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>Email *</label>
                  <input required type="email" disabled={Boolean(editingMember)} style={inputStyle} value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>{editingMember ? "New Password (leave blank to keep)" : "Password *"}</label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showPassword ? "text" : "password"}
                      required={!editingMember}
                      minLength={6}
                      style={{ ...inputStyle, paddingRight: 36 }}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#64748b", cursor: "pointer" }}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Designation</label>
                  <input style={inputStyle} placeholder="e.g. Franchise Manager" value={formData.designation} onChange={(e) => setFormData({ ...formData, designation: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>Phone</label>
                  <input style={inputStyle} value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>Role Level</label>
                  <select
                    style={inputStyle}
                    value={formData.role}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      setFormData((p) => ({
                        ...p,
                        role: nextRole,
                        permissions: nextRole === "SUPER_ADMIN" ? buildFullPermissions() : p.permissions
                      }));
                    }}
                  >
                    <option value="SUPER_ADMIN">Super Admin (Full Access)</option>
                    <option value="MANAGER">Manager</option>
                    <option value="STAFF">Staff</option>
                  </select>
                </div>
              </div>

              {/* 1-Click Role Presets */}
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#0d3b26", marginBottom: 8 }}>
                  Quick Role Presets (1-Click Apply)
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {ROLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      style={{
                        padding: "7px 12px",
                        borderRadius: 8,
                        border: "1px solid #bbf7d0",
                        background: "#f0fdf4",
                        color: "#166534",
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer"
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Granular Permission Matrix */}
              {formData.role === "SUPER_ADMIN" ? (
                <div style={{ padding: 14, borderRadius: 10, background: "#fffbeb", border: "1px solid #fde68a", fontSize: 13, color: "#92400e", fontWeight: 600 }}>
                  Super Admin accounts automatically receive full unrestricted access to every HQ and Styluxe Mini Web module.
                </div>
              ) : (
                <div style={{ display: "grid", gap: 14 }}>
                  {PERMISSION_GROUPS.map((group) => (
                    <div key={group.id} style={{ border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
                      <div style={{ background: "#f8fafc", padding: "10px 14px", borderBottom: "1px solid #e2e8f0" }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>{group.title}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>{group.description}</div>
                      </div>
                      <div>
                        {group.modules.map((mod) => {
                          const enabledActions = formData.permissions?.[mod.key] || [];
                          const allChecked = enabledActions.length === mod.actions.length;
                          return (
                            <div key={mod.key} style={{ padding: "10px 14px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                              <div style={{ minWidth: 190 }}>
                                <button
                                  type="button"
                                  onClick={() => handleToggleModuleAll(mod)}
                                  style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: 13, fontWeight: 700, color: "#0f172a" }}
                                >
                                  {allChecked ? <CheckSquare size={15} color="#0d3b26" /> : <Square size={15} color="#94a3b8" />}
                                  {mod.label}
                                </button>
                                <div style={{ fontSize: 11, color: "#64748b", paddingLeft: 21 }}>{mod.desc}</div>
                              </div>
                              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                {mod.actions.map((act) => {
                                  const checked = enabledActions.includes(act);
                                  return (
                                    <label
                                      key={act}
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 4,
                                        padding: "4px 9px",
                                        borderRadius: 6,
                                        fontSize: 11,
                                        fontWeight: 600,
                                        cursor: "pointer",
                                        border: checked ? "1px solid #0d3b26" : "1px solid #e2e8f0",
                                        background: checked ? "#ecfdf5" : "#fff",
                                        color: checked ? "#0d3b26" : "#64748b"
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => handleToggleAction(mod.key, act)}
                                        style={{ accentColor: "#0d3b26" }}
                                      />
                                      {ACTION_LABELS[act] || act}
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 10, borderTop: "1px solid #e2e8f0" }}>
                <button type="button" onClick={() => setIsModalOpen(false)} style={{ padding: "9px 16px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                  Cancel
                </button>
                <button type="submit" disabled={submitting} style={{ padding: "9px 20px", borderRadius: 8, border: "none", background: "#0d3b26", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                  {submitting ? "Saving..." : editingMember ? "Update Member" : "Create Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
