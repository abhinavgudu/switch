import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { ProfileEditorClient } from "@/components/profile/profile-editor-client";
import type { Profile, WorkSchedule } from "@/types/database";

async function ProfileContent() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: profile }, { data: schedules }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("work_schedules").select("*").eq("user_id", user.id).order("day_of_week"),
  ]);

  if (!profile) redirect("/onboarding");

  return (
    <div>
      <PageHeader
        title="My Profile & Schedule"
        description="Manage your career objectives, skills, private expectations, and flexible WFO/WFH study availability."
      />
      <ProfileEditorClient
        profile={profile as Profile}
        initialSchedules={(schedules ?? []) as WorkSchedule[]}
      />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading profile...</div>}>
      <ProfileContent />
    </Suspense>
  );
}
