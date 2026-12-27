"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addDays, format } from "date-fns";
import { toast } from "sonner";
import {
  CalendarPlus,
  CheckCircle2,
  Pause,
  Play,
  Plus,
  SkipForward,
  Sparkles,
  Timer,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, difficultyBadgeVariant, statusBadgeVariant } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/shared/select-field";
import { EmptyState } from "@/components/shared/empty-state";
import { FocusModeModal } from "@/components/shared/focus-mode-modal";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createTaskAction,
  deleteTaskAction,
  generateDailyPlanAction,
  logStudySessionAction,
  rescheduleTaskAction,
  updateTaskStatusAction,
} from "@/features/planner/actions";
import { formatMinutes } from "@/lib/utils";
import type { StudyTask, Topic } from "@/types/database";

export function PlannerBoard({
  selectedDate,
  tasks,
  missedTasks,
  topics,
  dayModeLabel,
  targetMinutes,
}: {
  selectedDate: string;
  tasks: StudyTask[];
  missedTasks: StudyTask[];
  topics: Pick<Topic, "id" | "title">[];
  dayModeLabel: string;
  targetMinutes: number;
}) {
  const router = useRouter();
  const [generating, setGenerating] = React.useState(false);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [focusTask, setFocusTask] = React.useState<StudyTask | null>(null);
  const [focusOpen, setFocusOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    title: "",
    description: "",
    task_type: "study" as StudyTask["task_type"],
    scheduled_date: selectedDate,
    start_time: "07:20",
    end_time: "08:20",
    estimated_minutes: 60,
    priority: "high" as StudyTask["priority"],
    difficulty: "medium" as StudyTask["difficulty"],
    topic_id: "",
  });

  const totalEst = tasks.reduce((s, t) => s + t.estimated_minutes, 0);
  const doneEst = tasks
    .filter((t) => t.status === "completed")
    .reduce((s, t) => s + t.estimated_minutes, 0);
  const pct = totalEst > 0 ? Math.round((doneEst / totalEst) * 100) : 0;

  const handleGenerate = async () => {
    setGenerating(true);
    const res = await generateDailyPlanAction(selectedDate);
    setGenerating(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Generated ${res.count} study tasks for ${selectedDate}`);
    router.refresh();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createTaskAction({
      ...form,
      topic_id: form.topic_id || null,
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Task added to planner");
    setCreateOpen(false);
    setForm({ ...form, title: "", description: "", topic_id: "" });
    router.refresh();
  };

  const changeDate = (delta: number) => {
    const d = format(addDays(new Date(`${selectedDate}T12:00:00`), delta), "yyyy-MM-dd");
    router.push(`/planner?date=${d}`);
  };

  const tomorrow = format(addDays(new Date(`${selectedDate}T12:00:00`), 1), "yyyy-MM-dd");

  return (
    <div className="space-y-6">
      {/* Date switcher + actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => changeDate(-1)}>
            Prev Day
          </Button>
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => router.push(`/planner?date=${e.target.value}`)}
            className="w-40"
          />
          <Button variant="outline" size="sm" onClick={() => changeDate(1)}>
            Next Day
          </Button>
          <Badge variant="violet">{dayModeLabel}</Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleGenerate} disabled={generating}>
            <Sparkles className="h-4 w-4 text-indigo-400" />
            {generating ? "Generating..." : "Auto-Generate Plan"}
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Add Task
          </Button>
        </div>
      </div>

      {/* Budget summary */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <div className="text-[11px] text-[var(--fg-subtle)]">Schedule Budget</div>
              <div className="text-lg font-bold text-[var(--fg)]">{formatMinutes(targetMinutes)}</div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--fg-subtle)]">Planned Tasks</div>
              <div className="text-lg font-bold text-indigo-300">{formatMinutes(totalEst)}</div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--fg-subtle)]">Completed</div>
              <div className="text-lg font-bold text-emerald-400">{formatMinutes(doneEst)}</div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--fg-subtle)]">Actual Logged</div>
              <div className="text-lg font-bold text-violet-300">
                {formatMinutes(tasks.reduce((s, t) => s + t.actual_minutes, 0))}
              </div>
            </div>
          </div>
          <Progress value={pct} />
        </CardContent>
      </Card>

      {/* Task List */}
      {tasks.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus className="h-5 w-5" />}
          title={`No study tasks for ${selectedDate}`}
          description="Use Auto-Generate Plan to populate realistic tasks matching your WFO/WFH schedule, or add a custom task manually."
          action={
            <Button onClick={handleGenerate} disabled={generating}>
              <Sparkles className="h-4 w-4" /> Generate Plan
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <Card key={task.id} className="hover:border-indigo-500/30 transition-colors">
              <CardContent className="p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        task.status === "completed"
                          ? "text-[var(--fg-muted)] line-through"
                          : "text-[var(--fg)]"
                      }`}
                    >
                      {task.title}
                    </span>
                    <Badge variant={statusBadgeVariant(task.status)}>
                      {task.status.replace("_", " ")}
                    </Badge>
                    <Badge variant={difficultyBadgeVariant(task.difficulty)}>{task.difficulty}</Badge>
                    <Badge variant="secondary">{task.task_type.toUpperCase()}</Badge>
                  </div>
                  {task.description && (
                    <p className="text-xs text-[var(--fg-muted)] line-clamp-2">
                      {task.description}
                    </p>
                  )}
                  <div className="text-[11px] text-[var(--fg-subtle)]">
                    {task.start_time ? `${task.start_time.slice(0, 5)}–${task.end_time?.slice(0, 5) ?? ""} · ` : ""}
                    Est: {formatMinutes(task.estimated_minutes)} · Actual: {formatMinutes(task.actual_minutes)} · Priority: {task.priority}
                    {task.rescheduled_from ? ` · Moved from ${task.rescheduled_from}` : ""}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setFocusTask(task);
                      setFocusOpen(true);
                    }}
                  >
                    <Timer className="h-3.5 w-3.5" /> Focus
                  </Button>

                  {task.status !== "completed" ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          const next = task.status === "in_progress" ? "not_started" : "in_progress";
                          await updateTaskStatusAction(task.id, next);
                          toast.success(next === "in_progress" ? "Task started" : "Task paused");
                          router.refresh();
                        }}
                      >
                        {task.status === "in_progress" ? (
                          <>
                            <Pause className="h-3.5 w-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" /> Start
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="success"
                        onClick={async () => {
                          await updateTaskStatusAction(task.id, "completed");
                          toast.success("Task marked complete!");
                          router.refresh();
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Done
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Reschedule to tomorrow"
                        onClick={async () => {
                          await rescheduleTaskAction(task.id, tomorrow);
                          toast.success(`Rescheduled to ${tomorrow}`);
                          router.refresh();
                        }}
                      >
                        <SkipForward className="h-3.5 w-3.5" /> Move
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await updateTaskStatusAction(task.id, "not_started");
                        router.refresh();
                      }}
                    >
                      Reopen
                    </Button>
                  )}

                  {task.topic_id && (
                    <Button size="sm" variant="ghost" asChild>
                      <Link href={`/roadmap/${task.topic_id}`}>Topic</Link>
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-rose-400 hover:bg-rose-500/10"
                    aria-label="Delete task"
                    onClick={async () => {
                      await deleteTaskAction(task.id);
                      toast.success("Task removed");
                      router.refresh();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Missed Task Recovery */}
      {missedTasks.length > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader>
            <CardTitle className="text-sm text-amber-300">
              Missed Tasks Recovery ({missedTasks.length})
            </CardTitle>
            <CardDescription>
              SwitchReady never auto-overloads tomorrow. Manually choose which missed tasks to pull into {selectedDate}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {missedTasks.map((mt) => (
              <div
                key={mt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/20 bg-[var(--card)] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-medium text-[var(--fg)]">{mt.title}</span>
                  <span className="ml-2 text-[var(--fg-subtle)]">
                    from {mt.scheduled_date} · {formatMinutes(mt.estimated_minutes)}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await rescheduleTaskAction(mt.id, selectedDate);
                      toast.success(`Moved to ${selectedDate}`);
                      router.refresh();
                    }}
                  >
                    Pull to Today
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await updateTaskStatusAction(mt.id, "skipped");
                      toast.success("Task skipped");
                      router.refresh();
                    }}
                  >
                    Skip
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Create Task Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Study Task</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="t-title">Task Title</Label>
              <Input
                id="t-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Practice 3 Sliding Window Problems"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Task Type</Label>
                <SelectField
                  value={form.task_type}
                  onChange={(e) =>
                    setForm({ ...form, task_type: e.target.value as StudyTask["task_type"] })
                  }
                >
                  <option value="study">Study</option>
                  <option value="dsa">DSA</option>
                  <option value="revision">Revision</option>
                  <option value="project">Project</option>
                  <option value="test">Knowledge Test</option>
                  <option value="mock">Mock Interview</option>
                  <option value="notes">Notes</option>
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label>Linked Topic (optional)</Label>
                <SelectField
                  value={form.topic_id}
                  onChange={(e) => setForm({ ...form, topic_id: e.target.value })}
                >
                  <option value="">None</option>
                  {topics.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {tp.title}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={form.end_time}
                  onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Duration (minutes)</Label>
                <Input
                  type="number"
                  min={5}
                  max={480}
                  value={form.estimated_minutes}
                  onChange={(e) =>
                    setForm({ ...form, estimated_minutes: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <SelectField
                  value={form.priority}
                  onChange={(e) =>
                    setForm({ ...form, priority: e.target.value as StudyTask["priority"] })
                  }
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </SelectField>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Notes / Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Task</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <FocusModeModal
        open={focusOpen}
        onOpenChange={setFocusOpen}
        task={focusTask}
        onLogSession={async (payload) => {
          const res = await logStudySessionAction(payload);
          if (res.error) throw new Error(res.error);
          router.refresh();
        }}
      />
    </div>
  );
}
