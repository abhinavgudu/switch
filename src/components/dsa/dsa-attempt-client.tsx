"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { History, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { SelectField } from "@/components/shared/select-field";
import { saveCodingAttemptAction } from "@/features/dsa/actions";
import type { CodingAttempt, CodingStatus } from "@/types/database";

export function DsaAttemptClient({
  problemId,
  problemTitle,
  attempts,
}: {
  problemId: string;
  problemTitle: string;
  attempts: CodingAttempt[];
}) {
  const router = useRouter();
  const latest = attempts[0];
  const [saving, setSaving] = React.useState(false);

  const [form, setForm] = React.useState({
    status: (latest?.status ?? "solved") as CodingStatus,
    brute_force_approach: latest?.brute_force_approach ?? "",
    optimized_approach: latest?.optimized_approach ?? "",
    solution_code: latest?.solution_code ?? "",
    solution_language: latest?.solution_language ?? "java",
    solution_url: latest?.solution_url ?? "",
    time_complexity: latest?.time_complexity ?? "",
    space_complexity: latest?.space_complexity ?? "",
    mistakes: latest?.mistakes ?? "",
    personal_notes: latest?.personal_notes ?? "",
    time_taken_minutes: latest?.time_taken_minutes ?? 25,
    confidence_rating: latest?.confidence_rating ?? 3,
    next_revision_date: latest?.next_revision_date ?? "",
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveCodingAttemptAction(
      { problem_id: problemId, ...form },
      problemTitle
    );
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Attempt logged (previous attempts preserved)");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Log Coding Attempt</CardTitle>
          <CardDescription>
            Each save records a new attempt without deleting previous notes or approaches.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <SelectField
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as CodingStatus })}
                >
                  <option value="attempted">Attempted</option>
                  <option value="solved">Solved</option>
                  <option value="needs_revision">Needs Revision</option>
                  <option value="unsolved">Unsolved</option>
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label>Time Complexity</Label>
                <Input
                  value={form.time_complexity}
                  onChange={(e) => setForm({ ...form, time_complexity: e.target.value })}
                  placeholder="O(n)"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Space Complexity</Label>
                <Input
                  value={form.space_complexity}
                  onChange={(e) => setForm({ ...form, space_complexity: e.target.value })}
                  placeholder="O(1)"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Next Revision Date</Label>
                <Input
                  type="date"
                  value={form.next_revision_date}
                  onChange={(e) => setForm({ ...form, next_revision_date: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Brute Force Approach</Label>
                <Textarea
                  value={form.brute_force_approach}
                  onChange={(e) => setForm({ ...form, brute_force_approach: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Optimized Approach</Label>
                <Textarea
                  value={form.optimized_approach}
                  onChange={(e) => setForm({ ...form, optimized_approach: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Solution Code ({form.solution_language})</Label>
              <Textarea
                className="min-h-[160px] font-mono text-xs"
                value={form.solution_code}
                onChange={(e) => setForm({ ...form, solution_code: e.target.value })}
                placeholder="// Paste your Java / TypeScript / Python solution..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Mistakes / Edge Cases Hit</Label>
                <Textarea
                  value={form.mistakes}
                  onChange={(e) => setForm({ ...form, mistakes: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Personal Notes &amp; Pattern Trigger</Label>
                <Textarea
                  value={form.personal_notes}
                  onChange={(e) => setForm({ ...form, personal_notes: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Time Taken (min)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.time_taken_minutes}
                  onChange={(e) =>
                    setForm({ ...form, time_taken_minutes: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Confidence (1–5)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={form.confidence_rating}
                  onChange={(e) =>
                    setForm({ ...form, confidence_rating: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>External Repo / Link</Label>
                <Input
                  value={form.solution_url}
                  onChange={(e) => setForm({ ...form, solution_url: e.target.value })}
                  placeholder="https://github.com/..."
                />
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save New Attempt"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {attempts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <History className="h-4 w-4 text-indigo-400" />
              Attempt History ({attempts.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {attempts.map((a) => (
              <div
                key={a.id}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={statusBadgeVariant(a.status)}>{a.status.replace("_", " ")}</Badge>
                    <span className="font-mono text-[var(--fg-subtle)]">
                      {a.time_complexity || "—"} / {a.space_complexity || "—"}
                    </span>
                  </div>
                  <span className="text-[var(--fg-subtle)]">
                    {new Date(a.attempted_at).toLocaleString()}
                  </span>
                </div>
                {a.mistakes && (
                  <p className="text-amber-300/90">Mistakes: {a.mistakes}</p>
                )}
                {a.personal_notes && <p className="text-[var(--fg-muted)]">{a.personal_notes}</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
