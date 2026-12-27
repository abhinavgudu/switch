import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Lightbulb } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { Badge, difficultyBadgeVariant } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DsaAttemptClient } from "@/components/dsa/dsa-attempt-client";
import { DsaPracticeTools } from "@/components/dsa/dsa-practice-tools";
import type { CodingAttempt, CodingProblem } from "@/types/database";

async function DsaDetailLoader({ id }: { id: string }) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: problem }, { data: attempts }] = await Promise.all([
    supabase.from("coding_problems").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("coding_attempts")
      .select("*")
      .eq("user_id", user.id)
      .eq("problem_id", id)
      .order("attempted_at", { ascending: false }),
  ]);

  if (!problem) notFound();
  const p = problem as CodingProblem;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dsa"
          className="mb-3 inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-indigo-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to DSA Tracker
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="sky">{p.topic_category}</Badge>
          <Badge variant="violet">{p.pattern}</Badge>
          <Badge variant={difficultyBadgeVariant(p.difficulty)}>{p.difficulty}</Badge>
          {p.target_time_complexity && (
            <Badge variant="secondary">Target: {p.target_time_complexity} / {p.target_space_complexity}</Badge>
          )}
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--fg)]">{p.title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">{p.summary}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {p.example_io && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xs uppercase text-[var(--fg-subtle)]">Example I/O</CardTitle>
            </CardHeader>
            <CardContent className="font-mono text-xs text-[var(--fg)]">{p.example_io}</CardContent>
          </Card>
        )}
        {p.constraints_text && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xs uppercase text-[var(--fg-subtle)]">Constraints</CardTitle>
            </CardHeader>
            <CardContent className="font-mono text-xs text-[var(--fg-muted)]">
              {p.constraints_text}
            </CardContent>
          </Card>
        )}
        {p.hint && (
          <Card className="border-amber-500/20 bg-amber-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5 text-xs uppercase text-amber-400">
                <Lightbulb className="h-3.5 w-3.5" /> Pattern Hint
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-amber-200/90">{p.hint}</CardContent>
          </Card>
        )}
      </div>

      <DsaPracticeTools
        problemId={p.id}
        problemTitle={p.title}
        targetTime={p.target_time_complexity}
        targetSpace={p.target_space_complexity}
      />

      <DsaAttemptClient
        problemId={p.id}
        problemTitle={p.title}
        attempts={(attempts ?? []) as CodingAttempt[]}
      />
    </div>
  );
}

export default async function DsaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading problem...</div>}>
      <DsaDetailLoader id={id} />
    </Suspense>
  );
}
