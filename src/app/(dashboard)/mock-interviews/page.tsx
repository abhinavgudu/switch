import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { MockInterviewsClient } from "@/components/mocks/mock-interviews-client";
import type { CompanyProfile, MockInterview } from "@/types/database";

async function MocksContent() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: mocks }, { data: companies }] = await Promise.all([
    supabase
      .from("mock_interviews")
      .select("*")
      .eq("user_id", user.id)
      .order("interview_date", { ascending: false }),
    supabase.from("company_profiles").select("id, company_name").eq("user_id", user.id),
  ]);

  return (
    <div>
      <PageHeader
        title="Mock Interviews"
        description="Track self-assessments, strengths, weaknesses, and concrete improvement plans across every interview round."
      />
      <MockInterviewsClient
        mocks={(mocks ?? []) as MockInterview[]}
        companies={(companies ?? []) as Pick<CompanyProfile, "id" | "company_name">[]}
      />
    </div>
  );
}

export default function MockInterviewsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading mocks...</div>}>
      <MocksContent />
    </Suspense>
  );
}
