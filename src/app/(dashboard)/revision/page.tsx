import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { RevisionCenterClient } from "@/components/revision/revision-center-client";
import { DEFAULT_REVISION_INTERVALS } from "@/lib/services/spaced-repetition";
import { todayIsoDate } from "@/lib/utils";
import type { RevisionItem } from "@/types/database";

async function RevisionContent() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: items }, { data: prefs }] = await Promise.all([
    supabase
      .from("revision_queue")
      .select("*")
      .eq("user_id", user.id)
      .order("next_revision_date"),
    supabase
      .from("study_preferences")
      .select("revision_intervals_days")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  return (
    <div>
      <PageHeader
        title="Revision Center"
        description="Spaced-repetition engine driven by confidence ratings, test mistakes, and recall outcomes."
      />
      <RevisionCenterClient
        items={(items ?? []) as RevisionItem[]}
        intervals={prefs?.revision_intervals_days ?? DEFAULT_REVISION_INTERVALS}
        today={todayIsoDate()}
      />
    </div>
  );
}

export default function RevisionPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading revision queue...</div>}>
      <RevisionContent />
    </Suspense>
  );
}
