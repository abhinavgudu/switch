"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DAY_MODE_LABELS } from "@/config/navigation";
import { rescheduleTaskAction } from "@/features/planner/actions";
import { formatMinutes } from "@/lib/utils";
import type { StudyTask, WorkSchedule } from "@/types/database";

export function WeeklyCalendarGrid({
  days,
  tasks,
  schedules,
  today,
}: {
  days: string[]; // 7 YYYY-MM-DD strings Mon..Sun
  tasks: StudyTask[];
  schedules: WorkSchedule[];
  today: string;
}) {
  const router = useRouter();
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [dropTarget, setDropTarget] = React.useState<string | null>(null);

  const scheduleMap = new Map(schedules.map((s) => [s.day_of_week, s]));

  const handleDrop = async (targetDate: string) => {
    setDropTarget(null);
    if (!draggingId) return;
    const task = tasks.find((t) => t.id === draggingId);
    setDraggingId(null);
    if (!task || task.scheduled_date === targetDate) return;

    const res = await rescheduleTaskAction(task.id, targetDate);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Moved "${task.title}" to ${targetDate}`);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-[var(--fg-muted)]">
        Tip: Drag any study task card between days to reschedule instantly.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {days.map((dateIso) => {
          const dt = new Date(`${dateIso}T12:00:00Z`);
          const dow = dt.getUTCDay();
          const sched = scheduleMap.get(dow);
          const dayTasks = tasks.filter((t) => t.scheduled_date === dateIso);
          const plannedMins = dayTasks.reduce((s, t) => s + t.estimated_minutes, 0);
          const isToday = dateIso === today;

          return (
            <div
              key={dateIso}
              onDragOver={(e) => {
                e.preventDefault();
                setDropTarget(dateIso);
              }}
              onDragLeave={() => setDropTarget(null)}
              onDrop={() => handleDrop(dateIso)}
              className={`flex min-h-[260px] flex-col rounded-xl border p-3 transition-colors ${
                dropTarget === dateIso
                  ? "border-indigo-400 bg-indigo-500/10"
                  : isToday
                    ? "border-indigo-500/50 bg-[var(--card)]"
                    : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <div className="mb-2 border-b border-[var(--border-subtle)] pb-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--fg)]">
                    {format(dt, "EEE d")}
                  </span>
                  {isToday && <Badge>Today</Badge>}
                </div>
                <div className="mt-1 text-[10px] text-[var(--fg-subtle)]">
                  {sched ? DAY_MODE_LABELS[sched.day_mode] ?? sched.day_mode : "Study Day"}
                </div>
                <div className="text-[10px] text-indigo-300">
                  {formatMinutes(plannedMins)} / {formatMinutes(sched?.target_study_minutes ?? 120)}
                </div>
              </div>

              <div className="flex-1 space-y-2">
                {dayTasks.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={() => setDraggingId(t.id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDropTarget(null);
                    }}
                    className="cursor-grab rounded-lg border border-[var(--border)] bg-[var(--card)] p-2 text-xs hover:border-indigo-500/40 active:cursor-grabbing"
                  >
                    <div className="line-clamp-2 font-medium text-[var(--fg)]">{t.title}</div>
                    <div className="mt-1.5 flex items-center justify-between gap-1">
                      <Badge variant={statusBadgeVariant(t.status)} className="px-1.5 text-[9px]">
                        {t.status.replace("_", " ")}
                      </Badge>
                      <span className="text-[10px] text-[var(--fg-subtle)]">
                        {formatMinutes(t.estimated_minutes)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <Button asChild variant="ghost" size="sm" className="mt-2 w-full text-[11px]">
                <Link href={`/planner?date=${dateIso}`}>+ Manage</Link>
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
