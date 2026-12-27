"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarClock, CheckCircle2, ClipboardList, HelpCircle, Plus, Trash2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/shared/select-field";
import { scheduleDsaRetryAction } from "@/features/dsa/actions";

const COMPLEXITY_OPTIONS = [
  "O(1)",
  "O(log n)",
  "O(n)",
  "O(n log n)",
  "O(n^2)",
  "O(V+E)",
  "O(E log V)",
  "O(mn)",
  "O(2^n)",
  "O(n!)",
];

interface TraceRow {
  id: number;
  step: string;
  state: string;
  note: string;
}

function normalizeComplexity(val: string | null | undefined): string {
  return (val || "").toLowerCase().replace(/\s+/g, "").replace("extra", "");
}

export function DsaPracticeTools({
  problemId,
  problemTitle,
  targetTime,
  targetSpace,
}: {
  problemId: string;
  problemTitle: string;
  targetTime: string | null;
  targetSpace: string | null;
}) {
  const router = useRouter();
  const [schedulingDays, setSchedulingDays] = React.useState<number | null>(null);

  // Quick Complexity Quiz state
  const [guessTime, setGuessTime] = React.useState("");
  const [guessSpace, setGuessSpace] = React.useState("");
  const [checkedQuiz, setCheckedQuiz] = React.useState(false);

  // Scratchpad & Dry-Run Trace state
  const [scratchpad, setScratchpad] = React.useState("");
  const [rows, setRows] = React.useState<TraceRow[]>([
    { id: 1, step: "Init", state: "left = 0, right = 0", note: "Initial pointers" },
  ]);

  const timeCorrect =
    Boolean(targetTime) &&
    normalizeComplexity(targetTime).includes(normalizeComplexity(guessTime));
  const spaceCorrect =
    Boolean(targetSpace) &&
    normalizeComplexity(targetSpace).includes(normalizeComplexity(guessSpace));

  const scheduleRetry = async (days: number) => {
    setSchedulingDays(days);
    const res = await scheduleDsaRetryAction({ problemId, problemTitle, days });
    setSchedulingDays(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Scheduled ${days}-day retry for ${res.nextDate} in Revision Center!`);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      {/* 1-Click 7-Day & 30-Day Retry Scheduler */}
      <Card className="border-indigo-500/25 bg-indigo-500/5">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2.5 text-xs">
            <CalendarClock className="h-4 w-4 text-indigo-400 shrink-0" />
            <div>
              <div className="font-semibold text-[var(--fg)]">Pattern Retention Retry</div>
              <div className="text-[var(--fg-muted)]">
                Add this problem to your Revision Center so you never forget the pattern.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={schedulingDays !== null}
              onClick={() => scheduleRetry(7)}
            >
              {schedulingDays === 7 ? "Scheduling..." : "7-Day Retry"}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={schedulingDays !== null}
              onClick={() => scheduleRetry(30)}
            >
              {schedulingDays === 30 ? "Scheduling..." : "30-Day Retry"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Quick Complexity Quiz */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <HelpCircle className="h-4 w-4 text-violet-400" />
              Quick Complexity Quiz
            </CardTitle>
            <CardDescription>
              Guess the optimal Time &amp; Space complexity before checking!
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--fg-muted)]">
                  Optimal Time Complexity
                </label>
                <SelectField
                  value={guessTime}
                  onChange={(e) => {
                    setGuessTime(e.target.value);
                    setCheckedQuiz(false);
                  }}
                >
                  <option value="">Select Time...</option>
                  {COMPLEXITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--fg-muted)]">
                  Optimal Space Complexity
                </label>
                <SelectField
                  value={guessSpace}
                  onChange={(e) => {
                    setGuessSpace(e.target.value);
                    setCheckedQuiz(false);
                  }}
                >
                  <option value="">Select Space...</option>
                  {COMPLEXITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>

            <Button
              size="sm"
              variant="secondary"
              disabled={!guessTime && !guessSpace}
              onClick={() => setCheckedQuiz(true)}
            >
              Check Answer
            </Button>

            {checkedQuiz && (
              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                {guessTime && (
                  <Badge variant={timeCorrect ? "success" : "warning"}>
                    {timeCorrect ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    Time: {timeCorrect ? `Correct (${targetTime})` : `Target is ${targetTime || "—"}`}
                  </Badge>
                )}
                {guessSpace && (
                  <Badge variant={spaceCorrect ? "success" : "warning"}>
                    {spaceCorrect ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    Space: {spaceCorrect ? `Correct (${targetSpace})` : `Target is ${targetSpace || "—"}`}
                  </Badge>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Built-in Scratchpad / Dry-Run Trace */}
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ClipboardList className="h-4 w-4 text-emerald-400" />
                Dry-Run Trace Scratchpad
              </CardTitle>
              <CardDescription>Walk through pointers, maps, or DP states step by step.</CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setRows((prev) => [
                  ...prev,
                  { id: Date.now(), step: `Step ${prev.length}`, state: "", note: "" },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5" /> Row
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {rows.map((r) => (
                <div key={r.id} className="grid grid-cols-12 gap-1.5 items-center">
                  <Input
                    className="col-span-3 h-7 text-[11px]"
                    value={r.step}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((x) => (x.id === r.id ? { ...x, step: e.target.value } : x))
                      )
                    }
                    placeholder="i=0"
                  />
                  <Input
                    className="col-span-4 h-7 font-mono text-[11px]"
                    value={r.state}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((x) => (x.id === r.id ? { ...x, state: e.target.value } : x))
                      )
                    }
                    placeholder="vars..."
                  />
                  <Input
                    className="col-span-4 h-7 text-[11px]"
                    value={r.note}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((x) => (x.id === r.id ? { ...x, note: e.target.value } : x))
                      )
                    }
                    placeholder="note..."
                  />
                  <button
                    type="button"
                    aria-label="Remove row"
                    onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                    className="col-span-1 flex justify-center text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <Textarea
              className="min-h-[64px] font-mono text-xs"
              value={scratchpad}
              onChange={(e) => setScratchpad(e.target.value)}
              placeholder="Quick pseudocode / edge-case scratchpad..."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
