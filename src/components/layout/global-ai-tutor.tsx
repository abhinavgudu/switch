"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import {
  BookmarkPlus,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  Maximize2,
  Minimize2,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CodeBlock } from "@/components/shared/code-block";
import { saveNoteAction } from "@/features/notes/actions";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  promptTitle?: string;
}

function getContextSuggestions(pathname: string): string[] {
  if (pathname.startsWith("/dsa")) {
    return [
      "Sliding Window vs Two Pointers?",
      "When to use Monotonic Stack?",
      "How to recognize DP patterns?",
    ];
  }
  if (pathname.startsWith("/roadmap")) {
    return [
      "How to study HashMap internals fast?",
      "Explain Spring @Transactional pitfalls",
      "Give me a 1-hour revision checklist",
    ];
  }
  if (pathname.startsWith("/questions")) {
    return [
      "JS Event Loop microtask vs macrotask",
      "Explain Java 21 virtual threads",
      "Composite index column ordering",
    ];
  }
  if (pathname.startsWith("/companies")) {
    return [
      "How to answer 'Why are you switching?'",
      "Structure a STAR production issue story",
      "Best questions to ask the interviewer",
    ];
  }
  return [
    "Give me a 90-minute study plan today",
    "Explain Saga vs 2PC with example",
    "Quiz me on Java or JavaScript",
  ];
}

function getScreenLabel(pathname: string): string {
  const seg = pathname.split("/").filter(Boolean)[0] || "dashboard";
  return seg.charAt(0).toUpperCase() + seg.slice(1).replaceAll("-", " ");
}

export function GlobalAiTutor({ targetRole }: { targetRole: string }) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(() => new Set());
  const endRef = React.useRef<HTMLDivElement>(null);
  const idCounterRef = React.useRef(0);

  const nextId = (prefix: string) => {
    idCounterRef.current += 1;
    return `${prefix}-${idCounterRef.current}`;
  };

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: nextId("u"),
      role: "user",
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          currentPath: pathname,
          targetRole,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error || !data.reply) {
        toast.error(data.error || "AI Tutor failed to reply");
        return;
      }

      const replyId = nextId("a");
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: "assistant",
          content: data.reply,
          promptTitle: text.slice(0, 120),
        },
      ]);
      // Collapse older replies, keep latest expanded so chat stays super clean
      setExpandedIds(new Set([replyId]));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reach AI Tutor");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      toast.success("Copied AI response!");
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const handleSave = async (m: ChatMessage) => {
    if (savingId) return;
    setSavingId(m.id);
    const res = await saveNoteAction({
      title: `AI Tutor: ${m.promptTitle || getScreenLabel(pathname)}`,
      content_markdown: m.content,
      tags: ["ai-tutor", getScreenLabel(pathname).toLowerCase()],
      is_pinned: false,
      is_bookmarked: true,
    });
    setSavingId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Saved to My Notes!");
  };

  const suggestions = getContextSuggestions(pathname);
  const screenLabel = getScreenLabel(pathname);

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Tutor"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border border-violet-400/40 bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xl shadow-indigo-950/60 transition-all hover:scale-105 hover:from-violet-500 hover:to-indigo-500 cursor-pointer"
        >
          <Sparkles className="h-4 w-4" />
          <span className="hidden sm:inline">AI Tutor</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <aside
            className={`relative flex h-full flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl transition-all duration-200 ${
              isFullscreen ? "w-full max-w-full border-l-0" : "w-full max-w-lg"
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-gradient-to-r from-violet-950/60 to-[var(--card)] px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[var(--fg)]">AI Tutor</span>
                    <Badge variant="violet" className="text-[9px] px-1.5">
                      {screenLabel}
                    </Badge>
                  </div>
                  <div className="truncate text-[10px] text-[var(--fg-muted)]">
                    Copy, Save to Notes &amp; Full-Screen Reading
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMessages([])}
                    title="Clear conversation"
                    aria-label="Clear conversation"
                    className="rounded-lg p-1.5 text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsFullscreen((f) => !f)}
                  title={isFullscreen ? "Exit full screen" : "Zoom to full screen"}
                  aria-label={isFullscreen ? "Exit full screen" : "Zoom to full screen"}
                  className="rounded-lg p-1.5 text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)] cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Tutor"
                  className="rounded-lg p-1.5 text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4">
              <div
                className={`space-y-4 ${isFullscreen ? "mx-auto max-w-4xl" : ""}`}
              >
                {messages.length === 0 ? (
                  <div className="space-y-4 pt-6 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[var(--fg)]">
                        Ask me anything about your prep!
                      </p>
                      <p className="mt-1 text-xs text-[var(--fg-muted)]">
                        Get structured deep explanations, colorful code blocks, dry-runs &amp; interview framing.
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 pt-2">
                      {suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => void sendMessage(s)}
                          className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5 text-left text-xs font-medium text-[var(--fg)] transition-colors hover:border-violet-500/50 hover:bg-[var(--card-hover)] cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isExpanded = m.role === "assistant" && expandedIds.has(m.id);
                    const previewLine =
                      m.content
                        .replace(/[#*`>_-]+/g, " ")
                        .replace(/\s+/g, " ")
                        .trim()
                        .slice(0, 110) || "AI Tutor response";

                    return (
                    <div
                      key={m.id}
                      className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                          m.role === "user"
                            ? "max-w-[85%] bg-indigo-600 text-white"
                            : `border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] ${
                                isFullscreen ? "w-full text-sm" : "w-full max-w-[96%]"
                              }`
                        }`}
                      >
                        {m.role === "user" ? (
                          <p className="whitespace-pre-wrap">{m.content}</p>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleExpanded(m.id)}
                              className="flex w-full items-start justify-between gap-2 text-left cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-300">
                                  <Bot className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">
                                    {m.promptTitle || "AI Tutor Response"}
                                  </span>
                                </div>
                                {!isExpanded && (
                                  <p className="mt-1 line-clamp-1 text-[11px] text-[var(--fg-muted)]">
                                    {previewLine}...
                                  </p>
                                )}
                              </div>
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]">
                                {isExpanded ? (
                                  <>
                                    Collapse <ChevronUp className="h-3 w-3" />
                                  </>
                                ) : (
                                  <>
                                    Expand <ChevronDown className="h-3 w-3" />
                                  </>
                                )}
                              </span>
                            </button>

                            {isExpanded && (
                              <div className="sr-prose mt-3 border-t border-[var(--border-subtle)] pt-3">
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
                                            title="Snippet"
                                          />
                                        );
                                      }
                                      return (
                                        <code
                                          className="rounded bg-indigo-500/15 px-1 py-0.5 font-mono text-[11px] text-indigo-200"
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
                                  {m.content}
                                </ReactMarkdown>
                              </div>
                            )}

                            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2">
                              <button
                                type="button"
                                onClick={() => handleCopy(m.id, m.content)}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[10px] font-medium text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-[var(--fg)] cursor-pointer"
                              >
                                {copiedId === m.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-400" /> Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" /> Copy
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSave(m)}
                                disabled={savingId === m.id}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[10px] font-medium text-[var(--fg-muted)] hover:bg-[var(--card-hover)] hover:text-emerald-300 cursor-pointer disabled:opacity-50"
                              >
                                {savingId === m.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <BookmarkPlus className="h-3 w-3 text-emerald-400" />
                                )}
                                Save to Notes
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                  })
                )}

                {loading && (
                  <div className="flex items-center gap-2 text-xs text-violet-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Thinking...
                  </div>
                )}
                <div ref={endRef} />
              </div>
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="border-t border-[var(--border)] bg-[var(--card)] p-3"
            >
              <div
                className={`flex items-center gap-2 ${isFullscreen ? "mx-auto max-w-4xl" : ""}`}
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a doubt or request a structured code example..."
                  disabled={loading}
                />
                <Button type="submit" size="icon" disabled={loading || !input.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
