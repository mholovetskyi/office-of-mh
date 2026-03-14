import { useEffect, useMemo, useState } from "react";
import type { UiLanguage } from "../i18n";
import { pickLang } from "../i18n";
import type { ArtifactItem } from "../api";
import { getArtifacts, saveArtifactContent, getArtifactDownloadUrl } from "../api";
import MessageContent from "./MessageContent";

interface ArtifactsCatalogProps {
  uiLanguage: UiLanguage;
  onClose: () => void;
}

const PAGE_SIZE = 5;

function fmtDate(ts: number | null | undefined): string {
  if (!ts) return "-";
  const d = new Date(ts);
  if (isNaN(d.getTime())) return "-";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extFromPath(p: string | null): string {
  if (!p) return "";
  const dot = p.lastIndexOf(".");
  return dot >= 0 ? p.slice(dot).toLowerCase() : "";
}

const EXT_FILTERS = [".md", ".txt", ".json", ".yaml", ".csv", ".html"] as const;

export default function ArtifactsCatalog({ uiLanguage, onClose }: ArtifactsCatalogProps) {
  const t = (text: { ko: string; en: string; ja?: string; zh?: string }) => pickLang(uiLanguage, text);

  const [artifacts, setArtifacts] = useState<ArtifactItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [extFilter, setExtFilter] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    getArtifacts()
      .then((items) => setArtifacts(items))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let items = artifacts;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        (a) =>
          (a.path ?? "").toLowerCase().includes(q) ||
          (a.title ?? "").toLowerCase().includes(q) ||
          (a.task_title ?? "").toLowerCase().includes(q),
      );
    }
    if (extFilter) {
      items = items.filter((a) => extFromPath(a.path) === extFilter);
    }
    return items;
  }, [artifacts, search, extFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(page, 0), totalPages - 1);
  const pageStart = currentPage * PAGE_SIZE;
  const pageEnd = Math.min(pageStart + PAGE_SIZE, filtered.length);
  const pageItems = filtered.slice(pageStart, pageEnd);

  useEffect(() => {
    setPage(0);
  }, [search, extFilter]);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleEdit = (item: ArtifactItem) => {
    setEditing(item.id);
    setEditContent(item.content ?? "");
    setExpanded((prev) => ({ ...prev, [item.id]: true }));
  };

  const handleSave = async (item: ArtifactItem) => {
    if (!item.path || saving) return;
    setSaving(true);
    try {
      const result = await saveArtifactContent(item.path, editContent);
      // Update local state with new content
      setArtifacts((prev) =>
        prev.map((a) =>
          a.id === item.id
            ? { ...a, content: editContent, size_bytes: result.size_bytes, updated_at: result.updated_at }
            : a,
        ),
      );
      setEditing(null);
    } catch (err) {
      console.error("Failed to save:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async (item: ArtifactItem) => {
    try {
      await navigator.clipboard.writeText(item.content ?? "");
      setCopied(item.id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* ignore */
    }
  };

  const isMarkdown = (item: ArtifactItem) => {
    const ext = extFromPath(item.path);
    return ext === ".md" || ext === ".markdown";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative mx-4 w-full max-w-3xl rounded-2xl border shadow-2xl"
        style={{
          borderColor: "var(--th-border-strong)",
          background: "var(--th-bg-secondary)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: "1px solid var(--th-border)" }}
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">📂</span>
            <h2 className="text-lg font-bold" style={{ color: "var(--th-text-heading)" }}>
              {t({ ko: "산출물 카탈로그", en: "Artifact Catalog", ja: "成果物カタログ", zh: "产出物目录" })}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition"
            style={{ color: "var(--th-text-secondary)" }}
          >
            ✕
          </button>
        </div>

        {/* Search + Filter */}
        <div className="flex flex-wrap items-center gap-2 px-6 py-3" style={{ borderBottom: "1px solid var(--th-border)" }}>
          <div className="relative flex-1 min-w-[200px]">
            <span
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm"
              style={{ color: "var(--th-text-muted)" }}
            >
              🔍
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t({ ko: "파일명 검색...", en: "Search files...", ja: "ファイル検索...", zh: "搜索文件..." })}
              className="w-full rounded-lg py-1.5 pl-8 pr-3 text-sm outline-none"
              style={{
                background: "var(--th-input-bg)",
                border: "1px solid var(--th-input-border)",
                color: "var(--th-text-primary)",
              }}
            />
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setExtFilter(null)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${!extFilter ? "opacity-100" : "opacity-60 hover:opacity-80"}`}
              style={{
                background: !extFilter ? "var(--th-focus-ring)" : "var(--th-bg-surface)",
                color: !extFilter ? "#fff" : "var(--th-text-secondary)",
                border: `1px solid ${!extFilter ? "transparent" : "var(--th-border)"}`,
              }}
            >
              {t({ ko: "전체", en: "All", ja: "全て", zh: "全部" })}
            </button>
            {EXT_FILTERS.map((ext) => (
              <button
                key={ext}
                onClick={() => setExtFilter(extFilter === ext ? null : ext)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${extFilter === ext ? "opacity-100" : "opacity-60 hover:opacity-80"}`}
                style={{
                  background: extFilter === ext ? "var(--th-focus-ring)" : "var(--th-bg-surface)",
                  color: extFilter === ext ? "#fff" : "var(--th-text-secondary)",
                  border: `1px solid ${extFilter === ext ? "transparent" : "var(--th-border)"}`,
                }}
              >
                {ext}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-sm" style={{ color: "var(--th-text-muted)" }}>
                {t({ ko: "불러오는 중...", en: "Loading...", ja: "読み込み中...", zh: "加载中..." })}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="mb-2 text-3xl opacity-40">📭</span>
              <p className="text-sm" style={{ color: "var(--th-text-muted)" }}>
                {t({
                  ko: "산출물이 없습니다",
                  en: "No artifacts found",
                  ja: "成果物がありません",
                  zh: "没有找到产出物",
                })}
              </p>
            </div>
          ) : (
            <div className="space-y-2 px-4 py-3">
              {pageItems.map((item) => {
                const isExp = expanded[item.id] ?? false;
                const isEdit = editing === item.id;
                const ext = extFromPath(item.path);
                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-xl"
                    style={{ border: "1px solid var(--th-card-border)", background: "var(--th-card-bg)" }}
                  >
                    {/* Card header */}
                    <div className="flex items-start gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                            style={{
                              background: "var(--th-bg-surface)",
                              color: "var(--th-text-muted)",
                              border: "1px solid var(--th-border)",
                            }}
                          >
                            {ext || "file"}
                          </span>
                          <p className="truncate text-sm font-medium" style={{ color: "var(--th-text-primary)" }}>
                            {item.title}
                          </p>
                        </div>
                        <p className="mt-1 truncate text-xs" style={{ color: "var(--th-text-muted)" }}>
                          {item.path}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]" style={{ color: "var(--th-text-secondary)" }}>
                          <span>{fmtSize(item.size_bytes)}</span>
                          <span style={{ color: "var(--th-text-muted)" }}>&middot;</span>
                          <span>{fmtDate(item.updated_at)}</span>
                          {item.agent_name && (
                            <>
                              <span style={{ color: "var(--th-text-muted)" }}>&middot;</span>
                              <span>{uiLanguage === "ko" ? item.agent_name_ko || item.agent_name : item.agent_name}</span>
                            </>
                          )}
                          {item.task_title && (
                            <>
                              <span style={{ color: "var(--th-text-muted)" }}>&middot;</span>
                              <span className="truncate max-w-[200px]">{item.task_title}</span>
                            </>
                          )}
                        </div>
                      </div>
                      {/* Action buttons */}
                      <div className="flex flex-shrink-0 items-center gap-1">
                        <button
                          onClick={() => toggleExpand(item.id)}
                          className="rounded-lg px-2 py-1 text-[11px] font-medium transition"
                          style={{
                            background: "var(--th-bg-surface)",
                            color: "var(--th-text-secondary)",
                            border: "1px solid var(--th-border)",
                          }}
                          title={isExp ? "Collapse" : "View"}
                        >
                          {isExp ? "▲" : "▼"}
                        </button>
                        <button
                          onClick={() => (isEdit ? setEditing(null) : handleEdit(item))}
                          className="rounded-lg px-2 py-1 text-[11px] font-medium transition"
                          style={{
                            background: isEdit ? "var(--th-focus-ring)" : "var(--th-bg-surface)",
                            color: isEdit ? "#fff" : "var(--th-text-secondary)",
                            border: `1px solid ${isEdit ? "transparent" : "var(--th-border)"}`,
                          }}
                          title="Edit"
                        >
                          ✎
                        </button>
                        <button
                          onClick={() => handleCopy(item)}
                          className="rounded-lg px-2 py-1 text-[11px] font-medium transition"
                          style={{
                            background: copied === item.id ? "var(--th-focus-ring)" : "var(--th-bg-surface)",
                            color: copied === item.id ? "#fff" : "var(--th-text-secondary)",
                            border: `1px solid ${copied === item.id ? "transparent" : "var(--th-border)"}`,
                          }}
                          title="Copy"
                        >
                          {copied === item.id ? "✓" : "📋"}
                        </button>
                        <a
                          href={getArtifactDownloadUrl(item.path ?? "")}
                          download
                          className="inline-flex rounded-lg px-2 py-1 text-[11px] font-medium transition"
                          style={{
                            background: "var(--th-bg-surface)",
                            color: "var(--th-text-secondary)",
                            border: "1px solid var(--th-border)",
                          }}
                          title="Download"
                        >
                          ⬇
                        </a>
                      </div>
                    </div>

                    {/* Expanded content */}
                    {isExp && (
                      <div style={{ borderTop: "1px solid var(--th-border)" }}>
                        {isEdit ? (
                          <div className="p-3">
                            <textarea
                              value={editContent}
                              onChange={(e) => setEditContent(e.target.value)}
                              className="w-full rounded-lg p-3 text-xs font-mono outline-none"
                              style={{
                                background: "var(--th-input-bg)",
                                border: "1px solid var(--th-input-border)",
                                color: "var(--th-text-primary)",
                                minHeight: "200px",
                                maxHeight: "400px",
                                resize: "vertical",
                              }}
                            />
                            <div className="mt-2 flex items-center justify-end gap-2">
                              <button
                                onClick={() => setEditing(null)}
                                className="rounded-lg px-3 py-1.5 text-xs font-medium transition"
                                style={{
                                  background: "var(--th-bg-surface)",
                                  color: "var(--th-text-secondary)",
                                  border: "1px solid var(--th-border)",
                                }}
                              >
                                {t({ ko: "취소", en: "Cancel", ja: "キャンセル", zh: "取消" })}
                              </button>
                              <button
                                onClick={() => handleSave(item)}
                                disabled={saving}
                                className="rounded-lg px-3 py-1.5 text-xs font-medium transition disabled:opacity-50"
                                style={{
                                  background: "var(--th-focus-ring)",
                                  color: "#fff",
                                }}
                              >
                                {saving
                                  ? t({ ko: "저장 중...", en: "Saving...", ja: "保存中...", zh: "保存中..." })
                                  : t({ ko: "저장", en: "Save", ja: "保存", zh: "保存" })}
                              </button>
                            </div>
                          </div>
                        ) : isMarkdown(item) ? (
                          <div
                            className="max-h-80 overflow-auto p-4 text-sm"
                            style={{ color: "var(--th-text-primary)" }}
                          >
                            <MessageContent content={item.content ?? ""} />
                          </div>
                        ) : (
                          <pre
                            className="max-h-80 overflow-auto whitespace-pre-wrap p-4 text-xs font-mono"
                            style={{ color: "var(--th-text-primary)" }}
                          >
                            {item.content}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3" style={{ borderTop: "1px solid var(--th-border)" }}>
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: "var(--th-text-muted)" }}>
              {t({
                ko: `총 ${filtered.length}건`,
                en: `${filtered.length} artifacts`,
                ja: `全${filtered.length}件`,
                zh: `共${filtered.length}条`,
              })}
            </span>
            <div className="flex items-center gap-3">
              {totalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPage(currentPage - 1)}
                    disabled={currentPage <= 0}
                    className="rounded px-2 py-0.5 text-[11px] transition disabled:cursor-not-allowed disabled:opacity-40"
                    style={{
                      border: "1px solid var(--th-border)",
                      color: "var(--th-text-secondary)",
                    }}
                  >
                    {t({ ko: "이전", en: "Prev", ja: "前へ", zh: "上一页" })}
                  </button>
                  <span className="text-[11px]" style={{ color: "var(--th-text-muted)" }}>
                    {currentPage + 1} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage(currentPage + 1)}
                    disabled={currentPage >= totalPages - 1}
                    className="rounded px-2 py-0.5 text-[11px] transition disabled:cursor-not-allowed disabled:opacity-40"
                    style={{
                      border: "1px solid var(--th-border)",
                      color: "var(--th-text-secondary)",
                    }}
                  >
                    {t({ ko: "다음", en: "Next", ja: "次へ", zh: "下一页" })}
                  </button>
                </div>
              )}
              <button
                onClick={onClose}
                className="rounded-lg px-4 py-1.5 text-sm font-medium transition"
                style={{
                  background: "var(--th-bg-surface)",
                  color: "var(--th-text-secondary)",
                  border: "1px solid var(--th-border)",
                }}
              >
                {t({ ko: "닫기", en: "Close", ja: "閉じる", zh: "关闭" })}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
