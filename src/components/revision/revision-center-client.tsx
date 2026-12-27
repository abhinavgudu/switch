"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Repeat, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/shared/select-field";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  addManualRevisionAction,
  removeRevisionItemAction,
  reviewRevisionItemAction,
} from "@/features/revision/actions";
import type { RevisionItem } from "@/types/database";

export function RevisionCenterClient({
  items,
  intervals,
  today,
}: {
  items: RevisionItem[];
  intervals: number[];
  today: string;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    title: "",
    technology_name: "Java",
    priority: "medium" as "low" | "medium" | "high" | "critical",
    next_revision_date: today,
  });

  const due = items.filter((i) => i.next_revision_date <= today);
  const upcoming = items.filter((i) => i.next_revision_date > today);

  const handleReview = async (
    item: RevisionItem,
    outcome: "forgot" | "hard" | "good" | "easy",
    confidence: number
  ) => {
    const res = await reviewRevisionItemAction({
      revisionId: item.id,
      outcome,
      confidenceRating: confidence,
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Next review in ${res.intervalDays}d (${res.nextDate})`);
    router.refresh();
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addManualRevisionAction(form);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Added to revision queue");
    setOpen(false);
    setForm({ ...form, title: "" });
    router.refresh();
  };

  const entityHref = (item: RevisionItem) => {
    if (item.entity_type === "topic") return `/roadmap/${item.entity_id}`;
    if (item.entity_type === "question") return `/questions/${item.entity_id}`;
    if (item.entity_type === "dsa_problem") return `/dsa/${item.entity_id}`;
    return null;
  };

  const renderRow = (item: RevisionItem, isDue: boolean) => {
    const href = entityHref(item);
    return (
      <div
        key={item.id}
        className={`rounded-xl border p-4 space-y-3 ${
          isDue
            ? "border-amber-500/30 bg-amber-500/5"
            : "border-[var(--border)] bg-[var(--surface)]"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {href ? (
                <Link
                  href={href}
                  className="text-sm font-semibold text-[var(--fg)] hover:text-indigo-300"
                >
                  {item.title}
                </Link>
              ) : (
                <span className="text-sm font-semibold text-[var(--fg)]">{item.title}</span>
              )}
              <Badge variant="secondary">{item.entity_type.replace("_", " ")}</Badge>
              {item.technology_name && <Badge variant="sky">{item.technology_name}</Badge>}
              <Badge variant={isDue ? "danger" : "default"}>
                {isDue ? `Due ${item.next_revision_date}` : `Next ${item.next_revision_date}`}
              </Badge>
            </div>
            <div className="mt-1 text-[11px] text-[var(--fg-subtle)]">
              Reason: {item.reason.replace("_", " ")} · Reviews completed: {item.revision_count} · Current interval step: {item.interval_step + 1}
              {item.last_confidence ? ` · Last confidence: ${item.last_confidence}/5` : ""}
            </div>
          </div>

          <Button
            size="sm"
            variant="ghost"
            className="text-rose-400 hover:bg-rose-500/10"
            onClick={async () => {
              await removeRevisionItemAction(item.id);
              router.refresh();
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-[var(--fg-muted)] mr-1">Rate recall:</span>
          <Button size="sm" variant="danger" onClick={() => handleReview(item, "forgot", 1)}>
            Forgot (reset)
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleReview(item, "hard", 2)}>
            Hard
          </Button>
          <Button size="sm" variant="secondary" onClick={() => handleReview(item, "good", 4)}>
            Good
          </Button>
          <Button size="sm" variant="success" onClick={() => handleReview(item, "easy", 5)}>
            Easy
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[var(--fg-muted)]">
          Active spaced-repetition intervals:{" "}
          <span className="font-mono text-indigo-300">{intervals.join("d → ")}d</span>{" "}
          (editable in Settings)
        </div>
        <Button onClick={() => setOpen(true)} size="sm">
          <Plus className="h-4 w-4" /> Add Manual Revision
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Due &amp; Overdue ({due.length})</CardTitle>
          <CardDescription>Review these first to keep concepts interview-ready.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {due.length === 0 ? (
            <EmptyState
              icon={<Repeat className="h-5 w-5" />}
              title="No revisions due today"
              description="Topics rated low-confidence, incorrect test items, and DSA problems marked for review appear here automatically."
            />
          ) : (
            due.map((item) => renderRow(item, true))
          )}
        </CardContent>
      </Card>

      {upcoming.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Scheduled ({upcoming.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcoming.map((item) => renderRow(item, false))}
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Revision Item</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Topic / Concept</Label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Kafka Consumer Rebalance"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Technology</Label>
                <Input
                  value={form.technology_name}
                  onChange={(e) => setForm({ ...form, technology_name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <SelectField
                  value={form.priority}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      priority: e.target.value as "low" | "medium" | "high" | "critical",
                    })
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
              <Label>First Revision Date</Label>
              <Input
                type="date"
                value={form.next_revision_date}
                onChange={(e) => setForm({ ...form, next_revision_date: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add to Queue</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
