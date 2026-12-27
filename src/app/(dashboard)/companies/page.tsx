import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { CompaniesClient } from "@/components/companies/companies-client";
import type { CompanyProfile, Question } from "@/types/database";

async function CompaniesContent() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: companies }, { data: links }, { data: questions }] = await Promise.all([
    supabase
      .from("company_profiles")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("company_preparation_topics")
      .select("id, company_id, question_id, custom_label, source_type, source_note")
      .eq("user_id", user.id),
    supabase.from("questions").select("id, title").order("title").limit(100),
  ]);

  return (
    <div>
      <PageHeader
        title="Company Preparation"
        description="Track target companies, role expectations, and honestly tagged practice questions."
      />
      <CompaniesClient
        companies={(companies ?? []) as CompanyProfile[]}
        links={links ?? []}
        questions={(questions ?? []) as Pick<Question, "id" | "title">[]}
      />
    </div>
  );
}

export default function CompaniesPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading companies...</div>}>
      <CompaniesContent />
    </Suspense>
  );
}
