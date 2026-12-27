"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, difficultyBadgeVariant } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/shared/select-field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  bulkCreateUserQuestionsAction,
  createUserQuestionAction,
} from "@/features/questions/actions";
import type { Difficulty, QuestionType, Technology, Topic } from "@/types/database";

type InterviewCategory =
  | "core"
  | "technical"
  | "architecture"
  | "problem_solving"
  | "production"
  | "behavioural"
  | "hr";

interface DraftOption {
  label: string;
  text: string;
  is_correct: boolean;
}

interface ExtractedDraft {
  id: string;
  selected: boolean;
  technology_id: string;
  topic_id: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  question_type: QuestionType;
  interview_category: InterviewCategory;
  code_example: string;
  code_language: string;
  expected_answer: string;
  detailed_explanation: string;
  common_mistakes: string[];
  follow_up_questions: string[];
  options: DraftOption[];
}

const DEFAULT_OPTIONS = (): DraftOption[] => [
  { label: "A", text: "", is_correct: true },
  { label: "B", text: "", is_correct: false },
  { label: "C", text: "", is_correct: false },
  { label: "D", text: "", is_correct: false },
];

export function QuestionBankActions({
  technologies,
  topics,
}: {
  technologies: Technology[];
  topics: Pick<Topic, "id" | "title">[];
}) {
  const router = useRouter();
  const [manualOpen, setManualOpen] = React.useState(false);
  const [aiOpen, setAiOpen] = React.useState(false);

  // Manual Add state
  const [savingManual, setSavingManual] = React.useState(false);
  const [manual, setManual] = React.useState({
    technology_id: "",
    topic_id: "",
    title: "",
    description: "",
    difficulty: "medium" as Difficulty,
    question_type: "conceptual" as QuestionType,
    interview_category: "technical" as InterviewCategory,
    code_example: "",
    code_language: "",
    expected_answer: "",
    detailed_explanation: "",
    common_mistakes: "",
    follow_up_questions: "",
  });
  const [manualOptions, setManualOptions] = React.useState<DraftOption[]>(DEFAULT_OPTIONS);

  // AI Import state
  const [aiDefaultTechId, setAiDefaultTechId] = React.useState("");
  const [aiDefaultTopicId, setAiDefaultTopicId] = React.useState("");
  const [lockTechToSelected, setLockTechToSelected] = React.useState(true);
  const [aiFiles, setAiFiles] = React.useState<File[]>([]);
  const [aiUrls, setAiUrls] = React.useState("");
  const [aiText, setAiText] = React.useState("");
  const [aiInstructions, setAiInstructions] = React.useState("");
  const [extracting, setExtracting] = React.useState(false);
  const [extracted, setExtracted] = React.useState<ExtractedDraft[]>([]);
  const [savingBulk, setSavingBulk] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const matchTechId = (hint: string | undefined, fallbackId: string): string => {
    if (!hint) return fallbackId;
    const lower = hint.trim().toLowerCase();

    // 1. Exact match on name or slug (prevents "java" matching "javascript")
    const exact = technologies.find(
      (t) => t.name.toLowerCase() === lower || t.slug.toLowerCase() === lower
    );
    if (exact) return exact.id;

    // 2. Sort longest-name-first so "JavaScript" always beats "Java"
    const sorted = [...technologies].sort((a, b) => b.name.length - a.name.length);
    const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // 3. Word-boundary match inside hint (e.g., "JavaScript ES6" -> JavaScript, never Java)
    const boundaryHit = sorted.find((t) => {
      const nameRe = new RegExp(`\\b${escaped(t.name.toLowerCase())}\\b`, "i");
      const slugRe = new RegExp(`\\b${escaped(t.slug.toLowerCase())}\\b`, "i");
      return nameRe.test(lower) || slugRe.test(lower);
    });
    if (boundaryHit) return boundaryHit.id;

    // 4. Fallback to the user's selected default technology
    return fallbackId;
  };

  const splitLines = (value: string) =>
    value
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manual.technology_id) {
      toast.error("Please select a technology.");
      return;
    }

    const cleanedOptions =
      manual.question_type === "mcq"
        ? manualOptions.filter((o) => o.text.trim().length > 0)
        : [];

    if (manual.question_type === "mcq" && cleanedOptions.length < 2) {
      toast.error("Add at least 2 MCQ options.");
      return;
    }

    setSavingManual(true);
    const res = await createUserQuestionAction({
      technology_id: manual.technology_id,
      topic_id: manual.topic_id || null,
      title: manual.title,
      description: manual.description,
      difficulty: manual.difficulty,
      question_type: manual.question_type,
      interview_category: manual.interview_category,
      code_example: manual.code_example || null,
      code_language: manual.code_language || null,
      expected_answer: manual.expected_answer,
      detailed_explanation: manual.detailed_explanation,
      common_mistakes: splitLines(manual.common_mistakes),
      follow_up_questions: splitLines(manual.follow_up_questions),
      options: cleanedOptions,
    });
    setSavingManual(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Question added to your Question Bank!");
    setManualOpen(false);
    setManual({
      ...manual,
      title: "",
      description: "",
      code_example: "",
      expected_answer: "",
      detailed_explanation: "",
      common_mistakes: "",
      follow_up_questions: "",
    });
    setManualOptions(DEFAULT_OPTIONS());
    router.refresh();
  };

  const handleFilesSelected = (list: FileList | null) => {
    if (!list) return;
    const incoming = Array.from(list);
    setAiFiles((prev) => [...prev, ...incoming]);
  };

  const handleExtract = async () => {
    if (!aiDefaultTechId) {
      toast.error("Please select the exact Tech Stack first so questions get the right label.");
      return;
    }
    if (aiFiles.length === 0 && !aiText.trim() && !aiUrls.trim()) {
      toast.error("Upload a PDF/image, paste a web link, or paste text first.");
      return;
    }

    setExtracting(true);
    try {
      const fd = new FormData();
      for (const f of aiFiles) {
        fd.append("files", f);
      }
      fd.append("urls", aiUrls);
      fd.append("text", aiText);
      fd.append("extraInstructions", aiInstructions);
      const defaultTech = technologies.find((t) => t.id === aiDefaultTechId);
      const defaultTopic = topics.find((t) => t.id === aiDefaultTopicId);
      fd.append("defaultTechnologyName", defaultTech?.name ?? "");
      fd.append("defaultTopicTitle", defaultTopic?.title ?? "");
      fd.append("availableTechnologies", technologies.map((t) => t.name).join(", "));

      const response = await fetch("/api/questions/ai-extract", {
        method: "POST",
        body: fd,
      });
      const data = await response.json();

      if (!response.ok || data.error) {
        toast.error(data.error || "AI extraction failed");
        return;
      }

      const drafts: ExtractedDraft[] = (data.questions ?? []).map(
        (
          q: {
            title: string;
            description: string;
            technology_hint?: string;
            difficulty: Difficulty;
            question_type: QuestionType;
            interview_category: InterviewCategory;
            code_example?: string | null;
            code_language?: string | null;
            expected_answer?: string;
            detailed_explanation?: string;
            common_mistakes?: string[];
            follow_up_questions?: string[];
            options?: DraftOption[];
          },
          idx: number
        ) => {
          const resolvedTechId = lockTechToSelected
            ? aiDefaultTechId
            : matchTechId(q.technology_hint, aiDefaultTechId);
          const resolvedTech = technologies.find((t) => t.id === resolvedTechId);
          return {
            id: `${Date.now()}-${idx}`,
            selected: true,
            technology_id: resolvedTechId,
            topic_id: aiDefaultTopicId,
            title: q.title,
            description: q.description,
            difficulty: q.difficulty,
            question_type: q.question_type,
            interview_category: q.interview_category,
            code_example: q.code_example ?? "",
            code_language:
              q.code_language ??
              (resolvedTech?.slug === "java" ? "java" : resolvedTech?.slug ?? "text"),
            expected_answer: q.expected_answer ?? "",
            detailed_explanation: q.detailed_explanation ?? "",
            common_mistakes: q.common_mistakes ?? [],
            follow_up_questions: q.follow_up_questions ?? [],
            options: q.options ?? [],
          };
        }
      );

      setExtracted(drafts);
      toast.success(`Extracted ${drafts.length} questions using Gemini AI! Review before saving.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reach AI extractor");
    } finally {
      setExtracting(false);
    }
  };

  const handleBulkSave = async () => {
    const selected = extracted.filter((q) => q.selected);
    if (selected.length === 0) {
      toast.error("Select at least one question to save.");
      return;
    }

    setSavingBulk(true);
    const res = await bulkCreateUserQuestionsAction(
      selected.map((q) => ({
        technology_id: q.technology_id,
        topic_id: q.topic_id || null,
        title: q.title,
        description: q.description,
        difficulty: q.difficulty,
        question_type: q.question_type,
        interview_category: q.interview_category,
        code_example: q.code_example || null,
        code_language: q.code_language || null,
        expected_answer: q.expected_answer,
        detailed_explanation: q.detailed_explanation,
        common_mistakes: q.common_mistakes,
        follow_up_questions: q.follow_up_questions,
        options: q.question_type === "mcq" ? q.options : [],
      }))
    );
    setSavingBulk(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    const skippedMsg =
      res.duplicateCount && res.duplicateCount > 0
        ? ` (${res.duplicateCount} duplicate${res.duplicateCount === 1 ? "" : "s"} skipped)`
        : "";
    toast.success(
      `Saved ${res.savedCount} question${res.savedCount === 1 ? "" : "s"} to your Question Bank!${skippedMsg}`
    );
    setExtracted([]);
    setAiFiles([]);
    setAiUrls("");
    setAiText("");
    setAiInstructions("");
    setAiOpen(false);
    router.refresh();
  };

  const selectedCount = extracted.filter((q) => q.selected).length;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          onClick={() => setAiOpen(true)}
          className="border-violet-500/40 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20"
        >
          <Sparkles className="h-4 w-4 text-violet-400" />
          AI Import (PDF / Image)
        </Button>
        <Button onClick={() => setManualOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Question
        </Button>
      </div>

      {/* MANUAL ADD QUESTION MODAL */}
      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Add Interview Question Manually</DialogTitle>
            <DialogDescription>
              Create your own MCQ, conceptual, coding, scenario, system design, or behavioural question with expected answer &amp; explanation.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Tech Stack * (required)</Label>
                <SelectField
                  value={manual.technology_id}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const chosen = technologies.find((t) => t.id === nextId);
                    setManual((prev) => ({
                      ...prev,
                      technology_id: nextId,
                      code_language: prev.code_language || chosen?.slug || "",
                    }));
                  }}
                  required
                >
                  <option value="">-- Select Tech Stack * --</option>
                  {technologies.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label>Roadmap Topic (optional)</Label>
                <SelectField
                  value={manual.topic_id}
                  onChange={(e) => setManual({ ...manual, topic_id: e.target.value })}
                >
                  <option value="">None</option>
                  {topics.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {tp.title}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Question Type</Label>
                <SelectField
                  value={manual.question_type}
                  onChange={(e) =>
                    setManual({ ...manual, question_type: e.target.value as QuestionType })
                  }
                >
                  <option value="conceptual">Conceptual</option>
                  <option value="mcq">MCQ (Multiple Choice)</option>
                  <option value="coding">Coding</option>
                  <option value="scenario">Scenario</option>
                  <option value="debugging">Debugging</option>
                  <option value="system_design">System Design</option>
                  <option value="behavioural">Behavioural</option>
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <SelectField
                  value={manual.difficulty}
                  onChange={(e) =>
                    setManual({ ...manual, difficulty: e.target.value as Difficulty })
                  }
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <SelectField
                  value={manual.interview_category}
                  onChange={(e) =>
                    setManual({
                      ...manual,
                      interview_category: e.target.value as InterviewCategory,
                    })
                  }
                >
                  <option value="technical">Technical</option>
                  <option value="core">Core</option>
                  <option value="architecture">Architecture</option>
                  <option value="problem_solving">Problem Solving</option>
                  <option value="production">Production</option>
                  <option value="behavioural">Behavioural</option>
                  <option value="hr">HR</option>
                </SelectField>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mq-title">Question Title *</Label>
              <Input
                id="mq-title"
                required
                value={manual.title}
                onChange={(e) => setManual({ ...manual, title: e.target.value })}
                placeholder="e.g., Difference between HashMap and ConcurrentHashMap in Java 8+"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mq-desc">Question Description *</Label>
              <Textarea
                id="mq-desc"
                required
                className="min-h-[84px]"
                value={manual.description}
                onChange={(e) => setManual({ ...manual, description: e.target.value })}
                placeholder="Full interview prompt or scenario..."
              />
            </div>

            {manual.question_type === "mcq" && (
              <div className="space-y-2 rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3.5">
                <div className="text-xs font-semibold text-indigo-300">
                  MCQ Options (select the correct answer)
                </div>
                {manualOptions.map((opt, idx) => (
                  <div key={opt.label} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="manual-correct-option"
                      checked={opt.is_correct}
                      onChange={() =>
                        setManualOptions((prev) =>
                          prev.map((item, i) => ({ ...item, is_correct: i === idx }))
                        )
                      }
                      aria-label={`Mark option ${opt.label} correct`}
                      className="accent-emerald-500 cursor-pointer"
                    />
                    <span className="w-5 font-mono text-xs font-bold text-indigo-300">
                      {opt.label}.
                    </span>
                    <Input
                      value={opt.text}
                      onChange={(e) =>
                        setManualOptions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, text: e.target.value } : item
                          )
                        )
                      }
                      placeholder={`Option ${opt.label}`}
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mq-exp">Expected Answer</Label>
                <Textarea
                  id="mq-exp"
                  value={manual.expected_answer}
                  onChange={(e) => setManual({ ...manual, expected_answer: e.target.value })}
                  placeholder="Concise interview-ready answer..."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mq-det">Detailed Explanation</Label>
                <Textarea
                  id="mq-det"
                  value={manual.detailed_explanation}
                  onChange={(e) =>
                    setManual({ ...manual, detailed_explanation: e.target.value })
                  }
                  placeholder="Why/how it works under the hood..."
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mq-code">Code Example (optional)</Label>
                <Textarea
                  id="mq-code"
                  className="font-mono text-xs min-h-[72px]"
                  value={manual.code_example}
                  onChange={(e) => setManual({ ...manual, code_example: e.target.value })}
                  placeholder="// Snippet if helpful..."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mq-lang">Language</Label>
                <Input
                  id="mq-lang"
                  value={manual.code_language}
                  onChange={(e) => setManual({ ...manual, code_language: e.target.value })}
                  placeholder="java"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Common Mistakes (one per line)</Label>
                <Textarea
                  className="min-h-[68px]"
                  value={manual.common_mistakes}
                  onChange={(e) => setManual({ ...manual, common_mistakes: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Follow-up Questions (one per line)</Label>
                <Textarea
                  className="min-h-[68px]"
                  value={manual.follow_up_questions}
                  onChange={(e) =>
                    setManual({ ...manual, follow_up_questions: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setManualOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingManual}>
                {savingManual && <Loader2 className="h-4 w-4 animate-spin" />}
                {savingManual ? "Saving..." : "Save Question"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* AI IMPORT (PDF / IMAGE / TEXT) MODAL */}
      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-400" />
              AI Question Importer (Gemini)
            </DialogTitle>
            <DialogDescription>
              Upload PDFs, screenshots/images, or paste raw study notes — Gemini extracts structured questions, MCQ options, expected answers &amp; explanations for you to review and save.
            </DialogDescription>
          </DialogHeader>

          {extracted.length === 0 ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-3.5 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Tech Stack * (required for accurate labeling)</Label>
                    <SelectField
                      value={aiDefaultTechId}
                      onChange={(e) => setAiDefaultTechId(e.target.value)}
                      required
                    >
                      <option value="">-- Select Tech Stack * --</option>
                      {technologies.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Roadmap Topic (optional)</Label>
                    <SelectField
                      value={aiDefaultTopicId}
                      onChange={(e) => setAiDefaultTopicId(e.target.value)}
                    >
                      <option value="">-- Select Topic (optional) --</option>
                      {topics.map((tp) => (
                        <option key={tp.id} value={tp.id}>
                          {tp.title}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                </div>

                <label className="flex items-start gap-2 text-xs text-[var(--fg-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lockTechToSelected}
                    onChange={(e) => setLockTechToSelected(e.target.checked)}
                    className="mt-0.5 accent-indigo-500"
                  />
                  <span>
                    <strong className="text-[var(--fg)]">Lock all extracted questions to this Tech Stack</strong>{" "}
                    (recommended — prevents AI from mis-labeling e.g. JavaScript as Java)
                  </span>
                </label>
              </div>

              {/* File Upload Dropzone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFilesSelected(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-violet-500/35 bg-violet-500/5 px-6 py-8 text-center transition-colors hover:border-violet-400/60 hover:bg-violet-500/10"
              >
                <UploadCloud className="mb-2 h-8 w-8 text-violet-400" />
                <div className="text-sm font-semibold text-[var(--fg)]">
                  Drop PDFs, Images, or TXT/MD files here
                </div>
                <div className="mt-1 text-xs text-[var(--fg-muted)]">
                  No 15 MB cap · Multiple PDFs, Images (PNG, JPG, WebP, GIF), TXT &amp; MD (large PDFs auto-upload via Gemini Files API)
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md"
                  className="hidden"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
              </div>

              {aiFiles.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {aiFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs"
                    >
                      {f.type.startsWith("image/") ? (
                        <ImageIcon className="h-3.5 w-3.5 text-sky-400" />
                      ) : (
                        <FileText className="h-3.5 w-3.5 text-amber-400" />
                      )}
                      <span className="max-w-[180px] truncate text-[var(--fg)]">{f.name}</span>
                      <span className="text-[var(--fg-subtle)]">
                        {(f.size / 1024).toFixed(0)} KB
                      </span>
                      <button
                        type="button"
                        onClick={() => setAiFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="ai-urls" className="flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 text-sky-400" />
                  Import from Web Links / PDF URLs (one link per line)
                </Label>
                <Textarea
                  id="ai-urls"
                  className="min-h-[72px] font-mono text-xs"
                  value={aiUrls}
                  onChange={(e) => setAiUrls(e.target.value)}
                  placeholder={"https://github.com/.../interview-questions.md\nhttps://example.com/javascript-interview-questions"}
                />
                <p className="text-[11px] text-[var(--fg-subtle)]">
                  Gemini fetches each public link, <strong className="text-[var(--fg-muted)]">fact-checks &amp; fixes wrong answers</strong>, removes duplicates, and arranges them Easy → Medium → Hard.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ai-text">Or Paste Questions / Notes Text (optional)</Label>
                <Textarea
                  id="ai-text"
                  className="min-h-[110px]"
                  value={aiText}
                  onChange={(e) => setAiText(e.target.value)}
                  placeholder="Paste interview questions, MCQs, or raw notes here..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ai-inst">Extra Instructions for AI (optional)</Label>
                <Input
                  id="ai-inst"
                  value={aiInstructions}
                  onChange={(e) => setAiInstructions(e.target.value)}
                  placeholder="e.g., Extract all MCQs with answers, or generate 5 tricky follow-ups"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setAiOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleExtract}
                  disabled={
                    extracting ||
                    !aiDefaultTechId ||
                    (aiFiles.length === 0 && !aiText.trim() && !aiUrls.trim())
                  }
                  className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500"
                >
                  {extracting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Extracting with Gemini...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Extract Questions with AI
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-3 text-xs text-emerald-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Found <strong>{extracted.length}</strong> questions ·{" "}
                    <strong>{selectedCount}</strong> selected · Label:{" "}
                    <strong>
                      {technologies.find((t) => t.id === aiDefaultTechId)?.name || "Mixed"}
                    </strong>
                    {aiDefaultTopicId
                      ? ` · ${topics.find((tp) => tp.id === aiDefaultTopicId)?.title ?? ""}`
                      : ""}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setExtracted((prev) => prev.map((q) => ({ ...q, selected: true })))
                      }
                    >
                      Select All
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setExtracted([])}
                    >
                      Start Over
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-emerald-500/20 pt-2">
                  <span className="text-[11px] text-emerald-300/90">Bulk override label:</span>
                  <SelectField
                    className="h-7 w-40 text-[11px]"
                    value={aiDefaultTechId}
                    onChange={(e) => {
                      const nextTechId = e.target.value;
                      setAiDefaultTechId(nextTechId);
                      setExtracted((prev) =>
                        prev.map((q) => ({ ...q, technology_id: nextTechId }))
                      );
                    }}
                  >
                    <option value="">Select Tech Stack</option>
                    {technologies.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    className="h-7 w-56 text-[11px]"
                    value={aiDefaultTopicId}
                    onChange={(e) => {
                      const nextTopicId = e.target.value;
                      setAiDefaultTopicId(nextTopicId);
                      setExtracted((prev) =>
                        prev.map((q) => ({ ...q, topic_id: nextTopicId }))
                      );
                    }}
                  >
                    <option value="">All Topics (optional)</option>
                    {topics.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.title}
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>

              <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
                {extracted.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                      item.selected
                        ? "border-indigo-500/40 bg-[var(--surface)]"
                        : "border-[var(--border)] bg-[var(--bg)]/50 opacity-60"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs font-semibold text-[var(--fg)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={(e) =>
                            setExtracted((prev) =>
                              prev.map((q, i) =>
                                i === idx ? { ...q, selected: e.target.checked } : q
                              )
                            )
                          }
                          className="accent-indigo-500"
                        />
                        Question #{idx + 1}
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={difficultyBadgeVariant(item.difficulty)}>
                          {item.difficulty}
                        </Badge>
                        <Badge variant="secondary">{item.question_type.replace("_", " ")}</Badge>
                        <SelectField
                          className="h-7 text-[11px] w-36"
                          value={item.technology_id}
                          onChange={(e) =>
                            setExtracted((prev) =>
                              prev.map((q, i) =>
                                i === idx ? { ...q, technology_id: e.target.value } : q
                              )
                            )
                          }
                        >
                          {technologies.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </SelectField>
                      </div>
                    </div>

                    <Input
                      value={item.title}
                      onChange={(e) =>
                        setExtracted((prev) =>
                          prev.map((q, i) => (i === idx ? { ...q, title: e.target.value } : q))
                        )
                      }
                      className="text-sm font-medium"
                    />
                    <Textarea
                      value={item.description}
                      onChange={(e) =>
                        setExtracted((prev) =>
                          prev.map((q, i) =>
                            i === idx ? { ...q, description: e.target.value } : q
                          )
                        )
                      }
                      className="min-h-[60px] text-xs"
                    />

                    {item.options.length > 0 && (
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {item.options.map((o) => (
                          <div
                            key={o.label}
                            className={`rounded-md border px-2.5 py-1.5 text-[11px] ${
                              o.is_correct
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                                : "border-[var(--border-subtle)] bg-[var(--card)] text-[var(--fg-muted)]"
                            }`}
                          >
                            <strong>{o.label}.</strong> {o.text}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="text-[11px] text-[var(--fg-muted)]">
                      <strong className="text-emerald-400">Expected Answer:</strong>{" "}
                      {item.expected_answer || "—"}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setAiOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleBulkSave}
                  disabled={savingBulk || selectedCount === 0}
                  variant="success"
                >
                  {savingBulk ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Save {selectedCount} Question{selectedCount === 1 ? "" : "s"}
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
