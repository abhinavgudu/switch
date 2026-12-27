import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Bookmark, CheckCircle2, HelpCircle, Search } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, difficultyBadgeVariant } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/shared/select-field";
import { EmptyState } from "@/components/shared/empty-state";
import { QuestionBankActions } from "@/components/questions/question-bank-actions";
import type { Question, Technology, Topic } from "@/types/database";

const PAGE_SIZE = 15;

async function QuestionsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { q, tech, diff, type, filter, page } = await searchParams;
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const currentPage = Math.max(1, Number(page) || 1);
  const offset = (currentPage - 1) * PAGE_SIZE;

  const [{ data: technologies }, { data: topics }, { data: answers }, { data: bookmarks }, { data: techCountRows }] =
    await Promise.all([
      supabase.from("technologies").select("*").order("sort_order"),
      supabase.from("topics").select("id, title").order("sort_order"),
      supabase.from("user_answers").select("question_id, needs_revision, last_result").eq("user_id", user.id),
      supabase.from("bookmarks").select("entity_id").eq("user_id", user.id).eq("entity_type", "question"),
      supabase.from("questions").select("technology_id").eq("is_published", true),
    ]);

  const techList = (technologies ?? []) as Technology[];
  const topicList = (topics ?? []) as Pick<Topic, "id" | "title">[];
  const techMap = new Map(techList.map((t) => [t.id, t.name]));
  const techCounts = new Map<string, number>();
  for (const row of techCountRows ?? []) {
    techCounts.set(row.technology_id, (techCounts.get(row.technology_id) ?? 0) + 1);
  }
  const activeTechs = techList.filter((t) => (techCounts.get(t.id) ?? 0) > 0);
  const answerMap = new Map((answers ?? []).map((a) => [a.question_id, a]));
  const bookmarkSet = new Set((bookmarks ?? []).map((b) => b.entity_id));

  let query = supabase
    .from("questions")
    .select("*", { count: "exact" })
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (q && q.trim()) {
    const safeQ = q.trim().replace(/[%,]/g, "");
    query = query.or(`title.ilike.%${safeQ}%,description.ilike.%${safeQ}%`);
  }
  if (tech) query = query.eq("technology_id", tech);
  if (diff) query = query.eq("difficulty", diff);
  if (type) query = query.eq("question_type", type);

  if (filter === "bookmarked") {
    const ids = Array.from(bookmarkSet);
    query = ids.length > 0 ? query.in("id", ids) : query.eq("id", "00000000-0000-0000-0000-000000000000");
  } else if (filter === "revision") {
    const ids = (answers ?? []).filter((a) => a.needs_revision).map((a) => a.question_id);
    query = ids.length > 0 ? query.in("id", ids) : query.eq("id", "00000000-0000-0000-0000-000000000000");
  }

  const { data: questions, count } = await query.range(offset, offset + PAGE_SIZE - 1);
  const qList = (questions ?? []) as Question[];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Question Bank"
        description="Searchable interview questions with private saved answers, manual entry, and Gemini AI PDF/Image import."
        badge={<Badge variant="violet">{count ?? 0} questions</Badge>}
        actions={<QuestionBankActions technologies={techList} topics={topicList} />}
      />

      {activeTechs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/questions"
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              !tech
                ? "border-indigo-400 bg-indigo-600/25 text-indigo-200"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            All ({(techCountRows ?? []).length})
          </Link>
          {activeTechs.map((t) => {
            const isSelected = tech === t.id;
            return (
              <Link
                key={t.id}
                href={`/questions?tech=${t.id}`}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  isSelected
                    ? "border-sky-400 bg-sky-500/20 text-sky-200"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-indigo-500/40 hover:text-[var(--fg)]"
                }`}
              >
                {t.name} ({techCounts.get(t.id) ?? 0})
              </Link>
            );
          })}
        </div>
      )}

      <Card>
        <CardContent className="p-4">
          <form method="GET" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--fg-subtle)]" />
              <Input name="q" defaultValue={q ?? ""} placeholder="Search keyword..." className="pl-9" />
            </div>
            <SelectField name="tech" defaultValue={tech ?? ""}>
              <option value="">All Technologies</option>
              {techList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </SelectField>
            <SelectField name="diff" defaultValue={diff ?? ""}>
              <option value="">All Difficulty</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </SelectField>
            <SelectField name="type" defaultValue={type ?? ""}>
              <option value="">All Types</option>
              <option value="mcq">MCQ</option>
              <option value="conceptual">Conceptual</option>
              <option value="scenario">Scenario</option>
              <option value="debugging">Debugging</option>
              <option value="system_design">System Design</option>
              <option value="behavioural">Behavioural</option>
            </SelectField>
            <div className="flex gap-2">
              <SelectField name="filter" defaultValue={filter ?? ""}>
                <option value="">All Status</option>
                <option value="bookmarked">Bookmarked</option>
                <option value="revision">Needs Revision</option>
              </SelectField>
              <Button type="submit">Go</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {qList.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="h-5 w-5" />}
          title="No matching questions found"
          description="Try clearing filters, or seed curated questions using supabase/seed/0002_questions_dsa_tests_seed.sql."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/questions">Clear Filters</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {qList.map((item) => {
            const ans = answerMap.get(item.id);
            const isBm = bookmarkSet.has(item.id);
            return (
              <Link
                key={item.id}
                href={`/questions/${item.id}`}
                className="group block rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 transition-colors hover:border-indigo-500/40 hover:bg-[var(--card-hover)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="sky">{techMap.get(item.technology_id) || "General"}</Badge>
                      <Badge variant={difficultyBadgeVariant(item.difficulty)}>{item.difficulty}</Badge>
                      <Badge variant="secondary">{item.question_type.replace("_", " ")}</Badge>
                      {ans && (
                        <Badge variant={ans.needs_revision ? "warning" : "success"}>
                          <CheckCircle2 className="h-3 w-3" />
                          {ans.needs_revision ? "Revision" : "Answered"}
                        </Badge>
                      )}
                      {isBm && (
                        <Badge variant="violet">
                          <Bookmark className="h-3 w-3 fill-current" /> Saved
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--fg)] group-hover:text-indigo-300">
                      {item.title}
                    </h3>
                    <p className="line-clamp-2 text-xs text-[var(--fg-muted)]">{item.description}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--fg-subtle)] group-hover:text-indigo-400" />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex gap-2">
            {currentPage > 1 && (
              <Button variant="outline" size="sm" asChild>
                <Link
                  href={`/questions?${new URLSearchParams({
                    ...(q ? { q } : {}),
                    ...(tech ? { tech } : {}),
                    ...(diff ? { diff } : {}),
                    ...(type ? { type } : {}),
                    ...(filter ? { filter } : {}),
                    page: String(currentPage - 1),
                  }).toString()}`}
                >
                  Previous
                </Link>
              </Button>
            )}
            {currentPage < totalPages && (
              <Button variant="outline" size="sm" asChild>
                <Link
                  href={`/questions?${new URLSearchParams({
                    ...(q ? { q } : {}),
                    ...(tech ? { tech } : {}),
                    ...(diff ? { diff } : {}),
                    ...(type ? { type } : {}),
                    ...(filter ? { filter } : {}),
                    page: String(currentPage + 1),
                  }).toString()}`}
                >
                  Next
                </Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading questions...</div>}>
      <QuestionsContent searchParams={searchParams} />
    </Suspense>
  );
}
