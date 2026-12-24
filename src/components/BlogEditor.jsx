import { useMemo, useState } from "react";
import {
  FileText,
  Plus,
  Search,
  Edit2,
  Trash2,
  ExternalLink,
  Star,
  Image as ImageIcon,
  X,
  Globe
} from "lucide-react";
import { api, formatApiError } from "../api/client";
import RichTextEditor from "./RichTextEditor";

const DEFAULT_CATEGORIES = [
  "Hair Care",
  "Skin & Glow",
  "Grooming & Bridal",
  "Salon Franchise",
  "Beauty & Care"
];

const slugify = (v) =>
  String(v || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function extractHtmlContent(blog) {
  if (!blog) return "";
  if (typeof blog.content === "string" && blog.content.trim()) return blog.content;
  if (blog.content && typeof blog.content === "object" && blog.content.rawHtml) return blog.content.rawHtml;
  const parts = [];
  if (blog.intro) parts.push(`<p>${blog.intro}</p>`);
  if (blog.keyTakeaway) parts.push(`<blockquote><strong>Key Takeaway:</strong> ${blog.keyTakeaway}</blockquote>`);
  const secs = Array.isArray(blog.sections) ? blog.sections : [];
  secs.forEach((sec) => {
    if (sec.heading) parts.push(`<h2>${sec.heading}</h2>`);
    if (sec.bodyText) {
      sec.bodyText.split(/\n\s*\n/).forEach((p) => {
        if (p.trim()) parts.push(`<p>${p.trim()}</p>`);
      });
    }
    if (Array.isArray(sec.bulletPoints) && sec.bulletPoints.length) {
      parts.push(`<ul>\n${sec.bulletPoints.map((b) => `  <li>${b}</li>`).join("\n")}\n</ul>`);
    }
    if (sec.quote) parts.push(`<blockquote>${sec.quote}</blockquote>`);
  });
  if (blog.conclusion) parts.push(`<p>${blog.conclusion}</p>`);
  return parts.join("\n\n");
}

function normalizeForTable(b, idx) {
  return {
    id: b.id || `blog-${idx}`,
    title: b.title || "Untitled Article",
    slug: b.slug || slugify(b.title || `article-${idx}`),
    coverImage: b.coverImage || b.image || "",
    category: b.category || "Hair Care",
    excerpt: b.excerpt || b.subtitle || "",
    author: typeof b.author === "string" ? b.author : (b.authorName || b.author?.name || "Styluxe Editorial Team"),
    authorDesignation: b.authorDesignation || b.authorRole || b.author?.role || "Styluxe Beauty & Research",
    authorAvatar: b.authorAvatar || b.author?.avatar || "",
    readingTime: b.readingTime || b.readTime || "5 min read",
    content: extractHtmlContent(b),
    seoTitle: b.seoTitle || "",
    metaDescription: b.metaDescription || "",
    seoKeywords: Array.isArray(b.tags) ? b.tags.join(", ") : (b.seoKeywords || b.tags || ""),
    publishDate: b.publishDate || b.date || new Date().toISOString().split("T")[0],
    status: b.status || "published",
    isFeatured: Boolean(b.isFeatured)
  };
}

export default function BlogEditor({ blogs = [], onChange, onStatus }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [activeFormTab, setActiveFormTab] = useState("content"); // content | image | seo_publishing
  const [editingIndex, setEditingIndex] = useState(null);
  const [previewBlog, setPreviewBlog] = useState(null);
  const [uploadingField, setUploadingField] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    coverImage: "",
    category: "Hair Care",
    excerpt: "",
    author: "Styluxe Editorial Team",
    authorDesignation: "Styluxe Beauty & Research",
    authorAvatar: "",
    readingTime: "5 min read",
    content: "",
    seoTitle: "",
    metaDescription: "",
    seoKeywords: "hair care, styluxe salon, beauty tips",
    publishDate: new Date().toISOString().split("T")[0],
    status: "published",
    isFeatured: false
  });
  const [formErrors, setFormErrors] = useState({});

  const normalizedList = useMemo(
    () => blogs.map((b, idx) => ({ item: normalizeForTable(b, idx), idx })),
    [blogs]
  );

  const blogCategories = useMemo(() => {
    const set = new Set([...DEFAULT_CATEGORIES]);
    normalizedList.forEach(({ item }) => {
      if (item.category) set.add(item.category.trim());
    });
    if (formData.category) set.add(formData.category.trim());
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [normalizedList, formData.category]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return normalizedList
      .filter(({ item }) => {
        const matchSearch =
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.excerpt.toLowerCase().includes(q) ||
          item.author.toLowerCase().includes(q);
        const matchCat = categoryFilter === "all" || item.category.toLowerCase() === categoryFilter.toLowerCase();
        const matchStatus = statusFilter === "all" || item.status === statusFilter;
        return matchSearch && matchCat && matchStatus;
      })
      .sort((a, b) => {
        const featA = a.item.isFeatured ? 1 : 0;
        const featB = b.item.isFeatured ? 1 : 0;
        if (featA !== featB) return featB - featA;
        return new Date(b.item.publishDate || 0).getTime() - new Date(a.item.publishDate || 0).getTime();
      });
  }, [normalizedList, searchQuery, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleOpenAdd = () => {
    setEditingIndex(null);
    setActiveFormTab("content");
    setFormData({
      title: "",
      slug: "",
      coverImage: "",
      category: "Hair Care",
      excerpt: "",
      author: "Styluxe Editorial Team",
      authorDesignation: "Styluxe Beauty & Research",
      authorAvatar: "",
      readingTime: "5 min read",
      content: `<h2>Introduction</h2>\n<p>Share expert salon tips, beauty rituals, or franchise insights with your readers.</p>`,
      seoTitle: "",
      metaDescription: "",
      seoKeywords: "hair care, salon tips, styluxe",
      publishDate: new Date().toISOString().split("T")[0],
      status: "published",
      isFeatured: false
    });
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (idx) => {
    const item = normalizeForTable(blogs[idx], idx);
    setEditingIndex(idx);
    setActiveFormTab("content");
    setFormData(item);
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleTitleChange = (val) => {
    setFormData((prev) => ({
      ...prev,
      title: val,
      slug: editingIndex === null ? slugify(val) : prev.slug,
      seoTitle: !prev.seoTitle ? `${val} | Styluxe Salons` : prev.seoTitle
    }));
  };

  const handleToggleFeatured = (idx, e) => {
    e?.stopPropagation();
    const next = [...blogs];
    const nextFeatured = !next[idx]?.isFeatured;
    next[idx] = { ...next[idx], isFeatured: nextFeatured };
    onChange(next);
    onStatus?.({
      error: "",
      success: nextFeatured
        ? "Marked as ★ Featured (displayed on top). Click 'Publish Changes' to save."
        : "Removed from Featured. Click 'Publish Changes' to save."
    });
  };

  const handleDelete = (idx) => {
    const title = blogs[idx]?.title || "this article";
    if (!window.confirm(`Permanently delete "${title}"? Click 'Publish Changes' afterward to save.`)) return;
    onChange(blogs.filter((_, i) => i !== idx));
  };

  const handleUploadImage = async (field, file) => {
    if (!file) return;
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const { data } = await api.post("/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      if (data?.url) {
        setFormData((prev) => ({ ...prev, [field]: data.url }));
      }
    } catch (err) {
      onStatus?.({ error: formatApiError(err, "Image upload failed"), success: "" });
    } finally {
      setUploadingField("");
    }
  };

  const handleSaveBlog = (e, statusOverride) => {
    e?.preventDefault();
    const errors = {};
    if (!formData.title.trim()) errors.title = "Article title is required";
    if (!formData.excerpt.trim()) errors.excerpt = "Short excerpt is required";
    if (!formData.content.trim()) errors.content = "Article body content is required";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setActiveFormTab("content");
      return;
    }

    const finalStatus = statusOverride || formData.status || "published";
    const record = {
      id: editingIndex !== null ? blogs[editingIndex]?.id || `blog-${Date.now()}` : `blog-${Date.now()}`,
      title: formData.title.trim(),
      slug: formData.slug.trim() || slugify(formData.title),
      coverImage: formData.coverImage.trim(),
      image: formData.coverImage.trim(),
      category: formData.category.trim() || "Hair Care",
      excerpt: formData.excerpt.trim(),
      author: formData.author.trim() || "Styluxe Editorial Team",
      authorName: formData.author.trim() || "Styluxe Editorial Team",
      authorDesignation: formData.authorDesignation.trim(),
      authorRole: formData.authorDesignation.trim(),
      authorAvatar: formData.authorAvatar.trim(),
      readingTime: formData.readingTime.trim() || "5 min read",
      readTime: formData.readingTime.trim() || "5 min read",
      content: formData.content,
      seoTitle: formData.seoTitle.trim() || `${formData.title.trim()} | Styluxe Salons`,
      metaDescription: formData.metaDescription.trim() || formData.excerpt.trim(),
      seoKeywords: formData.seoKeywords.trim(),
      tags: formData.seoKeywords.trim(),
      publishDate: formData.publishDate || new Date().toISOString().split("T")[0],
      date: formData.publishDate || new Date().toISOString().split("T")[0],
      status: finalStatus,
      isFeatured: Boolean(formData.isFeatured)
    };

    const next = [...blogs];
    if (editingIndex !== null) {
      next[editingIndex] = record;
    } else {
      next.unshift(record);
    }
    onChange(next);
    setIsFormModalOpen(false);
    onStatus?.({
      error: "",
      success: `Article "${record.title}" ${editingIndex !== null ? "updated" : "added"}! Click 'Publish Changes' in the top bar to go live.`
    });
  };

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
    color: "#334155",
    marginBottom: 5
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
            Blog &amp; Articles Management
          </h2>
          <p style={{ margin: "3px 0 0", fontSize: 13, color: "#64748b" }}>
            Publish salon care guides, beauty rituals, and franchise stories directly to Styluxe Web (`/news`).
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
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
          <Plus size={16} /> Write New Article
        </button>
      </div>

      {/* Control Bar */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          padding: "14px 16px",
          marginBottom: 16,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10
        }}
      >
        <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 360 }}>
          <Search size={14} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <input
            type="text"
            placeholder="Search by article title, author, or excerpt..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            style={{ ...inputStyle, paddingLeft: 34 }}
          />
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            style={{ ...inputStyle, width: "auto", minWidth: 160 }}
          >
            <option value="all">All Categories</option>
            {blogCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            style={{ ...inputStyle, width: "auto", minWidth: 130 }}
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Articles Table (TeaMaxAdmin Style) */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left", color: "#64748b", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                <th style={{ padding: "12px 16px" }}>Article</th>
                <th style={{ padding: "12px 14px" }}>Category</th>
                <th style={{ padding: "12px 14px" }}>Author</th>
                <th style={{ padding: "12px 14px" }}>Publish Date</th>
                <th style={{ padding: "12px 14px" }}>Status</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 48, textAlign: "center", color: "#94a3b8" }}>
                    <FileText size={36} style={{ opacity: 0.4, marginBottom: 8 }} />
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#334155" }}>No blog articles found</div>
                    <div style={{ fontSize: 12, marginTop: 4 }}>Click &ldquo;Write New Article&rdquo; to publish your first salon article.</div>
                  </td>
                </tr>
              ) : (
                paginated.map(({ item, idx }) => (
                  <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 16px", maxWidth: 380 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        {item.coverImage ? (
                          <img
                            src={item.coverImage}
                            alt={item.title}
                            style={{ width: 56, height: 42, borderRadius: 8, objectFit: "cover", border: "1px solid #e2e8f0", flexShrink: 0 }}
                          />
                        ) : (
                          <div style={{ width: 56, height: 42, borderRadius: 8, background: "#f0fdf4", color: "#0d3b26", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <FileText size={18} />
                          </div>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            <span style={{ fontWeight: 700, color: "#0f172a" }}>{item.title}</span>
                            <button
                              type="button"
                              onClick={(e) => handleToggleFeatured(idx, e)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 3,
                                padding: "2px 7px",
                                borderRadius: 999,
                                fontSize: 10,
                                fontWeight: 700,
                                cursor: "pointer",
                                border: item.isFeatured ? "1px solid #fcd34d" : "1px dashed #cbd5e1",
                                background: item.isFeatured ? "#fef3c7" : "#fff",
                                color: item.isFeatured ? "#92400e" : "#64748b"
                              }}
                            >
                              {item.isFeatured ? (
                                <>
                                  <Star size={10} fill="#f59e0b" color="#f59e0b" /> Featured
                                </>
                              ) : (
                                "+ Feature"
                              )}
                            </button>
                          </div>
                          <div style={{ fontSize: 12, color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 320, marginTop: 2 }}>
                            {item.excerpt}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: "12px 14px" }}>
                      <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 9px", borderRadius: 6, background: "#f1f5f9", color: "#334155", border: "1px solid #e2e8f0" }}>
                        {item.category}
                      </span>
                    </td>

                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        {item.authorAvatar ? (
                          <img src={item.authorAvatar} alt={item.author} style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }} />
                        ) : (
                          <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#e2e8f0", color: "#334155", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                            {item.author.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>{item.author}</span>
                      </div>
                    </td>

                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>{item.publishDate}</div>
                      <div style={{ fontSize: 11, color: "#94a3b8" }}>{item.readingTime}</div>
                    </td>

                    <td style={{ padding: "12px 14px" }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "3px 9px",
                          borderRadius: 999,
                          background: item.status === "published" ? "#dcfce7" : "#f1f5f9",
                          color: item.status === "published" ? "#166534" : "#475569"
                        }}
                      >
                        {item.status === "published" ? "Published" : "Draft"}
                      </span>
                    </td>

                    <td style={{ padding: "12px 16px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        <button
                          type="button"
                          onClick={(e) => handleToggleFeatured(idx, e)}
                          title={item.isFeatured ? "Unfeature" : "Mark as Featured"}
                          style={{ padding: 6, borderRadius: 7, border: "none", background: item.isFeatured ? "#fffbeb" : "transparent", color: item.isFeatured ? "#f59e0b" : "#94a3b8", cursor: "pointer" }}
                        >
                          <Star size={15} fill={item.isFeatured ? "#f59e0b" : "none"} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewBlog(item)}
                          title="Preview Public Article"
                          style={{ padding: 6, borderRadius: 7, border: "none", background: "transparent", color: "#475569", cursor: "pointer" }}
                        >
                          <ExternalLink size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(idx)}
                          title="Edit Article"
                          style={{ padding: 6, borderRadius: 7, border: "none", background: "transparent", color: "#0d3b26", cursor: "pointer" }}
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(idx)}
                          title="Delete Article"
                          style={{ padding: 6, borderRadius: 7, border: "none", background: "transparent", color: "#dc2626", cursor: "pointer" }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderTop: "1px solid #e2e8f0", fontSize: 12 }}>
            <span style={{ color: "#64748b" }}>
              Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length} articles
            </span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button type="button" disabled={safePage <= 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} style={{ padding: "5px 11px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>Previous</button>
              <span style={{ fontWeight: 600 }}>Page {safePage} / {totalPages}</span>
              <button type="button" disabled={safePage >= totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} style={{ padding: "5px 11px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>Next</button>
            </div>
          </div>
        )}
      </div>

      {/* ADD / EDIT 3-TAB MODAL (Matching TeaMaxAdmin BlogsPage) */}
      {isFormModalOpen && (
        <div
          onClick={() => setIsFormModalOpen(false)}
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
              maxWidth: 880,
              maxHeight: "92vh",
              background: "#fff",
              borderRadius: 16,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 24px 60px rgba(0,0,0,0.28)"
            }}
          >
            {/* Modal Header */}
            <div style={{ background: "#0d3b26", color: "#fff", padding: "16px 22px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
                  {editingIndex !== null ? `Edit Article: ${formData.title || "Untitled"}` : "Write New Styluxe Blog Article"}
                </h3>
                <div style={{ fontSize: 12, color: "#bbf7d0", marginTop: 2 }}>
                  Compose rich text content, upload media to Cloudinary, and configure SEO &amp; publishing.
                </div>
              </div>
              <button type="button" onClick={() => setIsFormModalOpen(false)} style={{ background: "rgba(255,255,255,0.14)", color: "#fff", border: "none", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={16} />
              </button>
            </div>

            {/* 3-Tab Sub-Navigation */}
            <div style={{ padding: "12px 22px", borderBottom: "1px solid #e2e8f0", display: "flex", gap: 8, background: "#f8fafc", flexWrap: "wrap" }}>
              {[
                { id: "content", label: "1. Content & Author" },
                { id: "image", label: "2. Featured Media" },
                { id: "seo_publishing", label: "3. SEO & SERP Preview" }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveFormTab(t.id)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 8,
                    border: "none",
                    background: activeFormTab === t.id ? "#0d3b26" : "#fff",
                    color: activeFormTab === t.id ? "#fff" : "#475569",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: activeFormTab === t.id ? "0 1px 3px rgba(0,0,0,0.12)" : "inset 0 0 0 1px #e2e8f0"
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveBlog} style={{ padding: 22, overflowY: "auto", flex: 1 }}>
              {/* TAB 1: CONTENT & AUTHOR */}
              {activeFormTab === "content" && (
                <div style={{ display: "grid", gap: 14 }}>
                  <div>
                    <label style={labelStyle}>Article Title *</label>
                    <input
                      style={{ ...inputStyle, borderColor: formErrors.title ? "#dc2626" : "#cbd5e1" }}
                      placeholder="e.g. Keratin Smoothing vs. Hair Botox: Which Is Right for Indian Hair?"
                      value={formData.title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                    />
                    {formErrors.title && <div style={{ color: "#dc2626", fontSize: 11, marginTop: 4 }}>{formErrors.title}</div>}
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
                    <div>
                      <label style={labelStyle}>URL Slug</label>
                      <input style={inputStyle} value={formData.slug} onChange={(e) => setFormData({ ...formData, slug: slugify(e.target.value) })} />
                    </div>
                    <div>
                      <label style={labelStyle}>Category</label>
                      <select style={inputStyle} value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                        {blogCategories.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Reading Time</label>
                      <input style={inputStyle} placeholder="5 min read" value={formData.readingTime} onChange={(e) => setFormData({ ...formData, readingTime: e.target.value })} />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                    <div>
                      <label style={labelStyle}>Author Name</label>
                      <input style={inputStyle} value={formData.author} onChange={(e) => setFormData({ ...formData, author: e.target.value })} />
                    </div>
                    <div>
                      <label style={labelStyle}>Author Designation</label>
                      <input style={inputStyle} value={formData.authorDesignation} onChange={(e) => setFormData({ ...formData, authorDesignation: e.target.value })} />
                    </div>
                  </div>

                  <div>
                    <label style={labelStyle}>Short Excerpt * (Shown on /news cards)</label>
                    <textarea
                      rows={2}
                      style={{ ...inputStyle, borderColor: formErrors.excerpt ? "#dc2626" : "#cbd5e1" }}
                      placeholder="1–2 sentence summary of the article..."
                      value={formData.excerpt}
                      onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                    />
                    {formErrors.excerpt && <div style={{ color: "#dc2626", fontSize: 11, marginTop: 4 }}>{formErrors.excerpt}</div>}
                  </div>

                  <div>
                    <label style={labelStyle}>Article Body Content * (Rich Text / HTML + Inline Cloudinary Images)</label>
                    <RichTextEditor
                      value={formData.content}
                      onChange={(val) => setFormData({ ...formData, content: val })}
                    />
                    {formErrors.content && <div style={{ color: "#dc2626", fontSize: 11, marginTop: 4 }}>{formErrors.content}</div>}
                  </div>
                </div>
              )}

              {/* TAB 2: FEATURED MEDIA */}
              {activeFormTab === "image" && (
                <div style={{ display: "grid", gap: 18 }}>
                  <div style={{ padding: 16, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                    <label style={labelStyle}>Featured Cover Image (Cloudinary)</label>
                    {formData.coverImage && (
                      <img
                        src={formData.coverImage}
                        alt="Cover Preview"
                        style={{ width: "100%", maxHeight: 240, objectFit: "cover", borderRadius: 10, marginBottom: 12, border: "1px solid #cbd5e1" }}
                      />
                    )}
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 8, background: "#0d3b26", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                        <ImageIcon size={14} /> {uploadingField === "coverImage" ? "Uploading..." : "Upload Cover Image"}
                        <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { if (e.target.files?.[0]) handleUploadImage("coverImage", e.target.files[0]); e.target.value = ""; }} />
                      </label>
                      <input
                        style={{ ...inputStyle, flex: 1 }}
                        placeholder="Or paste Cloudinary image URL..."
                        value={formData.coverImage}
                        onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ padding: 16, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                    {formData.authorAvatar ? (
                      <img src={formData.authorAvatar} alt="Author" style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover", border: "1px solid #cbd5e1" }} />
                    ) : (
                      <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#e2e8f0", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b", fontWeight: 700 }}>
                        {formData.author?.charAt(0) || "S"}
                      </div>
                    )}
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <label style={labelStyle}>Author Avatar (Optional)</label>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "8px 12px", borderRadius: 8, background: "#0d3b26", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                          <ImageIcon size={13} /> {uploadingField === "authorAvatar" ? "Uploading..." : "Upload Avatar"}
                          <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { if (e.target.files?.[0]) handleUploadImage("authorAvatar", e.target.files[0]); e.target.value = ""; }} />
                        </label>
                        <input
                          style={{ ...inputStyle, flex: 1 }}
                          placeholder="Or paste avatar URL..."
                          value={formData.authorAvatar}
                          onChange={(e) => setFormData({ ...formData, authorAvatar: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: SEO & SERP PREVIEW */}
              {activeFormTab === "seo_publishing" && (
                <div style={{ display: "grid", gap: 14 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
                    <div>
                      <label style={labelStyle}>Publish Date</label>
                      <input type="date" style={inputStyle} value={formData.publishDate} onChange={(e) => setFormData({ ...formData, publishDate: e.target.value })} />
                    </div>
                    <div>
                      <label style={labelStyle}>Status</label>
                      <select style={inputStyle} value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                        <option value="published">Published (Live)</option>
                        <option value="draft">Draft (Hidden)</option>
                      </select>
                    </div>
                    <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: 8 }}>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, color: "#92400e", cursor: "pointer" }}>
                        <input type="checkbox" checked={Boolean(formData.isFeatured)} onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })} />
                        ★ Feature on Top
                      </label>
                    </div>
                  </div>

                  <div>
                    <label style={labelStyle}>SEO Title</label>
                    <input style={inputStyle} value={formData.seoTitle} onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value })} />
                  </div>
                  <div>
                    <label style={labelStyle}>Meta Description</label>
                    <textarea rows={2} style={inputStyle} value={formData.metaDescription} onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })} />
                  </div>
                  <div>
                    <label style={labelStyle}>SEO Keywords (comma-separated)</label>
                    <input style={inputStyle} value={formData.seoKeywords} onChange={(e) => setFormData({ ...formData, seoKeywords: e.target.value })} />
                  </div>

                  {/* Live Google SERP Preview */}
                  <div style={{ padding: 16, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: 8, display: "flex", alignItems: "center", gap: 5 }}>
                      <Globe size={12} /> Live Google Search Preview
                    </div>
                    <div style={{ fontSize: 12, color: "#15803d" }}>
                      https://www.styluxe.in/news/{formData.slug || "your-article-slug"}
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 600, color: "#1d4ed8", margin: "2px 0 4px" }}>
                      {formData.seoTitle || formData.title || "Your Article Title | Styluxe Salons"}
                    </div>
                    <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.5 }}>
                      {formData.metaDescription || formData.excerpt || "Your article summary will appear here in Google search results."}
                    </div>
                  </div>
                </div>
              )}
            </form>

            {/* Modal Footer */}
            <div style={{ padding: "14px 22px", borderTop: "1px solid #e2e8f0", background: "#f8fafc", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                Tab: <strong style={{ textTransform: "capitalize" }}>{activeFormTab.replace("_", " ")}</strong>
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={() => setIsFormModalOpen(false)} style={{ padding: "9px 16px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                  Cancel
                </button>
                <button type="button" onClick={(e) => handleSaveBlog(e, "draft")} style={{ padding: "9px 16px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#f1f5f9", color: "#334155", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                  Save Draft
                </button>
                <button type="button" onClick={(e) => handleSaveBlog(e, "published")} style={{ padding: "9px 20px", borderRadius: 8, border: "none", background: "#0d3b26", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                  {editingIndex !== null ? "Update Article" : "Save & Publish"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIVE ARTICLE PREVIEW MODAL */}
      {previewBlog && (
        <div
          onClick={() => setPreviewBlog(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1050,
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
            style={{ width: "100%", maxWidth: 780, maxHeight: "90vh", background: "#fff", borderRadius: 16, overflow: "hidden", display: "flex", flexDirection: "column" }}
          >
            <div style={{ padding: "14px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 14, color: "#0d3b26" }}>Public Article Preview</strong>
              <button type="button" onClick={() => setPreviewBlog(null)} style={{ background: "#f1f5f9", border: "none", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={15} />
              </button>
            </div>
            <div style={{ padding: 24, overflowY: "auto" }}>
              <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999, background: "#f0fdf4", color: "#0d3b26" }}>
                {previewBlog.category}
              </span>
              <h1 style={{ margin: "10px 0 8px", fontSize: 26, color: "#0f172a" }}>{previewBlog.title}</h1>
              <div style={{ fontSize: 12, color: "#64748b", marginBottom: 16 }}>
                By <strong>{previewBlog.author}</strong> · {previewBlog.publishDate} · {previewBlog.readingTime}
              </div>
              {previewBlog.coverImage && (
                <img src={previewBlog.coverImage} alt={previewBlog.title} style={{ width: "100%", maxHeight: 320, objectFit: "cover", borderRadius: 12, marginBottom: 18 }} />
              )}
              <div
                style={{ fontSize: 15, lineHeight: 1.75, color: "#1e293b" }}
                dangerouslySetInnerHTML={{ __html: previewBlog.content || `<p>${previewBlog.excerpt}</p>` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
