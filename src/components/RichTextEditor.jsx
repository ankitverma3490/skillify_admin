import { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Image as ImageIcon,
  Table as TableIcon,
  Eye,
  Edit3
} from "lucide-react";
import { api, formatApiError } from "../api/client";

export default function RichTextEditor({
  value = "",
  onChange,
  placeholder = "Write your salon article content here..."
}) {
  const [isPreview, setIsPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const insertTag = (startTag, endTag = "") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.substring(start, end) || "text";
    const replacement = `${startTag}${selected}${endTag}`;
    const next = value.substring(0, start) + replacement + value.substring(end);
    onChange(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + startTag.length, start + startTag.length + selected.length);
    }, 0);
  };

  const insertBlock = (snippet) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value ? `${value}\n` : ""}${snippet}\n`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const before = value.substring(0, start);
    const after = value.substring(end);
    const prefix = before && !before.endsWith("\n") ? "\n" : "";
    const suffix = after && !after.startsWith("\n") ? "\n" : "";
    const next = `${before}${prefix}${snippet}${suffix}${after}`;
    onChange(next);
    setTimeout(() => {
      el.focus();
      const pos = start + prefix.length + snippet.length;
      el.setSelectionRange(pos, pos);
    }, 0);
  };

  const handleInsertLink = () => {
    const url = window.prompt("Enter URL (https://...):", "https://");
    if (!url || !url.trim()) return;
    insertTag(`<a href="${url.trim()}" target="_blank" rel="noopener noreferrer">`, "</a>");
  };

  const handleInsertTable = () => {
    insertBlock(
      `<table>\n  <thead>\n    <tr><th>Parameter</th><th>Option A</th><th>Option B</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>Duration</td><td>60 mins</td><td>90 mins</td></tr>\n    <tr><td>Best For</td><td>Normal hair</td><td>Frizzy hair</td></tr>\n  </tbody>\n</table>`
    );
  };

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const { data } = await api.post("/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      if (data?.url) {
        const alt = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
        insertBlock(
          `<img src="${data.url}" alt="${alt}" style="border-radius:12px;margin:16px 0;width:100%;max-height:400px;object-fit:cover;" />`
        );
      }
    } catch (err) {
      setUploadError(formatApiError(err, "Image upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const toolBtn = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "6px 8px",
    borderRadius: 6,
    border: "1px solid transparent",
    background: "transparent",
    color: "#334155",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 600
  };

  return (
    <div style={{ border: "1px solid #cbd5e1", borderRadius: 10, overflow: "hidden", background: "#fff" }}>
      {/* Formatting Toolbar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 4,
          padding: "8px 10px",
          background: "#f8fafc",
          borderBottom: "1px solid #e2e8f0"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 2 }}>
          <button type="button" style={toolBtn} title="Bold" onClick={() => insertTag("<strong>", "</strong>")}>
            <Bold size={14} />
          </button>
          <button type="button" style={toolBtn} title="Italic" onClick={() => insertTag("<em>", "</em>")}>
            <Italic size={14} />
          </button>
          <button type="button" style={toolBtn} title="Underline" onClick={() => insertTag("<u>", "</u>")}>
            <Underline size={14} />
          </button>
          <span style={{ width: 1, height: 18, background: "#cbd5e1", margin: "0 4px" }} />
          <button type="button" style={toolBtn} title="Heading 1" onClick={() => insertTag("<h1>", "</h1>")}>
            <Heading1 size={14} />
          </button>
          <button type="button" style={toolBtn} title="Heading 2" onClick={() => insertTag("<h2>", "</h2>")}>
            <Heading2 size={14} />
          </button>
          <button type="button" style={toolBtn} title="Heading 3" onClick={() => insertTag("<h3>", "</h3>")}>
            <Heading3 size={14} />
          </button>
          <span style={{ width: 1, height: 18, background: "#cbd5e1", margin: "0 4px" }} />
          <button type="button" style={toolBtn} title="Bullet List" onClick={() => insertBlock("<ul>\n  <li>Point 1</li>\n  <li>Point 2</li>\n</ul>")}>
            <List size={14} />
          </button>
          <button type="button" style={toolBtn} title="Numbered List" onClick={() => insertBlock("<ol>\n  <li>Step 1</li>\n  <li>Step 2</li>\n</ol>")}>
            <ListOrdered size={14} />
          </button>
          <button type="button" style={toolBtn} title="Quote" onClick={() => insertTag("<blockquote>", "</blockquote>")}>
            <Quote size={14} />
          </button>
          <button type="button" style={toolBtn} title="Insert Link" onClick={handleInsertLink}>
            <LinkIcon size={14} />
          </button>
          <button type="button" style={toolBtn} title="Insert Table" onClick={handleInsertTable}>
            <TableIcon size={14} />
          </button>
          <button
            type="button"
            disabled={uploading}
            style={{ ...toolBtn, background: "#ecfdf5", color: "#0d3b26", borderColor: "#bbf7d0", gap: 4, marginLeft: 4 }}
            title="Upload & Insert Image (Cloudinary)"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImageIcon size={14} /> {uploading ? "Uploading..." : "Insert Image"}
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleImageFile} />
        </div>

        <button
          type="button"
          onClick={() => setIsPreview((p) => !p)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "5px 10px",
            borderRadius: 6,
            border: "1px solid #cbd5e1",
            background: isPreview ? "#0d3b26" : "#fff",
            color: isPreview ? "#fff" : "#334155",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer"
          }}
        >
          {isPreview ? <Edit3 size={13} /> : <Eye size={13} />}
          {isPreview ? "Edit HTML" : "Preview"}
        </button>
      </div>

      {uploadError && (
        <div style={{ padding: "8px 12px", background: "#fef2f2", color: "#b91c1c", fontSize: 12, borderBottom: "1px solid #fecaca" }}>
          {uploadError}
        </div>
      )}

      {isPreview ? (
        <div
          style={{ padding: 16, minHeight: 240, maxHeight: 380, overflowY: "auto", fontSize: 14, lineHeight: 1.7, color: "#1e293b" }}
          dangerouslySetInnerHTML={{ __html: value || "<p style='color:#94a3b8'>Nothing to preview yet...</p>" }}
        />
      ) : (
        <textarea
          ref={textareaRef}
          rows={11}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            width: "100%",
            padding: 14,
            border: "none",
            outline: "none",
            fontSize: 13,
            lineHeight: 1.6,
            color: "#0f172a",
            resize: "vertical",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
          }}
        />
      )}
    </div>
  );
}
