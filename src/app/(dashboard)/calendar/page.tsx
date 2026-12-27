import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { addDays, format, startOfWeek } from "date-fns";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { WeeklyCalendarGrid } from "@/components/planner/weekly-calendar-grid";
import { todayIsoDate } from "@/lib/utils";
import type { StudyTask, WorkSchedule } from "@/types/database";

async function CalendarContent({ weekParam }: { weekParam?: string }) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const today = todayIsoDate();
  const anchor = weekParam && /^\d{4}-\d{2}-\d{2}$/.test(weekParam) ? weekParam : today;
  const monday = startOfWeek(new Date(`${anchor}T12:00:00Z`), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => format(addDays(monday, i), "yyyy-MM-dd"));

  const prevWeek = format(addDays(monday, -7), "yyyy-MM-dd");
  const nextWeek = format(addDays(monday, 7), "yyyy-MM-dd");

  const [{ data: tasks }, { data: schedules }] = await Promise.all([
    supabase
      .from("study_tasks")
      .select("*")
      .eq("user_id", user.id)
      .gte("scheduled_date", days[0])
      .lte("scheduled_date", days[6])
      .order("start_time", { nullsFirst: false }),
    supabase.from("work_schedules").select("*").eq("user_id", user.id),
  ]);

  return (
    <div>
      <PageHeader
        title="Weekly Calendar"
        description={`${format(monday, "MMM d")} – ${format(addDays(monday, 6), "MMM d, yyyy")}`}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/calendar?week=${prevWeek}`}>← Prev Week</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/calendar">This Week</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/calendar?week=${nextWeek}`}>Next Week →</Link>
            </Button>
          </>
        }
      />

      <WeeklyCalendarGrid
        days={days}
        tasks={(tasks ?? []) as StudyTask[]}
        schedules={(schedules ?? []) as WorkSchedule[]}
        today={today}
      />
    </div>
  );
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const sp = await searchParams;
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading calendar...</div>}>
      <CalendarContent weekParam={sp.week} />
    </Suspense>
  );
}
