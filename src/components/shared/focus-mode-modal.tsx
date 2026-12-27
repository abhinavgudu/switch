"use client";

import * as React from "react";
import { Pause, Play, RotateCcw, Timer, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { formatSeconds } from "@/lib/utils";
import type { StudyTask } from "@/types/database";

type FocusMode = "focus" | "pomodoro_25" | "pomodoro_50";

export function FocusModeModal({
  open,
  onOpenChange,
  task,
  onLogSession,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: StudyTask | null;
  onLogSession: (payload: {
    taskId: string | null;
    topicId: string | null;
    durationMinutes: number;
    mode: FocusMode;
    reflection: string;
  }) => Promise<void>;
}) {
  const [mode, setMode] = React.useState<FocusMode>("pomodoro_25");
  const [running, setRunning] = React.useState(false);
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
  const [reflection, setReflection] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const presetMinutes = mode === "pomodoro_25" ? 25 : mode === "pomodoro_50" ? 50 : 60;
  const targetSeconds = presetMinutes * 60;
  const remaining = Math.max(0, targetSeconds - elapsedSeconds);
  const finishedRef = React.useRef(false);

  React.useEffect(() => {
    if (!running || !open) return;
    const id = setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next >= targetSeconds && !finishedRef.current) {
          finishedRef.current = true;
          setRunning(false);
          toast.info("Timer finished! Record your study reflection below — task stays open until you mark it complete.");
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, open, targetSeconds]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setRunning(false);
    }
    onOpenChange(nextOpen);
  };

  const handleSave = async () => {
    const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
    setSaving(true);
    try {
      await onLogSession({
        taskId: task?.id ?? null,
        topicId: task?.topic_id ?? null,
        durationMinutes: minutes,
        mode,
        reflection,
      });
      toast.success(`Logged ${minutes}m focus session`);
      setElapsedSeconds(0);
      setReflection("");
      setRunning(false);
      onOpenChange(false);
    } catch {
      toast.error("Could not save focus session");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Timer className="h-5 w-5 text-indigo-400" />
            Focus Mode
          </DialogTitle>
          <DialogDescription>
            {task ? task.title : "Distraction-free deep work session"}
          </DialogDescription>
        </DialogHeader>

        {task?.expected_outcome && (
          <div className="mb-4 rounded-lg border border-indigo-500/20 bg-indigo-500/10 p-3 text-xs text-indigo-200">
            <span className="font-semibold">Objective:</span> {task.expected_outcome}
          </div>
        )}

        <div className="mb-4 flex justify-center gap-2">
          {(
            [
              { id: "pomodoro_25", label: "25 / 5 Pomodoro" },
              { id: "pomodoro_50", label: "50 / 10 Deep" },
              { id: "focus", label: "60m Open Focus" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMode(item.id);
                setRunning(false);
                setElapsedSeconds(0);
                finishedRef.current = false;
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === item.id
                  ? "border-indigo-500 bg-indigo-600/20 text-indigo-300"
                  : "border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--card-hover)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="my-6 flex flex-col items-center">
          <div className="font-mono text-6xl font-bold tracking-tight text-[var(--fg)]">
            {formatSeconds(remaining)}
          </div>
          <p className="mt-2 text-xs text-[var(--fg-subtle)]">
            Elapsed: {formatSeconds(elapsedSeconds)}
          </p>

          <div className="mt-5 flex items-center gap-3">
            <Button onClick={() => setRunning((r) => !r)} size="lg">
              {running ? (
                <>
                  <Pause className="h-4 w-4" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> {elapsedSeconds > 0 ? "Resume" : "Start"}
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => {
                setRunning(false);
                setElapsedSeconds(0);
                finishedRef.current = false;
              }}
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="focus-reflection">Completion Reflection</Label>
          <Textarea
            id="focus-reflection"
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="What did you grasp clearly? What felt confusing or needs revision?"
          />
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={handleSave} disabled={saving || elapsedSeconds < 10} variant="success">
            <CheckCircle2 className="h-4 w-4" />
            {saving ? "Saving..." : "Log Session Time"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
