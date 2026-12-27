"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import {
  BookmarkPlus,
  Bot,
  Check,
  Copy,
  Loader2,
  Maximize2,
  Minimize2,
  Send,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CodeBlock } from "@/components/shared/code-block";
import { saveNoteAction } from "@/features/notes/actions";

export function AiTutorCard({
  questionTitle,
  questionDescription,
  questionCode,
  codeLanguage,
}: {
  questionTitle: string;
  questionDescription: string;
  questionCode?: string | null;
  codeLanguage?: string | null;
}) {
  const [loading, setLoading] = React.useState(false);
  const [explanation, setExplanation] = React.useState("");
  const [doubt, setDoubt] = React.useState("");
  const [modelName, setModelName] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  const [savingNote, setSavingNote] = React.useState(false);
  const [fullscreen, setFullscreen] = React.useState(false);

  const askTutor = async (followUp?: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/questions/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionTitle,
          questionDescription,
          questionCode,
          codeLanguage,
          followUpDoubt: followUp || "",
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        toast.error(data.error || "AI Tutor failed to respond");
        return;
      }
      setExplanation(data.explanation);
      if (data.model) setModelName(data.model);
      if (followUp) setDoubt("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reach AI Tutor");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!explanation) return;
    try {
      await navigator.clipboard.writeText(explanation);
      setCopied(true);
      toast.success("AI Tutor explanation copied!");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const handleSaveToNotes = async () => {
    if (!explanation || savingNote) return;
    setSavingNote(true);
    const res = await saveNoteAction({
      title: `AI Tutor: ${questionTitle.slice(0, 140)}`,
      content_markdown: explanation,
      tags: ["ai-tutor", ...(codeLanguage ? [codeLanguage.toLowerCase()] : [])],
      is_pinned: false,
      is_bookmarked: true,
    });
    setSavingNote(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Saved to My Notes!");
  };

  const renderMarkdown = () => (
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
                  language={match?.[1] || codeLanguage || "code"}
                  title="AI Tutor Example"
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
        {explanation}
      </ReactMarkdown>
    </div>
  );

  return (
    <>
      <Card className="border-violet-500/30 bg-gradient-to-br from-violet-950/25 via-[var(--card)] to-[var(--card)]">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bot className="h-5 w-5 text-violet-400" />
              AI Tutor (Deep Explanation)
            </CardTitle>
            <CardDescription>
              Well-structured breakdown, intuition, colorful code examples, dry-run, and interview pitch.
              {modelName ? ` · Powered by ${modelName}` : ""}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {explanation && (
              <>
                <Button size="sm" variant="outline" onClick={handleCopy} title="Copy explanation">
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
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSaveToNotes}
                  disabled={savingNote}
                  title="Save to My Notes"
                >
                  {savingNote ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <BookmarkPlus className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setFullscreen(true)}
                  title="Zoom to full screen"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Expand
                </Button>
              </>
            )}
            <Button
              size="sm"
              onClick={() => askTutor()}
              disabled={loading}
              className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Explaining...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {explanation ? "Regenerate" : "Explain with AI Tutor"}
                </>
              )}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {explanation && renderMarkdown()}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!doubt.trim()) return;
              void askTutor(doubt.trim());
            }}
            className="flex gap-2"
          >
            <Input
              value={doubt}
              onChange={(e) => setDoubt(e.target.value)}
              placeholder="Ask a specific doubt about this question (e.g., 'Why does microtask run before setTimeout?')"
            />
            <Button type="submit" variant="secondary" disabled={loading || !doubt.trim()}>
              <Send className="h-4 w-4" />
              Ask
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Full-Screen Reader Overlay */}
      {fullscreen && explanation && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[var(--bg)]/98 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--fg)]">
                <Bot className="h-4 w-4 text-violet-400 shrink-0" />
                <span className="truncate">AI Tutor: {questionTitle}</span>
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
              <Button
                size="sm"
                variant="outline"
                onClick={handleSaveToNotes}
                disabled={savingNote}
              >
                {savingNote ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <BookmarkPlus className="h-3.5 w-3.5 text-emerald-400" />
                )}
                Save to Notes
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setFullscreen(false)}>
                <Minimize2 className="h-3.5 w-3.5" /> Exit Full Screen
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-4xl">{renderMarkdown()}</div>
          </div>
        </div>
      )}
    </>
  );
}
