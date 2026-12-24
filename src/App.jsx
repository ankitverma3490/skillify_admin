import { useEffect, useState } from "react";
import {
  ShieldCheck,
  LayoutDashboard,
  Building2,
  Sparkles,
  Tag,
  Star,
  FileText,
  Briefcase,
  Save,
  ExternalLink,
  LogOut,
  Plus,
  Trash2,
  Image as ImageIcon,
  Globe,
  Inbox,
  CreditCard,
  LifeBuoy,
  Scissors,
  Shield,
  Users
} from "lucide-react";
import {
  api,
  formatApiError,
  getSavedSession,
  saveSession,
  LIVE_WEB_URL
} from "./api/client";
import LoginPage from "./pages/LoginPage";
import FranchiseStoresSection from "./components/FranchiseStoresSection";
import FranchiseLeadsSection from "./components/FranchiseLeadsSection";
import PlansBillingSection from "./components/PlansBillingSection";
import SupportDeskSection from "./components/SupportDeskSection";
import ServicesCatalogSection from "./components/ServicesCatalogSection";
import PlatformSettingsSection from "./components/PlatformSettingsSection";
import TeamPermissionsSection from "./components/TeamPermissionsSection";
import ReviewsEditor from "./components/ReviewsEditor";
import BlogEditor from "./components/BlogEditor";

const DEFAULT_MINI_WEB = {
  siteUrl: LIVE_WEB_URL,
  hero: {
    eyebrow: "WELCOME TO STYLUXE",
    titleMain: "Confidence",
    titleItalic: "Begins With Care",
    pillars: "Luxury Hair • Beauty • Grooming",
    description:
      "Discover a salon experience designed around expert care, modern style, and confidence that lasts beyond your appointment.",
    heroImage: "",
    primaryCtaText: "Book Appointment",
    secondaryCtaText: "Explore Franchise"
  },
  contact: {
    phone: "",
    whatsappNumber: "",
    email: "",
    address: "",
    instagramUrl: "",
    facebookUrl: "",
    youtubeUrl: ""
  },
  branchDetails: {},
  offers: [],
  reviews: [],
  blogs: [],
  moments: [],
  franchiseOpportunities: []
};

const NAV_GROUPS = [
  {
    title: "FRANCHISE HQ",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "stores", label: "Franchise Stores", icon: Building2 },
      { id: "leads", label: "Franchise Leads", icon: Inbox },
      { id: "plans", label: "Plans & Billing", icon: CreditCard },
      { id: "support", label: "Support Desk", icon: LifeBuoy },
      { id: "team", label: "Staff & Permissions", icon: Users },
      { id: "platform", label: "Platform Settings", icon: Shield }
    ]
  },
  {
    title: "STYLUXE MINI WEB",
    items: [
      { id: "brand", label: "Home & Brand", icon: Sparkles },
      { id: "services", label: "Services Catalog", icon: Scissors },
      { id: "offers", label: "Global Offers", icon: Tag },
      { id: "reviews", label: "Reviews", icon: Star },
      { id: "blogs", label: "News & Blogs", icon: FileText },
      { id: "franchise", label: "Franchise Listings", icon: Briefcase }
    ]
  }
];

const slugify = (v) =>
  String(v || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export default function App() {
  const [session, setSession] = useState(() => getSavedSession());
  const [activeTab, setActiveTab] = useState("stores");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ error: "", success: "" });
  const [selectedSalonId, setSelectedSalonId] = useState("");
  const [meta, setMeta] = useState({
    salon: null,
    salons: [],
    branches: [],
    categories: [],
    services: []
  });
  const [config, setConfig] = useState(DEFAULT_MINI_WEB);
  const [newMomentUrl, setNewMomentUrl] = useState("");
  const [prefillLead, setPrefillLead] = useState(null);
  const [hqMember, setHqMember] = useState(null);

  const canAccessTab = (tabId) => {
    if (!hqMember) return true;
    const role = String(hqMember.role || "SUPER_ADMIN").toUpperCase();
    if (role === "SUPER_ADMIN" || role === "ADMIN") return true;
    if (tabId === "overview") return true;
    const perms = hqMember.permissions || {};
    return Array.isArray(perms[tabId]) && perms[tabId].includes("view");
  };

  const isSuperAdmin = session?.user?.systemRole === "SUPER_ADMIN";

  const loadData = async (salonIdOverride = selectedSalonId) => {
    if (!session?.accessToken) return;
    setLoading(true);
    try {
      let data = null;
      if (isSuperAdmin) {
        const res = await api.get("/super-admin/franchise/mini-web", {
          params: salonIdOverride ? { salonId: salonIdOverride } : {}
        });
        data = res.data;
      } else {
        // Fallback for SALON_OWNER preview
        const res = await api.get("/owner/mini-web");
        data = res.data;
      }

      const mw = data?.miniWeb && typeof data.miniWeb === "object" ? data.miniWeb : {};
      setHqMember(data?.currentHqMember || null);
      setMeta({
        salon: data?.salon || null,
        salons: Array.isArray(data?.salons) ? data.salons : [],
        branches: Array.isArray(data?.branches) ? data.branches : [],
        categories: Array.isArray(data?.categories) ? data.categories : [],
        services: Array.isArray(data?.services) ? data.services : []
      });
      if (!salonIdOverride && data?.salon?.id) {
        setSelectedSalonId(data.salon.id);
      }
      setConfig({
        ...DEFAULT_MINI_WEB,
        ...mw,
        hero: { ...DEFAULT_MINI_WEB.hero, ...(mw.hero || {}) },
        contact: { ...DEFAULT_MINI_WEB.contact, ...(mw.contact || {}) },
        branchDetails: mw.branchDetails && typeof mw.branchDetails === "object" ? mw.branchDetails : {},
        offers: Array.isArray(mw.offers) ? mw.offers : [],
        reviews: Array.isArray(mw.reviews) ? mw.reviews : [],
        blogs: Array.isArray(mw.blogs) ? mw.blogs : [],
        moments: Array.isArray(mw.moments) ? mw.moments : [],
        franchiseOpportunities: Array.isArray(mw.franchiseOpportunities) ? mw.franchiseOpportunities : []
      });
    } catch (err) {
      if (err?.response?.status === 401) {
        saveSession(null);
        setSession(null);
        return;
      }
      setStatus({ error: formatApiError(err, "Failed to load Super Admin Mini Web data"), success: "" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.accessToken) {
      loadData();
    }
  }, [session?.accessToken]);

  const handlePublish = async () => {
    setSaving(true);
    setStatus({ error: "", success: "" });
    try {
      const endpoint = isSuperAdmin ? "/super-admin/franchise/mini-web" : "/owner/mini-web";
      await api.put(
        endpoint,
        {
          ...config,
          branchesSnapshot: meta.branches.map((b) => ({
            id: b.id,
            name: b.name,
            address: b.address || "",
            phone: b.phone || ""
          }))
        },
        isSuperAdmin && selectedSalonId ? { params: { salonId: selectedSalonId } } : {}
      );
      setStatus({
        error: "",
        success: "Published! All global Mini Web changes are now live on Styluxe Web."
      });
    } catch (err) {
      setStatus({ error: formatApiError(err, "Failed to publish Mini Web changes"), success: "" });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    saveSession(null);
    setSession(null);
  };

  if (!session?.accessToken) {
    return <LoginPage onLoginSuccess={(data) => setSession(data)} />;
  }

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

  const cardStyle = {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: 20,
    marginBottom: 16
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f4f6f8" }}>
      {/* Executive Sidebar */}
      <aside
        style={{
          width: 256,
          background: "#071f14",
          color: "#e2e8f0",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "20px 14px",
          flexShrink: 0,
          position: "sticky",
          top: 0,
          height: "100vh"
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 8px 20px", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: "#15803d", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "#fff" }}>Styluxe HQ</div>
              <div style={{ fontSize: 11, color: "#86efac", fontWeight: 600 }}>Super Admin Panel</div>
            </div>
          </div>

          <nav style={{ marginTop: 14, display: "grid", gap: 14, overflowY: "auto", maxHeight: "calc(100vh - 190px)" }}>
            {NAV_GROUPS.map((group) => {
              const visibleItems = group.items.filter((item) => canAccessTab(item.id));
              if (visibleItems.length === 0) return null;
              return (
              <div key={group.title}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: "#6ee7b7", padding: "0 12px 6px", opacity: 0.8 }}>
                  {group.title}
                </div>
                <div style={{ display: "grid", gap: 3 }}>
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "9px 12px",
                          borderRadius: 9,
                          border: "none",
                          background: active ? "#14532d" : "transparent",
                          color: active ? "#ffffff" : "#cbd5e1",
                          fontSize: 13,
                          fontWeight: active ? 700 : 500,
                          cursor: "pointer",
                          textAlign: "left"
                        }}
                      >
                        <Icon size={15} />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              );
            })}
          </nav>
        </div>

        <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 14 }}>
          <div style={{ padding: "0 8px 10px", fontSize: 12 }}>
            <div style={{ fontWeight: 700, color: "#fff" }}>{session?.user?.name || "Super Admin"}</div>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>{session?.user?.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "9px 12px",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.14)",
              background: "rgba(255,255,255,0.05)",
              color: "#fca5a5",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {/* Topbar */}
        <header
          style={{
            background: "#ffffff",
            borderBottom: "1px solid #e2e8f0",
            padding: "14px 26px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap",
            position: "sticky",
            top: 0,
            zIndex: 50
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Globe size={18} color="#0d3b26" />
            <div>
              <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                {meta.salon?.name || "Styluxe Franchise Network"}
              </div>
              <div style={{ fontSize: 11, color: "#64748b" }}>
                Global Mini Website Control · Branch appointments handled individually by each franchise store
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {meta.salons.length > 1 && (
              <select
                value={selectedSalonId}
                onChange={(e) => {
                  setSelectedSalonId(e.target.value);
                  loadData(e.target.value);
                }}
                style={{ ...inputStyle, width: "auto", fontWeight: 600 }}
              >
                {meta.salons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.slug})
                  </option>
                ))}
              </select>
            )}
            <a
              href={config.siteUrl || LIVE_WEB_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "9px 14px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                background: "#fff",
                color: "#0f172a",
                fontSize: 13,
                fontWeight: 600,
                textDecoration: "none"
              }}
            >
              <ExternalLink size={14} /> Open Live Website
            </a>
            <button
              type="button"
              onClick={handlePublish}
              disabled={saving}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "9px 18px",
                borderRadius: 8,
                border: "none",
                background: "#0d3b26",
                color: "#fff",
                fontSize: 13,
                fontWeight: 700,
                cursor: saving ? "not-allowed" : "pointer",
                opacity: saving ? 0.7 : 1
              }}
            >
              <Save size={15} /> {saving ? "Publishing..." : "Publish Changes"}
            </button>
          </div>
        </header>

        {/* Body */}
        <main style={{ padding: "22px 26px", maxWidth: 1320, width: "100%", margin: "0 auto" }}>
          {(status.error || status.success) && (
            <div
              style={{
                padding: "12px 16px",
                borderRadius: 10,
                marginBottom: 16,
                fontSize: 13,
                fontWeight: 600,
                background: status.error ? "#fef2f2" : "#f0fdf4",
                border: `1px solid ${status.error ? "#fecaca" : "#bbf7d0"}`,
                color: status.error ? "#b91c1c" : "#15803d"
              }}
            >
              {status.error || status.success}
            </div>
          )}

          {loading ? (
            <div style={{ padding: 60, textAlign: "center", color: "#64748b", fontSize: 14 }}>
              Loading Franchise Super Admin workspace...
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {activeTab === "overview" && (
                <div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 16, marginBottom: 20 }}>
                    <div style={cardStyle}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>FRANCHISE STORES</div>
                      <div style={{ fontSize: 28, fontWeight: 800, color: "#0d3b26", marginTop: 6 }}>{meta.branches.length}</div>
                      <div style={{ fontSize: 12, color: "#16a34a", marginTop: 4 }}>Live on Styluxe Web</div>
                    </div>
                    <div style={cardStyle}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>GLOBAL SERVICES</div>
                      <div style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", marginTop: 6 }}>{meta.services.length}</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Across {meta.categories.length} categories</div>
                    </div>
                    <div style={cardStyle}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>PUBLISHED REVIEWS</div>
                      <div style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", marginTop: 6 }}>{config.reviews.length}</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Clients, stylists &amp; partners</div>
                    </div>
                    <div style={cardStyle}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>PUBLISHED BLOGS</div>
                      <div style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", marginTop: 6 }}>{config.blogs.length}</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>News &amp; beauty articles</div>
                    </div>
                  </div>

                  <div style={{ ...cardStyle, background: "#f0fdf4", borderColor: "#bbf7d0" }}>
                    <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 800, color: "#0d3b26" }}>
                      Franchise Operating Model
                    </h3>
                    <p style={{ margin: 0, fontSize: 13, color: "#166534", lineHeight: 1.6 }}>
                      <strong>Super Admin HQ</strong> controls the global brand website (Franchise Stores, Home &amp; Brand, Offers, Reviews, News &amp; Blogs, Franchise Listings) and creates new franchise stores with login credentials. Each <strong>Franchise Store Owner</strong> logs into their branch dashboard to manage their own online appointment requests, stylist assignment, POS billing, staff, and inventory.
                    </p>
                  </div>
                </div>
              )}

              {/* FRANCHISE STORES */}
              {activeTab === "stores" && (
                <FranchiseStoresSection
                  salonId={selectedSalonId}
                  branches={meta.branches}
                  isSuperAdmin={isSuperAdmin}
                  prefillLead={prefillLead}
                  onClearPrefill={() => setPrefillLead(null)}
                  onReload={() => loadData(selectedSalonId)}
                  onStatus={setStatus}
                />
              )}

              {/* FRANCHISE LEADS */}
              {activeTab === "leads" && (
                <FranchiseLeadsSection
                  salonId={selectedSalonId}
                  onConvertToStore={(lead) => {
                    setPrefillLead(lead);
                    setActiveTab("stores");
                  }}
                  onStatus={setStatus}
                />
              )}

              {/* PLANS & BILLING */}
              {activeTab === "plans" && <PlansBillingSection onStatus={setStatus} />}

              {/* SUPPORT DESK */}
              {activeTab === "support" && <SupportDeskSection onStatus={setStatus} />}

              {/* HQ STAFF & PERMISSIONS */}
              {activeTab === "team" && (
                <TeamPermissionsSection
                  currentUserId={session?.user?.id}
                  onStatus={setStatus}
                />
              )}

              {/* PLATFORM SETTINGS & AUDIT LOGS */}
              {activeTab === "platform" && <PlatformSettingsSection onStatus={setStatus} />}

              {/* GLOBAL SERVICES CATALOG */}
              {activeTab === "services" && (
                <ServicesCatalogSection
                  salonId={selectedSalonId}
                  services={meta.services}
                  categories={meta.categories}
                  onReload={() => loadData(selectedSalonId)}
                  onStatus={setStatus}
                />
              )}

              {/* HOME & BRAND */}
              {activeTab === "brand" && (
                <div>
                  <div style={cardStyle}>
                    <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>Website URL &amp; Hero Section</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
                      <div>
                        <label style={labelStyle}>Live Website URL</label>
                        <input style={inputStyle} value={config.siteUrl} onChange={(e) => setConfig({ ...config, siteUrl: e.target.value })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Hero Eyebrow</label>
                        <input style={inputStyle} value={config.hero.eyebrow} onChange={(e) => setConfig({ ...config, hero: { ...config.hero, eyebrow: e.target.value } })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Hero Main Title</label>
                        <input style={inputStyle} value={config.hero.titleMain} onChange={(e) => setConfig({ ...config, hero: { ...config.hero, titleMain: e.target.value } })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Hero Italic Title</label>
                        <input style={inputStyle} value={config.hero.titleItalic} onChange={(e) => setConfig({ ...config, hero: { ...config.hero, titleItalic: e.target.value } })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Hero Pillars Line</label>
                        <input style={inputStyle} value={config.hero.pillars} onChange={(e) => setConfig({ ...config, hero: { ...config.hero, pillars: e.target.value } })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Hero Image URL</label>
                        <input style={inputStyle} value={config.hero.heroImage} onChange={(e) => setConfig({ ...config, hero: { ...config.hero, heroImage: e.target.value } })} />
                      </div>
                    </div>
                    <div style={{ marginTop: 12 }}>
                      <label style={labelStyle}>Hero Description</label>
                      <textarea rows={3} style={inputStyle} value={config.hero.description} onChange={(e) => setConfig({ ...config, hero: { ...config.hero, description: e.target.value } })} />
                    </div>
                  </div>

                  <div style={cardStyle}>
                    <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>Global HQ Contact &amp; Social Links</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
                      <div>
                        <label style={labelStyle}>Phone</label>
                        <input style={inputStyle} value={config.contact.phone} onChange={(e) => setConfig({ ...config, contact: { ...config.contact, phone: e.target.value } })} />
                      </div>
                      <div>
                        <label style={labelStyle}>WhatsApp Number</label>
                        <input style={inputStyle} value={config.contact.whatsappNumber} onChange={(e) => setConfig({ ...config, contact: { ...config.contact, whatsappNumber: e.target.value } })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Email</label>
                        <input style={inputStyle} value={config.contact.email} onChange={(e) => setConfig({ ...config, contact: { ...config.contact, email: e.target.value } })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Head Office Address</label>
                        <input style={inputStyle} value={config.contact.address} onChange={(e) => setConfig({ ...config, contact: { ...config.contact, address: e.target.value } })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Instagram URL</label>
                        <input style={inputStyle} value={config.contact.instagramUrl} onChange={(e) => setConfig({ ...config, contact: { ...config.contact, instagramUrl: e.target.value } })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Facebook URL</label>
                        <input style={inputStyle} value={config.contact.facebookUrl} onChange={(e) => setConfig({ ...config, contact: { ...config.contact, facebookUrl: e.target.value } })} />
                      </div>
                      <div>
                        <label style={labelStyle}>YouTube URL</label>
                        <input style={inputStyle} value={config.contact.youtubeUrl} onChange={(e) => setConfig({ ...config, contact: { ...config.contact, youtubeUrl: e.target.value } })} />
                      </div>
                    </div>
                  </div>

                  <div style={cardStyle}>
                    <h3 style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 700 }}>Gallery Moments</h3>
                    <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                      <input
                        style={{ ...inputStyle, flex: 1 }}
                        placeholder="Paste image URL (https://...)"
                        value={newMomentUrl}
                        onChange={(e) => setNewMomentUrl(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newMomentUrl.trim()) return;
                          setConfig((p) => ({ ...p, moments: [...p.moments, newMomentUrl.trim()] }));
                          setNewMomentUrl("");
                        }}
                        style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, border: "none", background: "#0d3b26", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                      >
                        <ImageIcon size={14} /> Add Photo
                      </button>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
                      {config.moments.map((url, idx) => (
                        <div key={`${url}-${idx}`} style={{ position: "relative", borderRadius: 8, overflow: "hidden", border: "1px solid #e2e8f0" }}>
                          <img src={url} alt="" style={{ width: "100%", height: 100, objectFit: "cover", display: "block" }} />
                          <button
                            type="button"
                            onClick={() => setConfig((p) => ({ ...p, moments: p.moments.filter((_, i) => i !== idx) }))}
                            style={{ position: "absolute", top: 6, right: 6, background: "#dc2626", color: "#fff", border: "none", borderRadius: 6, padding: 4, cursor: "pointer" }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* GLOBAL OFFERS */}
              {activeTab === "offers" && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Global Offers ({config.offers.length})</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({
                          ...p,
                          offers: [
                            { id: `offer-${Date.now()}`, title: "", badge: "LIMITED OFFER", discountText: "", code: "", description: "", image: "", isPrimary: p.offers.length === 0, isActive: true },
                            ...p.offers
                          ]
                        }))
                      }
                      style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 15px", borderRadius: 8, border: "none", background: "#0d3b26", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                    >
                      <Plus size={14} /> Add Offer
                    </button>
                  </div>
                  {config.offers.map((offer, idx) => (
                    <div key={offer.id || idx} style={cardStyle}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                        <div style={{ display: "flex", gap: 14 }}>
                          <label style={{ fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                            <input
                              type="checkbox"
                              checked={offer.isActive !== false}
                              onChange={(e) => {
                                const next = [...config.offers];
                                next[idx] = { ...next[idx], isActive: e.target.checked };
                                setConfig({ ...config, offers: next });
                              }}
                            />
                            Active
                          </label>
                          <label style={{ fontSize: 12, fontWeight: 600, color: "#15803d", display: "flex", alignItems: "center", gap: 6 }}>
                            <input
                              type="checkbox"
                              checked={Boolean(offer.isPrimary)}
                              onChange={(e) => {
                                const next = config.offers.map((item, i) => ({
                                  ...item,
                                  isPrimary: e.target.checked ? i === idx : i === idx ? false : item.isPrimary
                                }));
                                setConfig({ ...config, offers: next });
                              }}
                            />
                            Primary Highlight
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfig({ ...config, offers: config.offers.filter((_, i) => i !== idx) })}
                          style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca", borderRadius: 6, padding: "5px 10px", fontSize: 12, cursor: "pointer" }}
                        >
                          Delete
                        </button>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
                        <div>
                          <label style={labelStyle}>Title *</label>
                          <input style={inputStyle} value={offer.title || ""} onChange={(e) => { const n = [...config.offers]; n[idx] = { ...n[idx], title: e.target.value }; setConfig({ ...config, offers: n }); }} />
                        </div>
                        <div>
                          <label style={labelStyle}>Badge</label>
                          <input style={inputStyle} value={offer.badge || ""} onChange={(e) => { const n = [...config.offers]; n[idx] = { ...n[idx], badge: e.target.value }; setConfig({ ...config, offers: n }); }} />
                        </div>
                        <div>
                          <label style={labelStyle}>Discount Text</label>
                          <input style={inputStyle} value={offer.discountText || ""} onChange={(e) => { const n = [...config.offers]; n[idx] = { ...n[idx], discountText: e.target.value }; setConfig({ ...config, offers: n }); }} />
                        </div>
                        <div>
                          <label style={labelStyle}>Coupon Code</label>
                          <input style={inputStyle} value={offer.code || ""} onChange={(e) => { const n = [...config.offers]; n[idx] = { ...n[idx], code: e.target.value }; setConfig({ ...config, offers: n }); }} />
                        </div>
                      </div>
                      <div style={{ marginTop: 10 }}>
                        <label style={labelStyle}>Description</label>
                        <textarea rows={2} style={inputStyle} value={offer.description || ""} onChange={(e) => { const n = [...config.offers]; n[idx] = { ...n[idx], description: e.target.value }; setConfig({ ...config, offers: n }); }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* REVIEWS */}
              {activeTab === "reviews" && (
                <ReviewsEditor
                  reviews={config.reviews}
                  branches={meta.branches}
                  defaultCity={meta.salon?.city || ""}
                  onChange={(nextReviews) => setConfig((p) => ({ ...p, reviews: nextReviews }))}
                  onStatus={setStatus}
                />
              )}

              {/* NEWS & BLOGS */}
              {activeTab === "blogs" && (
                <BlogEditor
                  blogs={config.blogs}
                  onChange={(nextBlogs) => setConfig((p) => ({ ...p, blogs: nextBlogs }))}
                  onStatus={setStatus}
                />
              )}

              {/* FRANCHISE OPPORTUNITIES */}
              {activeTab === "franchise" && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                      Franchise Opportunity Listings ({config.franchiseOpportunities.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({
                          ...p,
                          franchiseOpportunities: [
                            {
                              id: `fran-${Date.now()}`,
                              franchiseName: "",
                              slug: "",
                              country: "India",
                              state: "",
                              city: "",
                              status: "active",
                              minBudget: "₹12.5 Lakhs*",
                              spaceRequired: "600 – 1,000 sq.ft",
                              primaryImage: "",
                              shortDescription: ""
                            },
                            ...p.franchiseOpportunities
                          ]
                        }))
                      }
                      style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 15px", borderRadius: 8, border: "none", background: "#0d3b26", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                    >
                      <Plus size={14} /> Add Opportunity
                    </button>
                  </div>
                  {config.franchiseOpportunities.map((item, idx) => (
                    <div key={item.id || idx} style={cardStyle}>
                      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                        <button
                          type="button"
                          onClick={() => setConfig({ ...config, franchiseOpportunities: config.franchiseOpportunities.filter((_, i) => i !== idx) })}
                          style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca", borderRadius: 6, padding: "5px 10px", fontSize: 12, cursor: "pointer" }}
                        >
                          Delete
                        </button>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
                        <div>
                          <label style={labelStyle}>Title *</label>
                          <input
                            style={inputStyle}
                            placeholder="Styluxe Salon – Pune"
                            value={item.franchiseName || ""}
                            onChange={(e) => {
                              const n = [...config.franchiseOpportunities];
                              const val = e.target.value;
                              n[idx] = { ...n[idx], franchiseName: val, slug: n[idx].slug || slugify(val) };
                              setConfig({ ...config, franchiseOpportunities: n });
                            }}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>City</label>
                          <input style={inputStyle} value={item.city || ""} onChange={(e) => { const n = [...config.franchiseOpportunities]; n[idx] = { ...n[idx], city: e.target.value }; setConfig({ ...config, franchiseOpportunities: n }); }} />
                        </div>
                        <div>
                          <label style={labelStyle}>State</label>
                          <input style={inputStyle} value={item.state || ""} onChange={(e) => { const n = [...config.franchiseOpportunities]; n[idx] = { ...n[idx], state: e.target.value }; setConfig({ ...config, franchiseOpportunities: n }); }} />
                        </div>
                        <div>
                          <label style={labelStyle}>Min Budget</label>
                          <input style={inputStyle} value={item.minBudget || ""} onChange={(e) => { const n = [...config.franchiseOpportunities]; n[idx] = { ...n[idx], minBudget: e.target.value }; setConfig({ ...config, franchiseOpportunities: n }); }} />
                        </div>
                      </div>
                      <div style={{ marginTop: 10 }}>
                        <label style={labelStyle}>Short Description</label>
                        <textarea rows={2} style={inputStyle} value={item.shortDescription || ""} onChange={(e) => { const n = [...config.franchiseOpportunities]; n[idx] = { ...n[idx], shortDescription: e.target.value }; setConfig({ ...config, franchiseOpportunities: n }); }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
