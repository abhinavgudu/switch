import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Code2, Search } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, difficultyBadgeVariant, statusBadgeVariant } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SelectField } from "@/components/shared/select-field";
import { EmptyState } from "@/components/shared/empty-state";
import type { CodingAttempt, CodingProblem } from "@/types/database";

async function DsaContent({
  q,
  topic,
  diff,
  status,
}: {
  q?: string;
  topic?: string;
  diff?: string;
  status?: string;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: problems }, { data: attempts }] = await Promise.all([
    supabase.from("coding_problems").select("*").order("sort_order"),
    supabase
      .from("coding_attempts")
      .select("problem_id, status, confidence_rating, next_revision_date, attempted_at")
      .eq("user_id", user.id)
      .order("attempted_at", { ascending: false }),
  ]);

  const allProblems = (problems ?? []) as CodingProblem[];
  const latestMap = new Map<string, Partial<CodingAttempt>>();
  for (const a of attempts ?? []) {
    if (!latestMap.has(a.problem_id)) {
      latestMap.set(a.problem_id, a as Partial<CodingAttempt>);
    }
  }

  const solvedCount = allProblems.filter((p) => latestMap.get(p.id)?.status === "solved").length;
  const attemptedCount = allProblems.filter((p) => latestMap.get(p.id)?.status === "attempted").length;
  const revisionCount = allProblems.filter(
    (p) => latestMap.get(p.id)?.status === "needs_revision"
  ).length;
  const categories = Array.from(new Set(allProblems.map((p) => p.topic_category))).sort();

  const filtered = allProblems.filter((p) => {
    const st = latestMap.get(p.id)?.status ?? "unsolved";
    if (q && !`${p.title} ${p.pattern} ${p.topic_category}`.toLowerCase().includes(q.toLowerCase())) {
      return false;
    }
    if (topic && p.topic_category !== topic) return false;
    if (diff && p.difficulty !== diff) return false;
    if (status && st !== status) return false;
    return true;
  });

  const pct = allProblems.length > 0 ? Math.round((solvedCount / allProblems.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="DSA Practice Tracker"
        description="Original summaries across core patterns. Track multiple attempts, complexities, mistakes, and revision dates."
        badge={<Badge variant="violet">{allProblems.length} problems</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[var(--fg-subtle)]">Solved</div>
            <div className="mt-1 text-2xl font-bold text-emerald-400">
              {solvedCount} / {allProblems.length}
            </div>
            <Progress value={pct} className="mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[var(--fg-subtle)]">Attempted</div>
            <div className="mt-1 text-2xl font-bold text-indigo-400">{attemptedCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[var(--fg-subtle)]">Needs Revision</div>
            <div className="mt-1 text-2xl font-bold text-amber-400">{revisionCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[var(--fg-subtle)]">Remaining</div>
            <div className="mt-1 text-2xl font-bold text-[var(--fg)]">
              {Math.max(0, allProblems.length - solvedCount)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-4">
          <form method="GET" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--fg-subtle)]" />
              <Input name="q" defaultValue={q ?? ""} placeholder="Search problem or pattern..." className="pl-9" />
            </div>
            <SelectField name="topic" defaultValue={topic ?? ""}>
              <option value="">All Topics</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </SelectField>
            <SelectField name="diff" defaultValue={diff ?? ""}>
              <option value="">All Difficulty</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </SelectField>
            <div className="flex gap-2">
              <SelectField name="status" defaultValue={status ?? ""}>
                <option value="">All Status</option>
                <option value="unsolved">Unsolved</option>
                <option value="attempted">Attempted</option>
                <option value="solved">Solved</option>
                <option value="needs_revision">Needs Revision</option>
              </SelectField>
              <Button type="submit">Go</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Code2 className="h-5 w-5" />}
          title="No problems match your filter"
          description="Try clearing filters, or run supabase/seed/0002_questions_dsa_tests_seed.sql to load 82 curated DSA problems."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] bg-[var(--surface)] text-[var(--fg-subtle)]">
              <tr>
                <th className="px-4 py-3 font-medium">Problem</th>
                <th className="px-4 py-3 font-medium">Topic / Pattern</th>
                <th className="px-4 py-3 font-medium">Difficulty</th>
                <th className="px-4 py-3 font-medium">Target</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((p) => {
                const st = latestMap.get(p.id)?.status ?? "unsolved";
                return (
                  <tr key={p.id} className="hover:bg-[var(--card-hover)] transition-colors">
                    <td className="px-4 py-3 font-medium text-[var(--fg)]">{p.title}</td>
                    <td className="px-4 py-3 text-[var(--fg-muted)]">
                      {p.topic_category} · <span className="text-[var(--fg-subtle)]">{p.pattern}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={difficultyBadgeVariant(p.difficulty)}>{p.difficulty}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[var(--fg-subtle)]">
                      {p.target_time_complexity || "—"} / {p.target_space_complexity || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusBadgeVariant(st)}>
                        {st === "solved" && <CheckCircle2 className="h-3 w-3" />}
                        {st.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/dsa/${p.id}`}>
                          Solve <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default async function DsaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading DSA tracker...</div>}>
      <DsaContent q={sp.q} topic={sp.topic} diff={sp.diff} status={sp.status} />
    </Suspense>
  );
}
