import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, ClipboardCheck, Clock } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { CustomTestBuilder, StartTestButton } from "@/components/assessments/tests-list-actions";
import type { Technology, TestAttempt, TestRecord } from "@/types/database";

async function TestsContent() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: tests }, { data: attempts }, { data: techs }, { data: tCounts }] =
    await Promise.all([
      supabase.from("tests").select("*").eq("is_published", true).order("created_at", { ascending: false }),
      supabase
        .from("test_attempts")
        .select("*")
        .eq("user_id", user.id)
        .order("started_at", { ascending: false })
        .limit(20),
      supabase.from("technologies").select("*").order("sort_order"),
      supabase.from("test_questions").select("test_id"),
    ]);

  const countMap = new Map<string, number>();
  for (const row of tCounts ?? []) {
    countMap.set(row.test_id, (countMap.get(row.test_id) ?? 0) + 1);
  }
  const testMap = new Map(((tests ?? []) as TestRecord[]).map((t) => [t.id, t]));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Knowledge Tests"
        description="Server-authoritative assessments. Answer keys stay protected in PostgreSQL until submission."
        actions={<CustomTestBuilder technologies={(techs ?? []) as Technology[]} />}
      />

      {(!tests || tests.length === 0) ? (
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" />}
          title="No tests available yet"
          description="Run supabase/seed/0002_questions_dsa_tests_seed.sql to load curated assessments, or build a custom test."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {((tests ?? []) as TestRecord[]).map((test) => (
            <Card key={test.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="violet">{test.category}</Badge>
                  <Badge variant="secondary">{test.difficulty}</Badge>
                  {test.negative_marking > 0 && (
                    <Badge variant="warning">-{test.negative_marking} neg.</Badge>
                  )}
                </div>
                <CardTitle className="mt-2">{test.title}</CardTitle>
                <CardDescription>{test.description}</CardDescription>
              </CardHeader>
              <CardFooter>
                <span className="flex items-center gap-1.5 text-xs text-[var(--fg-subtle)]">
                  <Clock className="h-3.5 w-3.5" /> {test.duration_minutes}m · {countMap.get(test.id) ?? 0} Qs
                </span>
                <StartTestButton testId={test.id} />
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Attempt History */}
      <Card>
        <CardHeader>
          <CardTitle>Attempt History</CardTitle>
          <CardDescription>Resume in-progress tests or review scored breakdowns.</CardDescription>
        </CardHeader>
        <CardContent>
          {(!attempts || attempts.length === 0) ? (
            <p className="text-xs text-[var(--fg-subtle)]">No attempts yet — start a test above!</p>
          ) : (
            <div className="space-y-2">
              {((attempts ?? []) as TestAttempt[]).map((att) => (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[var(--fg)]">
                      {testMap.get(att.test_id)?.title ?? "Assessment"}
                    </div>
                    <div className="mt-0.5 text-[var(--fg-subtle)]">
                      {new Date(att.started_at).toLocaleString()} · {att.total_questions} questions
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={statusBadgeVariant(att.status)}>
                      {att.status === "submitted" && <CheckCircle2 className="h-3 w-3" />}
                      {att.status.replace("_", " ")}
                    </Badge>
                    {att.status === "submitted" ? (
                      <>
                        <span className="font-semibold text-[var(--fg)]">
                          {att.score}/{att.max_score} ({att.accuracy_percent}%)
                        </span>
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/tests/${att.id}/results`}>Results</Link>
                        </Button>
                      </>
                    ) : (
                      <Button size="sm" asChild>
                        <Link href={`/tests/${att.id}`}>Resume</Link>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function TestsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading tests...</div>}>
      <TestsContent />
    </Suspense>
  );
}
