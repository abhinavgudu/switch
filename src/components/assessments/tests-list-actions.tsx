"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Play, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/shared/select-field";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createCustomTestAndStartAction,
  startTestAttemptAction,
} from "@/features/tests/actions";
import type { Technology } from "@/types/database";

export function StartTestButton({ testId }: { testId: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const handleStart = async () => {
    setLoading(true);
    const res = await startTestAttemptAction(testId);
    setLoading(false);
    if (res.error || !res.attemptId) {
      toast.error(res.error ?? "Failed to start test");
      return;
    }
    router.push(`/tests/${res.attemptId}`);
  };

  return (
    <Button onClick={handleStart} disabled={loading} size="sm">
      <Play className="h-3.5 w-3.5" />
      {loading ? "Starting..." : "Start Test"}
    </Button>
  );
}

export function CustomTestBuilder({ technologies }: { technologies: Technology[] }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [form, setForm] = React.useState({
    title: "Custom Readiness Quiz",
    category: "Mixed",
    technology_id: "",
    difficulty: "mixed" as "easy" | "medium" | "hard" | "mixed",
    question_count: 5,
    duration_minutes: 15,
    negative_marking: 0,
    randomize_questions: true,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await createCustomTestAndStartAction({
      ...form,
      technology_id: form.technology_id || null,
    });
    setLoading(false);
    if (res.error || !res.attemptId) {
      toast.error(res.error ?? "Could not create custom test");
      return;
    }
    setOpen(false);
    router.push(`/tests/${res.attemptId}`);
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Build Custom Test
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configure Knowledge Test</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Test Title</Label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Technology</Label>
                <SelectField
                  value={form.technology_id}
                  onChange={(e) => setForm({ ...form, technology_id: e.target.value })}
                >
                  <option value="">All Technologies</option>
                  {technologies.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <SelectField
                  value={form.difficulty}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      difficulty: e.target.value as "easy" | "medium" | "hard" | "mixed",
                    })
                  }
                >
                  <option value="mixed">Mixed</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label>Question Count</Label>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={form.question_count}
                  onChange={(e) =>
                    setForm({ ...form, question_count: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Duration (minutes)</Label>
                <Input
                  type="number"
                  min={5}
                  max={180}
                  value={form.duration_minutes}
                  onChange={(e) =>
                    setForm({ ...form, duration_minutes: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Negative Marking per wrong</Label>
                <Input
                  type="number"
                  step="0.25"
                  min={0}
                  max={2}
                  value={form.negative_marking}
                  onChange={(e) =>
                    setForm({ ...form, negative_marking: Number(e.target.value) })
                  }
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs text-[var(--fg-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.randomize_questions}
                    onChange={(e) =>
                      setForm({ ...form, randomize_questions: e.target.checked })
                    }
                    className="accent-indigo-500"
                  />
                  Randomize question order
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Starting..." : "Create & Start"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
