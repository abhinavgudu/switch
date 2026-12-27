"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Mic, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/shared/select-field";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deleteMockInterviewAction, saveMockInterviewAction } from "@/features/mocks/actions";
import { todayIsoDate } from "@/lib/utils";
import type { CompanyProfile, MockInterview } from "@/types/database";

export function MockInterviewsClient({
  mocks,
  companies,
}: {
  mocks: MockInterview[];
  companies: Pick<CompanyProfile, "id" | "company_name">[];
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    title: "",
    interview_type: "java" as "java" | "backend" | "frontend" | "full_stack" | "dsa" | "system_design" | "behavioural",
    company_id: "",
    interview_date: todayIsoDate(),
    duration_minutes: 60,
    overall_score: "" as string | number,
    confidence_rating: 3,
    strengths: "",
    weaknesses: "",
    feedback: "",
    improvement_plan: "",
    status: "completed" as "planned" | "completed" | "cancelled",
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveMockInterviewAction({
      ...form,
      company_id: form.company_id || null,
      overall_score: form.overall_score === "" ? null : Number(form.overall_score),
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Mock interview logged");
    setOpen(false);
    setForm({ ...form, title: "", strengths: "", weaknesses: "", feedback: "", improvement_plan: "" });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Log Mock Interview
        </Button>
      </div>

      {mocks.length === 0 ? (
        <EmptyState
          icon={<Mic className="h-5 w-5" />}
          title="No mock interviews recorded yet"
          description="Schedule or log Java, Backend, React, DSA, System Design, or Behavioural mock sessions with self-assessment and improvement plans."
          action={
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> Log First Mock
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {mocks.map((m) => (
            <Card key={m.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="violet">{m.interview_type.replace("_", " ")}</Badge>
                      <Badge variant={statusBadgeVariant(m.status)}>{m.status}</Badge>
                      {m.overall_score !== null && (
                        <Badge variant="success">Score: {m.overall_score}/10</Badge>
                      )}
                    </div>
                    <CardTitle className="mt-2">{m.title}</CardTitle>
                    <CardDescription>
                      {m.interview_date} · {m.duration_minutes}m · Confidence: {m.confidence_rating ?? "—"}/5
                    </CardDescription>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-rose-400 hover:bg-rose-500/10"
                    onClick={async () => {
                      await deleteMockInterviewAction(m.id);
                      router.refresh();
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-[var(--fg-muted)]">
                {m.strengths && (
                  <p>
                    <strong className="text-emerald-400">Strengths:</strong> {m.strengths}
                  </p>
                )}
                {m.weaknesses && (
                  <p>
                    <strong className="text-amber-400">Weaknesses:</strong> {m.weaknesses}
                  </p>
                )}
                {m.improvement_plan && (
                  <p>
                    <strong className="text-indigo-300">Next Steps:</strong> {m.improvement_plan}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Mock Interview</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Session Title</Label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Spring Boot + System Design Mock #1"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <SelectField
                  value={form.interview_type}
                  onChange={(e) =>
                    setForm({ ...form, interview_type: e.target.value as typeof form.interview_type })
                  }
                >
                  <option value="java">Java</option>
                  <option value="backend">Backend</option>
                  <option value="frontend">Frontend / React</option>
                  <option value="full_stack">Full Stack</option>
                  <option value="dsa">DSA</option>
                  <option value="system_design">System Design</option>
                  <option value="behavioural">Behavioural / HR</option>
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={form.interview_date}
                  onChange={(e) => setForm({ ...form, interview_date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <SelectField
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as typeof form.status })
                  }
                >
                  <option value="planned">Planned</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <Label>Duration (min)</Label>
                <Input
                  type="number"
                  min={10}
                  max={240}
                  value={form.duration_minutes}
                  onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Self-Score (0–10)</Label>
                <Input
                  type="number"
                  step="0.5"
                  min={0}
                  max={10}
                  value={form.overall_score}
                  onChange={(e) => setForm({ ...form, overall_score: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Target Company (optional)</Label>
                <SelectField
                  value={form.company_id}
                  onChange={(e) => setForm({ ...form, company_id: e.target.value })}
                >
                  <option value="">General</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company_name}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Strengths</Label>
                <Textarea
                  value={form.strengths}
                  onChange={(e) => setForm({ ...form, strengths: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Weaknesses</Label>
                <Textarea
                  value={form.weaknesses}
                  onChange={(e) => setForm({ ...form, weaknesses: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Improvement Plan</Label>
              <Textarea
                value={form.improvement_plan}
                onChange={(e) => setForm({ ...form, improvement_plan: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Session</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
