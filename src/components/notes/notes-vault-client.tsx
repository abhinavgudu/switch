"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  Maximize2,
  Minimize2,
  NotebookPen,
  Pencil,
  Pin,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { SelectField } from "@/components/shared/select-field";
import { EmptyState } from "@/components/shared/empty-state";
import { CodeBlock } from "@/components/shared/code-block";
import { deleteNoteAction, saveNoteAction } from "@/features/notes/actions";
import type { Note, Technology, Topic } from "@/types/database";

type QuickFilter = "all" | "pinned" | "bookmarked" | "ai-tutor";

export function NotesVaultClient({
  notes,
  technologies,
  topics,
}: {
  notes: Note[];
  technologies: Technology[];
  topics: Pick<Topic, "id" | "title">[];
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [quickFilter, setQuickFilter] = React.useState<QuickFilter>("all");
  const [techFilter, setTechFilter] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(notes[0]?.id ?? null);
  // Default to beautiful Read/Preview mode when an existing note is selected
  const [previewMode, setPreviewMode] = React.useState(Boolean(notes[0]));
  const [noteExpanded, setNoteExpanded] = React.useState(false);
  const [pinnedOpen, setPinnedOpen] = React.useState(true);
  const [notesOpen, setNotesOpen] = React.useState(true);
  const [fullscreen, setFullscreen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const selected = notes.find((n) => n.id === selectedId) ?? null;

  const [form, setForm] = React.useState({
    title: selected?.title ?? "",
    content_markdown: selected?.content_markdown ?? "",
    technology_id: selected?.technology_id ?? "",
    topic_id: selected?.topic_id ?? "",
    tags: (selected?.tags ?? []).join(", "),
    is_pinned: selected?.is_pinned ?? false,
    is_bookmarked: selected?.is_bookmarked ?? false,
  });

  const selectNote = (note: Note | null) => {
    setSelectedId(note?.id ?? null);
    setForm({
      title: note?.title ?? "",
      content_markdown: note?.content_markdown ?? "",
      technology_id: note?.technology_id ?? "",
      topic_id: note?.topic_id ?? "",
      tags: (note?.tags ?? []).join(", "),
      is_pinned: note?.is_pinned ?? false,
      is_bookmarked: note?.is_bookmarked ?? false,
    });
    // Existing notes open collapsed in compact Reader mode; new note opens in Write mode
    setPreviewMode(Boolean(note));
    setNoteExpanded(false);
    setFullscreen(false);
  };

  const techMap = React.useMemo(
    () => new Map(technologies.map((t) => [t.id, t.name])),
    [technologies]
  );

  const counts = React.useMemo(
    () => ({
      all: notes.length,
      pinned: notes.filter((n) => n.is_pinned).length,
      bookmarked: notes.filter((n) => n.is_bookmarked).length,
      ai: notes.filter((n) => n.tags.includes("ai-tutor") || n.title.startsWith("AI Tutor:")).length,
    }),
    [notes]
  );

  const filtered = notes.filter((n) => {
    if (quickFilter === "pinned" && !n.is_pinned) return false;
    if (quickFilter === "bookmarked" && !n.is_bookmarked) return false;
    if (
      quickFilter === "ai-tutor" &&
      !n.tags.includes("ai-tutor") &&
      !n.title.startsWith("AI Tutor:")
    ) {
      return false;
    }
    if (techFilter && n.technology_id !== techFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      n.title.toLowerCase().includes(q) ||
      n.content_markdown.toLowerCase().includes(q) ||
      n.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const pinnedNotes = filtered.filter((n) => n.is_pinned);
  const otherNotes = filtered.filter((n) => !n.is_pinned);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveNoteAction(
      {
        title: form.title,
        content_markdown: form.content_markdown,
        technology_id: form.technology_id || null,
        topic_id: form.topic_id || null,
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        is_pinned: form.is_pinned,
        is_bookmarked: form.is_bookmarked,
      },
      selectedId
    );
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Note saved privately");
    if (res.id) setSelectedId(res.id);
    setPreviewMode(true);
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    const res = await deleteNoteAction(id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Note deleted");
    selectNote(null);
    router.refresh();
  };

  const handleCopy = async () => {
    if (!form.content_markdown) return;
    try {
      await navigator.clipboard.writeText(form.content_markdown);
      setCopied(true);
      toast.success("Note copied!");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy note");
    }
  };

  const renderMarkdownContent = (content: string) => (
    <div className="sr-prose rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 p-5 text-sm leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children, ...props }) {
            const match = /language-([\w-]+)/.exec(className || "");
            const raw = String(children).replace(/\n$/, "");
            if (match || raw.includes("\n")) {
              return (
                <CodeBlock
                  code={raw}
                  language={match?.[1] || "code"}
                  title="Code Snippet"
                />
              );
            }
            return (
              <code
                className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-xs text-indigo-200"
                {...props}
              >
                {children}
              </code>
            );
          },
          pre({ children }) {
            return <>{children}</>;
          },
        }}
      >
        {content || "*Nothing to preview yet.*"}
      </ReactMarkdown>
    </div>
  );

  const renderNoteItem = (n: Note) => {
    const isAi = n.tags.includes("ai-tutor") || n.title.startsWith("AI Tutor:");
    return (
      <li key={n.id}>
        <button
          type="button"
          onClick={() => selectNote(n)}
          className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
            selectedId === n.id
              ? "border-indigo-500/60 bg-indigo-500/15 shadow-sm"
              : "border-[var(--border)] bg-[var(--card)] hover:border-indigo-500/35 hover:bg-[var(--card-hover)]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="line-clamp-2 text-xs font-semibold leading-snug text-[var(--fg)]">
              {n.title}
            </span>
            <div className="flex items-center gap-1 shrink-0 pt-0.5">
              {n.is_pinned && <Pin className="h-3 w-3 text-amber-400" />}
              {n.is_bookmarked && (
                <Bookmark className="h-3 w-3 fill-indigo-400 text-indigo-400" />
              )}
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1">
            {isAi && (
              <Badge variant="violet" className="px-1.5 text-[10px]">
                <Sparkles className="h-2.5 w-2.5" /> AI Tutor
              </Badge>
            )}
            {n.technology_id && (
              <Badge variant="sky" className="px-1.5 text-[10px]">
                {techMap.get(n.technology_id)}
              </Badge>
            )}
            {n.tags
              .filter((t) => t !== "ai-tutor")
              .slice(0, 2)
              .map((tag) => (
                <Badge key={tag} variant="secondary" className="px-1.5 text-[10px]">
                  #{tag}
                </Badge>
              ))}
          </div>
          <div className="mt-1.5 text-[10px] text-[var(--fg-subtle)]">
            Updated {new Date(n.updated_at).toLocaleDateString()}
          </div>
        </button>
      </li>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Organized Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: `All (${counts.all})` },
              { id: "ai-tutor", label: `AI Tutor (${counts.ai})` },
              { id: "pinned", label: `Pinned (${counts.pinned})` },
              { id: "bookmarked", label: `Bookmarked (${counts.bookmarked})` },
            ] as Array<{ id: QuickFilter; label: string }>
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setQuickFilter(f.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                quickFilter === f.id
                  ? "border-indigo-400 bg-indigo-600/25 text-indigo-200"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SelectField
            className="h-8 w-44 text-xs"
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
          >
            <option value="">All Tech Stacks</option>
            {technologies.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </SelectField>
          <Button size="sm" onClick={() => selectNote(null)}>
            <Plus className="h-4 w-4" /> New Note
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Sidebar Note List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--fg-subtle)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, code, tags..."
              className="pl-9"
            />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<NotebookPen className="h-5 w-5" />}
              title="No matching notes"
              description="Save explanations from AI Tutor or create a Markdown note with colorful code blocks."
            />
          ) : (
            <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
              {pinnedNotes.length > 0 && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setPinnedOpen((o) => !o)}
                    className="flex w-full items-center justify-between px-1 text-[10px] font-bold uppercase tracking-wider text-amber-400 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Pin className="h-3 w-3" /> Pinned ({pinnedNotes.length})
                    </span>
                    {pinnedOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  {pinnedOpen && <ul className="space-y-2">{pinnedNotes.map(renderNoteItem)}</ul>}
                </div>
              )}

              {otherNotes.length > 0 && (
                <div className="space-y-2">
                  {pinnedNotes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setNotesOpen((o) => !o)}
                      className="flex w-full items-center justify-between px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-subtle)] cursor-pointer"
                    >
                      <span>Notes ({otherNotes.length})</span>
                      {notesOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  )}
                  {(pinnedNotes.length === 0 || notesOpen) && (
                    <ul className="space-y-2">{otherNotes.map(renderNoteItem)}</ul>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Reader / Editor Panel */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div className="min-w-0">
              <CardTitle className="truncate text-base">
                {previewMode && form.title ? form.title : selectedId ? "Edit Note" : "Create New Note"}
              </CardTitle>
              {previewMode && selected && (
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {selected.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant={tag === "ai-tutor" ? "violet" : "secondary"}
                      className="text-[10px]"
                    >
                      {tag === "ai-tutor" ? "AI Tutor" : `#${tag}`}
                    </Badge>
                  ))}
                  {selected.technology_id && (
                    <Badge variant="sky" className="text-[10px]">
                      {techMap.get(selected.technology_id)}
                    </Badge>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {form.content_markdown && (
                <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </Button>
              )}
              {previewMode && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFullscreen(true)}
                  title="Zoom to full screen"
                >
                  <Maximize2 className="h-3.5 w-3.5" /> Expand
                </Button>
              )}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setPreviewMode((p) => !p)}
              >
                {previewMode ? (
                  <>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Read Mode
                  </>
                )}
              </Button>
              {selectedId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-rose-400 hover:bg-rose-500/10"
                  onClick={() => handleDelete(selectedId)}
                  aria-label="Delete note"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {previewMode ? (
              noteExpanded ? (
                <div className="space-y-3">
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setNoteExpanded(false)}
                    >
                      <ChevronUp className="h-3.5 w-3.5" /> Collapse Note
                    </Button>
                  </div>
                  {renderMarkdownContent(form.content_markdown)}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setNoteExpanded(true)}
                  className="flex w-full flex-col gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)]/70 p-4 text-left transition-colors hover:border-indigo-500/50 hover:bg-[var(--card-hover)] cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-300">
                      Note collapsed for clean view
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-200">
                      Expand Note <ChevronDown className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs text-[var(--fg-muted)]">
                    {form.content_markdown
                      .replace(/[#*`>_-]+/g, " ")
                      .replace(/\s+/g, " ")
                      .trim()
                      .slice(0, 180) || "Click to expand and read this note."}
                  </p>
                </button>
              )
            ) : (
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="note-title">Title</Label>
                  <Input
                    id="note-title"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g., HashMap Internals & Interview Traps"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Technology</Label>
                    <SelectField
                      value={form.technology_id}
                      onChange={(e) => setForm({ ...form, technology_id: e.target.value })}
                    >
                      <option value="">None</option>
                      {technologies.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Linked Topic</Label>
                    <SelectField
                      value={form.topic_id}
                      onChange={(e) => setForm({ ...form, topic_id: e.target.value })}
                    >
                      <option value="">None</option>
                      {topics.map((tp) => (
                        <option key={tp.id} value={tp.id}>
                          {tp.title}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tags (comma-separated)</Label>
                    <Input
                      value={form.tags}
                      onChange={(e) => setForm({ ...form, tags: e.target.value })}
                      placeholder="javascript, ai-tutor, trick"
                    />
                  </div>
                </div>

                <Textarea
                  className="min-h-[340px] font-mono text-xs leading-relaxed"
                  value={form.content_markdown}
                  onChange={(e) => setForm({ ...form, content_markdown: e.target.value })}
                  placeholder={"# Summary\n\nWrite Markdown notes, tables, and ```javascript code blocks..."}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs text-[var(--fg-muted)]">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.is_pinned}
                        onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
                        className="accent-indigo-500"
                      />
                      Pin note
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.is_bookmarked}
                        onChange={(e) => setForm({ ...form, is_bookmarked: e.target.checked })}
                        className="accent-indigo-500"
                      />
                      Bookmark
                    </label>
                  </div>
                  <Button type="submit" disabled={saving}>
                    <Save className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Note"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Full-Screen Reader Overlay */}
      {fullscreen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[var(--bg)]/98 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[var(--fg)]">
                {form.title || "Note"}
              </div>
              <div className="text-[11px] text-[var(--fg-muted)]">Full-screen reading mode</div>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleCopy}>
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setFullscreen(false)}>
                <Minimize2 className="h-3.5 w-3.5" /> Exit Full Screen
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-4xl">
              {renderMarkdownContent(form.content_markdown)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
