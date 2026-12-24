import { useEffect, useState } from "react";
import {
  Building2,
  Plus,
  MapPin,
  Phone,
  MessageCircle,
  Clock,
  KeyRound,
  Copy,
  Check,
  Edit3,
  Image as ImageIcon,
  Navigation,
  X,
  RefreshCw,
  Share2,
  User,
  Power
} from "lucide-react";
import { api, formatApiError, FRANCHISE_PANEL_URL } from "../api/client";

const slugify = (v) =>
  String(v || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const generatePassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#";
  let out = "Stx@";
  for (let i = 0; i < 8; i += 1) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

const EMPTY_FORM = {
  name: "",
  slug: "",
  locality: "",
  city: "",
  state: "",
  country: "India",
  pincode: "",
  address: "",
  phone: "",
  whatsappNumber: "",
  email: "",
  businessHours: "9:30 AM – 9:30 PM",
  weeklyOff: "Open All Days",
  latitude: "",
  longitude: "",
  mapUrl: "",
  coverImage: "",
  facilities: "Unisex Hair Studio, Private Skin Suite, Hospital Hygiene, Bridal Lounge, Valet Parking, Complimentary Wi-Fi",
  description: "",
  ownerName: "",
  ownerEmail: "",
  ownerPhone: "",
  ownerPassword: ""
};

export default function FranchiseStoresSection({
  salonId,
  branches = [],
  isSuperAdmin = true,
  prefillLead = null,
  onClearPrefill,
  onReload,
  onStatus
}) {
  const [modalMode, setModalMode] = useState(null); // "create" | "edit" | null
  const [editingBranchId, setEditingBranchId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [credentialsModal, setCredentialsModal] = useState(null);
  const [copiedCreds, setCopiedCreds] = useState(false);
  const [search, setSearch] = useState("");
  const [togglingId, setTogglingId] = useState("");

  useEffect(() => {
    if (!prefillLead) return;
    const notesStr = String(prefillLead.notes || "");
    const cityMatch = notesStr.match(/City:\s*([^|,\n]+)/i);
    const stateMatch = notesStr.match(/State:\s*([^|,\n]+)/i);
    const city = cityMatch?.[1]?.trim() || "";
    const state = stateMatch?.[1]?.trim() || "";
    const storeName = city ? `Styluxe Salon – ${city}` : `Styluxe Salon – ${prefillLead.name || "New"}`;
    setForm({
      ...EMPTY_FORM,
      name: storeName,
      slug: slugify(storeName),
      locality: city,
      city,
      state,
      phone: prefillLead.phone || "",
      whatsappNumber: prefillLead.phone || "",
      email: prefillLead.email || "",
      ownerName: prefillLead.name || "",
      ownerEmail: prefillLead.email || "",
      ownerPhone: prefillLead.phone || "",
      ownerPassword: generatePassword()
    });
    setEditingBranchId(null);
    setModalMode("create");
    onClearPrefill?.();
  }, [prefillLead]);

  const handleToggleStoreStatus = async (branch) => {
    if (!isSuperAdmin) return;
    const nextActive = branch.isActive === false;
    setTogglingId(branch.id);
    try {
      await api.patch(`/super-admin/franchise/stores/${branch.id}/status`, {
        salonId,
        isActive: nextActive
      });
      onStatus?.({
        error: "",
        success: `Store "${branch.name}" is now ${nextActive ? "Active (Live on Styluxe Web)" : "Paused (Hidden from Styluxe Web)"}.`
      });
      await onReload?.();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Could not update store status"), success: "" });
    } finally {
      setTogglingId("");
    }
  };

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, ownerPassword: generatePassword() });
    setEditingBranchId(null);
    setModalMode("create");
  };

  const openEdit = (branch) => {
    const d = branch.detail || {};
    setForm({
      name: branch.name || "",
      slug: d.slug || slugify(branch.name),
      locality: d.locality || "",
      city: d.city || "",
      state: d.state || "",
      country: d.country || "India",
      pincode: d.pincode || "",
      address: branch.address || "",
      phone: branch.phone || d.phone || "",
      whatsappNumber: d.whatsappNumber || branch.phone || "",
      email: branch.email || d.email || "",
      businessHours: branch.businessHours || d.hours || "9:30 AM – 9:30 PM",
      weeklyOff: branch.weeklyOff || d.weeklyOff || "",
      latitude: branch.latitude != null ? String(branch.latitude) : (d.latitude != null ? String(d.latitude) : ""),
      longitude: branch.longitude != null ? String(branch.longitude) : (d.longitude != null ? String(d.longitude) : ""),
      mapUrl: d.mapUrl || "",
      coverImage: d.coverImage || "",
      facilities: Array.isArray(d.facilities) ? d.facilities.join(", ") : (d.facilities || ""),
      description: d.description || "",
      ownerName: branch.owner?.name || "",
      ownerEmail: branch.owner?.email || "",
      ownerPhone: branch.owner?.phone || "",
      ownerPassword: ""
    });
    setEditingBranchId(branch.id);
    setModalMode("edit");
  };

  const handleAutoGeocode = async () => {
    const query = [form.address, form.locality, form.city, form.state, form.country]
      .filter(Boolean)
      .join(", ");
    if (!query.trim()) {
      onStatus?.({ error: "Enter address or city first to detect coordinates.", success: "" });
      return;
    }
    setGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
      );
      const data = await res.json();
      if (Array.isArray(data) && data[0]) {
        setForm((prev) => ({
          ...prev,
          latitude: Number(data[0].lat).toFixed(6),
          longitude: Number(data[0].lon).toFixed(6)
        }));
        onStatus?.({ error: "", success: `Coordinates detected via OpenStreetMap: ${data[0].lat}, ${data[0].lon}` });
      } else {
        onStatus?.({ error: "Could not find coordinates for that address. Try entering city + locality.", success: "" });
      }
    } catch {
      onStatus?.({ error: "OpenStreetMap geocoding request failed. You can enter Latitude & Longitude manually.", success: "" });
    } finally {
      setGeocoding(false);
    }
  };

  const handleCoverUpload = async (file) => {
    if (!file) return;
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const { data } = await api.post("/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      if (data?.url) {
        setForm((prev) => ({ ...prev, coverImage: data.url }));
      }
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Failed to upload cover image"), success: "" });
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSaveStore = async (e) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      onStatus?.({ error: "Please sign in with a SUPER_ADMIN account to create or update franchise stores.", success: "" });
      return;
    }
    setSubmitting(true);
    onStatus?.({ error: "", success: "" });
    try {
      if (modalMode === "create") {
        const { data } = await api.post("/super-admin/franchise/stores", {
          ...form,
          salonId
        });
        setModalMode(null);
        setCredentialsModal({
          ...data.credentials,
          whatsappNumber: form.whatsappNumber || form.ownerPhone || form.phone
        });
        onStatus?.({
          error: "",
          success: `Franchise store "${form.name}" created & synced to Styluxe Web!`
        });
        await onReload?.();
      } else if (modalMode === "edit" && editingBranchId) {
        await api.patch(`/super-admin/franchise/stores/${editingBranchId}`, {
          ...form,
          salonId
        });
        setModalMode(null);
        onStatus?.({
          error: "",
          success: `Updated "${form.name}" details & synced to Styluxe Web.`
        });
        await onReload?.();
      }
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Failed to save franchise store"), success: "" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetCredentials = async (branch) => {
    const emailInput = window.prompt(
      `Confirm or enter Franchise Owner email for "${branch.name}":`,
      branch.owner?.email || branch.email || ""
    );
    if (!emailInput || !emailInput.trim()) return;
    const nameInput = branch.owner?.name || `${branch.name} Owner`;
    try {
      const { data } = await api.post(`/super-admin/franchise/stores/${branch.id}/reset-credentials`, {
        salonId,
        ownerName: nameInput,
        ownerEmail: emailInput.trim()
      });
      setCredentialsModal({
        ...data.credentials,
        whatsappNumber: branch.detail?.whatsappNumber || branch.owner?.phone || branch.phone
      });
      await onReload?.();
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Could not reset store credentials"), success: "" });
    }
  };

  const buildCredentialsText = (creds) => {
    const loginUrl = creds.loginUrl || FRANCHISE_PANEL_URL;
    return [
      `Welcome to Styluxe Franchise Network!`,
      ``,
      `Store: ${creds.branchName}`,
      `Dashboard Login: ${loginUrl}`,
      `Email: ${creds.email}`,
      `Password: ${creds.password}`,
      ``,
      `You can manage your branch appointments (including Mini Web booking requests), POS billing, staff, and inventory directly from your branch dashboard.`
    ].join("\n");
  };

  const handleCopyCredentials = () => {
    if (!credentialsModal) return;
    navigator.clipboard?.writeText(buildCredentialsText(credentialsModal)).then(() => {
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 2000);
    });
  };

  const handleShareWhatsApp = () => {
    if (!credentialsModal) return;
    const digits = String(credentialsModal.whatsappNumber || "").replace(/\D/g, "");
    const text = encodeURIComponent(buildCredentialsText(credentialsModal));
    const url = digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const filtered = branches.filter((b) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const d = b.detail || {};
    return (
      (b.name || "").toLowerCase().includes(q) ||
      (b.address || "").toLowerCase().includes(q) ||
      (d.city || "").toLowerCase().includes(q) ||
      (d.locality || "").toLowerCase().includes(q) ||
      (b.owner?.email || "").toLowerCase().includes(q)
    );
  });

  const inputStyle = {
    width: "100%",
    padding: "9px 12px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    fontSize: 13,
    background: "#fff",
    color: "#0f172a"
  };

  const labelStyle = {
    display: "block",
    fontSize: 12,
    fontWeight: 600,
    color: "#475569",
    marginBottom: 5
  };

  return (
    <div>
      {/* Top Bar */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          padding: "18px 22px",
          marginBottom: 18,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
            Franchise Stores ({branches.length})
          </h2>
          <p style={{ margin: "3px 0 0", fontSize: 13, color: "#64748b" }}>
            Create franchise stores with full storefront details (WhatsApp, address, lat/lng for OSRM distance) and share branch login credentials with franchise owners.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Search stores, city, or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...inputStyle, width: 220 }}
          />
          <button
            type="button"
            onClick={openCreate}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "10px 18px",
              borderRadius: 10,
              border: "none",
              background: "#0d3b26",
              color: "#fff",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer"
            }}
          >
            <Plus size={16} /> Create New Franchise Store
          </button>
        </div>
      </div>

      {/* Stores Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
          gap: 16
        }}
      >
        {filtered.map((branch) => {
          const d = branch.detail || {};
          const hasCoords = branch.latitude != null && branch.longitude != null;
          return (
            <div
              key={branch.id}
              style={{
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: 14,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between"
              }}
            >
              <div>
                <div style={{ position: "relative", height: 140, background: "#0d3b26" }}>
                  {d.coverImage ? (
                    <img
                      src={d.coverImage}
                      alt={branch.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "rgba(255,255,255,0.4)"
                      }}
                    >
                      <Building2 size={40} />
                    </div>
                  )}
                  <span
                    style={{
                      position: "absolute",
                      top: 10,
                      right: 10,
                      padding: "4px 10px",
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                      background: branch.isActive !== false ? "#dcfce7" : "#fee2e2",
                      color: branch.isActive !== false ? "#166534" : "#991b1b"
                    }}
                  >
                    {branch.isActive !== false ? "Active Live" : "Inactive"}
                  </span>
                  {hasCoords && (
                    <span
                      style={{
                        position: "absolute",
                        bottom: 10,
                        left: 10,
                        padding: "3px 9px",
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 600,
                        background: "rgba(15, 23, 42, 0.78)",
                        color: "#fff",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4
                      }}
                    >
                      <Navigation size={11} /> OSRM GPS Ready
                    </span>
                  )}
                </div>

                <div style={{ padding: 16 }}>
                  <h3 style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 700, color: "#0f172a" }}>
                    {branch.name}
                  </h3>
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 10 }}>
                    {[d.locality, d.city, d.state].filter(Boolean).join(", ") || "Location not set"}
                  </div>

                  <div style={{ display: "grid", gap: 6, fontSize: 12, color: "#334155" }}>
                    <div style={{ display: "flex", gap: 7, alignItems: "flex-start" }}>
                      <MapPin size={14} color="#0d3b26" style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>{branch.address || "No address added"}</span>
                    </div>
                    <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <MessageCircle size={13} color="#16a34a" />
                        {d.whatsappNumber || branch.phone || "No WhatsApp"}
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <Clock size={13} color="#64748b" />
                        {branch.businessHours || d.hours || "9:30 AM – 9:30 PM"}
                      </span>
                    </div>
                  </div>

                  {/* Franchise Owner Box */}
                  <div
                    style={{
                      marginTop: 12,
                      padding: "10px 12px",
                      borderRadius: 10,
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      fontSize: 12
                    }}
                  >
                    <div style={{ fontWeight: 700, color: "#0f172a", display: "flex", alignItems: "center", gap: 6 }}>
                      <User size={13} color="#0d3b26" />
                      Franchise Owner: {branch.owner?.name || "Not assigned"}
                    </div>
                    <div style={{ color: "#64748b", marginTop: 2 }}>
                      {branch.owner?.email || "No owner login email linked"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div
                style={{
                  padding: "12px 16px",
                  borderTop: "1px solid #f1f5f9",
                  background: "#fafbfc",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                  flexWrap: "wrap"
                }}
              >
                <button
                  type="button"
                  onClick={() => openEdit(branch)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "7px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                    color: "#0f172a",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                >
                  <Edit3 size={13} /> Edit Store Details
                </button>
                <button
                  type="button"
                  onClick={() => handleResetCredentials(branch)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "7px 12px",
                    borderRadius: 8,
                    border: "1px solid #bbf7d0",
                    background: "#f0fdf4",
                    color: "#15803d",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                >
                  <KeyRound size={13} /> Credentials
                </button>
                <button
                  type="button"
                  disabled={togglingId === branch.id}
                  onClick={() => handleToggleStoreStatus(branch)}
                  title={branch.isActive !== false ? "Pause Store" : "Activate Store"}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    padding: "7px 10px",
                    borderRadius: 8,
                    border: branch.isActive !== false ? "1px solid #fecaca" : "1px solid #bbf7d0",
                    background: branch.isActive !== false ? "#fef2f2" : "#f0fdf4",
                    color: branch.isActive !== false ? "#dc2626" : "#15803d",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                >
                  <Power size={13} /> {branch.isActive !== false ? "Pause" : "Activate"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE / EDIT FRANCHISE STORE MODAL */}
      {modalMode && (
        <div
          onClick={() => setModalMode(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 780,
              maxHeight: "92vh",
              background: "#fff",
              borderRadius: 16,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 24px 60px rgba(0,0,0,0.25)"
            }}
          >
            <div
              style={{
                background: "#0d3b26",
                color: "#fff",
                padding: "16px 22px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <div>
                <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#bbf7d0", fontWeight: 700 }}>
                  Styluxe Franchise Network
                </div>
                <h3 style={{ margin: "2px 0 0", fontSize: 18, fontWeight: 700 }}>
                  {modalMode === "create" ? "Create New Franchise Store & Owner Credentials" : `Edit Store — ${form.name}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                style={{ background: "rgba(255,255,255,0.14)", color: "#fff", border: "none", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveStore} style={{ padding: 22, overflowY: "auto", display: "grid", gap: 18 }}>
              {/* Section 1: Storefront Details */}
              <div>
                <h4 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0d3b26", borderBottom: "1px solid #e2e8f0", paddingBottom: 6 }}>
                  1. Store &amp; Franchise Details Page Info
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Store / Studio Name *</label>
                    <input
                      required
                      style={inputStyle}
                      placeholder="e.g. Styluxe Salon – Jubilee Hills"
                      value={form.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((p) => ({
                          ...p,
                          name: val,
                          slug: !p.slug || p.slug === slugify(p.name) ? slugify(val) : p.slug
                        }));
                      }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>URL Slug</label>
                    <input
                      style={inputStyle}
                      placeholder="styluxe-jubilee-hills"
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Locality / Area *</label>
                    <input
                      required
                      style={inputStyle}
                      placeholder="e.g. Jubilee Hills"
                      value={form.locality}
                      onChange={(e) => setForm({ ...form, locality: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>City *</label>
                    <input
                      required
                      style={inputStyle}
                      placeholder="e.g. Hyderabad"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>State *</label>
                    <input
                      required
                      style={inputStyle}
                      placeholder="e.g. Telangana"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Pin Code</label>
                    <input
                      style={inputStyle}
                      placeholder="500033"
                      value={form.pincode}
                      onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>WhatsApp Number * (with country code)</label>
                    <input
                      required
                      style={inputStyle}
                      placeholder="919876543210"
                      value={form.whatsappNumber}
                      onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Contact Phone</label>
                    <input
                      style={inputStyle}
                      placeholder="+91 98765 43210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Store Email</label>
                    <input
                      type="email"
                      style={inputStyle}
                      placeholder="jubileehills@styluxe.in"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Business Hours</label>
                    <input
                      style={inputStyle}
                      placeholder="9:30 AM – 9:30 PM"
                      value={form.businessHours}
                      onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <label style={labelStyle}>Full Street Address *</label>
                  <textarea
                    required
                    rows={2}
                    style={inputStyle}
                    placeholder="Plot No, Building Name, Road, Landmark, City, State, Pincode"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
              </div>

              {/* Section 2: GPS Coordinates for OSRM Driving Distance */}
              <div style={{ padding: 14, borderRadius: 12, background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0d3b26" }}>
                      2. Store GPS Coordinates (Powers OSRM Driving Distance on Styluxe Web)
                    </div>
                    <div style={{ fontSize: 11, color: "#166534" }}>
                      Auto-detect from address using OpenStreetMap or paste exact Latitude &amp; Longitude.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoGeocode}
                    disabled={geocoding}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      padding: "7px 12px",
                      borderRadius: 8,
                      border: "none",
                      background: "#0d3b26",
                      color: "#fff",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: geocoding ? "not-allowed" : "pointer"
                    }}
                  >
                    <Navigation size={13} /> {geocoding ? "Detecting..." : "Auto-Detect Lat/Lng"}
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                  <div>
                    <label style={labelStyle}>Latitude</label>
                    <input
                      style={inputStyle}
                      placeholder="17.4326"
                      value={form.latitude}
                      onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Longitude</label>
                    <input
                      style={inputStyle}
                      placeholder="78.4071"
                      value={form.longitude}
                      onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Google Maps URL (Optional)</label>
                    <input
                      style={inputStyle}
                      placeholder="https://maps.google.com/..."
                      value={form.mapUrl}
                      onChange={(e) => setForm({ ...form, mapUrl: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Cover Image & Amenities */}
              <div>
                <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
                  {form.coverImage ? (
                    <img
                      src={form.coverImage}
                      alt="Cover"
                      style={{ width: 84, height: 58, borderRadius: 8, objectFit: "cover", border: "1px solid #cbd5e1" }}
                    />
                  ) : (
                    <div style={{ width: 84, height: 58, borderRadius: 8, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                      <ImageIcon size={20} />
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <label style={labelStyle}>Studio Cover Photo (Cloudinary)</label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <label
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          padding: "8px 12px",
                          borderRadius: 8,
                          background: "#0d3b26",
                          color: "#fff",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: uploadingCover ? "not-allowed" : "pointer"
                        }}
                      >
                        <ImageIcon size={13} /> {uploadingCover ? "Uploading..." : "Upload Photo"}
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleCoverUpload(f);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      <input
                        style={{ ...inputStyle, flex: 1 }}
                        placeholder="Or paste image URL..."
                        value={form.coverImage}
                        onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ display: "grid", gap: 10 }}>
                  <div>
                    <label style={labelStyle}>Facilities &amp; Amenities (comma-separated)</label>
                    <input
                      style={inputStyle}
                      value={form.facilities}
                      onChange={(e) => setForm({ ...form, facilities: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Studio Description (Shown on Franchise Details Page)</label>
                    <textarea
                      rows={2}
                      style={inputStyle}
                      placeholder="Describe the studio ambiance, signature services, parking, etc."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Franchise Owner Login Credentials (Create mode) */}
              {modalMode === "create" && (
                <div style={{ padding: 14, borderRadius: 12, background: "#fffbeb", border: "1px solid #fde68a" }}>
                  <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700, color: "#92400e", display: "flex", alignItems: "center", gap: 6 }}>
                    <KeyRound size={15} /> 3. Franchise Owner Dashboard Credentials
                  </h4>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                    <div>
                      <label style={labelStyle}>Owner Full Name *</label>
                      <input
                        required
                        style={inputStyle}
                        placeholder="e.g. Vikram Reddy"
                        value={form.ownerName}
                        onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Owner Login Email *</label>
                      <input
                        type="email"
                        required
                        style={inputStyle}
                        placeholder="vikram@styluxe-franchise.in"
                        value={form.ownerEmail}
                        onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Owner Phone</label>
                      <input
                        style={inputStyle}
                        placeholder="+91 9876543210"
                        value={form.ownerPhone}
                        onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Temporary Password *</label>
                      <div style={{ display: "flex", gap: 6 }}>
                        <input
                          required
                          style={{ ...inputStyle, flex: 1 }}
                          value={form.ownerPassword}
                          onChange={(e) => setForm({ ...form, ownerPassword: e.target.value })}
                        />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, ownerPassword: generatePassword() })}
                          title="Generate Strong Password"
                          style={{ padding: "0 10px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}
                        >
                          <RefreshCw size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Footer */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 8, borderTop: "1px solid #e2e8f0" }}>
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  style={{ padding: "10px 18px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", color: "#334155", fontWeight: 600, fontSize: 13, cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ padding: "10px 22px", borderRadius: 8, border: "none", background: "#0d3b26", color: "#fff", fontWeight: 700, fontSize: 13, cursor: submitting ? "not-allowed" : "pointer", opacity: submitting ? 0.7 : 1 }}
                >
                  {submitting
                    ? "Saving..."
                    : modalMode === "create"
                      ? "Create Store & Generate Credentials"
                      : "Save Store Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SHAREABLE CREDENTIALS MODAL */}
      {credentialsModal && (
        <div
          onClick={() => setCredentialsModal(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 480,
              background: "#fff",
              borderRadius: 16,
              padding: 24,
              boxShadow: "0 24px 60px rgba(0,0,0,0.28)"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: "#dcfce7", color: "#15803d", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <KeyRound size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                    Franchise Owner Credentials
                  </h3>
                  <div style={{ fontSize: 12, color: "#64748b" }}>{credentialsModal.branchName}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCredentialsModal(null)}
                style={{ background: "#f1f5f9", border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, fontSize: 13, display: "grid", gap: 8, marginBottom: 18 }}>
              <div><strong>Login Portal:</strong> <code>{credentialsModal.loginUrl || FRANCHISE_PANEL_URL}</code></div>
              <div><strong>Owner Name:</strong> {credentialsModal.ownerName}</div>
              <div><strong>Email:</strong> <code>{credentialsModal.email}</code></div>
              <div><strong>Password:</strong> <code style={{ background: "#fef3c7", padding: "2px 6px", borderRadius: 4, fontWeight: 700 }}>{credentialsModal.password}</code></div>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={handleCopyCredentials}
                style={{
                  flex: 1,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  padding: "10px 14px",
                  borderRadius: 9,
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                  color: "#0f172a",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer"
                }}
              >
                {copiedCreds ? <Check size={15} color="#16a34a" /> : <Copy size={15} />}
                {copiedCreds ? "Copied!" : "Copy Credentials"}
              </button>
              <button
                type="button"
                onClick={handleShareWhatsApp}
                style={{
                  flex: 1,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  padding: "10px 14px",
                  borderRadius: 9,
                  border: "none",
                  background: "#16a34a",
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer"
                }}
              >
                <Share2 size={15} /> Share on WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
