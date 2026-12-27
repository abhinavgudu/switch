import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { Badge, difficultyBadgeVariant } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeBlock } from "@/components/shared/code-block";
import { QuestionDetailClient } from "@/components/questions/question-detail-client";
import type { Question, QuestionOption, UserAnswer } from "@/types/database";

async function QuestionDetailLoader({ id }: { id: string }) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: question }, { data: options }, { data: answer }, { data: bm }, { data: history }] =
    await Promise.all([
      supabase.from("questions").select("*").eq("id", id).maybeSingle(),
      supabase.from("question_options").select("*").eq("question_id", id).order("sort_order"),
      supabase
        .from("user_answers")
        .select("*")
        .eq("user_id", user.id)
        .eq("question_id", id)
        .maybeSingle(),
      supabase
        .from("bookmarks")
        .select("id")
        .eq("user_id", user.id)
        .eq("entity_type", "question")
        .eq("entity_id", id)
        .maybeSingle(),
      supabase
        .from("answer_history")
        .select("id, answer_text, confidence_rating, saved_at")
        .eq("user_id", user.id)
        .eq("question_id", id)
        .order("saved_at", { ascending: false })
        .limit(10),
    ]);

  if (!question) notFound();
  const q = question as Question;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/questions"
          className="mb-3 inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-indigo-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Question Bank
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={difficultyBadgeVariant(q.difficulty)}>{q.difficulty}</Badge>
          <Badge variant="secondary">{q.question_type.replace("_", " ")}</Badge>
          <Badge variant="sky">{q.interview_category}</Badge>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--fg)]">{q.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">{q.description}</p>
      </div>

      {q.code_example && (
        <CodeBlock
          code={q.code_example}
          language={q.code_language}
          title="Question Code"
        />
      )}

      <QuestionDetailClient
        questionId={q.id}
        questionTitle={q.title}
        questionDescription={q.description}
        questionCode={q.code_example}
        codeLanguage={q.code_language}
        options={(options ?? []) as QuestionOption[]}
        initialAnswer={(answer as UserAnswer) ?? null}
        initialBookmarked={Boolean(bm)}
        answerHistory={history ?? []}
      />

      {q.follow_up_questions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Likely Follow-Up Questions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-5 text-xs text-[var(--fg-muted)]">
              {q.follow_up_questions.map((fq) => (
                <li key={fq}>{fq}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default async function QuestionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading question...</div>}>
      <QuestionDetailLoader id={id} />
    </Suspense>
  );
}
