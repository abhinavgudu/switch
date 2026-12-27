"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/shared/select-field";
import { updateStudyPreferencesAction } from "@/features/profile/actions";
import { updateNotificationPreferencesAction } from "@/features/notifications/actions";
import type { ReadinessWeights, StudyPreferences } from "@/types/database";

interface NotifPrefs {
  daily_plan_reminder: boolean;
  upcoming_task_alerts: boolean;
  revision_due_alerts: boolean;
  overdue_task_alerts: boolean;
  weekly_test_reminder: boolean;
  mock_interview_reminder: boolean;
  milestone_alerts: boolean;
}

export function SettingsClient({
  studyPrefs,
  notifPrefs,
}: {
  studyPrefs: StudyPreferences;
  notifPrefs: NotifPrefs;
}) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);

  const [prefs, setPrefs] = React.useState({
    default_session_minutes: studyPrefs.default_session_minutes,
    pomodoro_focus_minutes: studyPrefs.pomodoro_focus_minutes,
    pomodoro_break_minutes: studyPrefs.pomodoro_break_minutes,
    intervals_text: studyPrefs.revision_intervals_days.join(", "),
    daily_max_tasks: studyPrefs.daily_max_tasks,
    light_sunday: studyPrefs.light_sunday,
    theme: studyPrefs.theme,
    timezone: studyPrefs.timezone,
  });

  const [weights, setWeights] = React.useState<ReadinessWeights>(studyPrefs.readiness_weights);
  const [notifs, setNotifs] = React.useState<NotifPrefs>(notifPrefs);

  const saveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedIntervals = prefs.intervals_text
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 1);

    setSaving(true);
    const [r1, r2] = await Promise.all([
      updateStudyPreferencesAction({
        default_session_minutes: prefs.default_session_minutes,
        pomodoro_focus_minutes: prefs.pomodoro_focus_minutes,
        pomodoro_break_minutes: prefs.pomodoro_break_minutes,
        revision_intervals_days: parsedIntervals.length ? parsedIntervals : [1, 3, 7, 14, 30],
        daily_max_tasks: prefs.daily_max_tasks,
        light_sunday: prefs.light_sunday,
        theme: prefs.theme,
        timezone: prefs.timezone,
        readiness_weights: weights,
      }),
      updateNotificationPreferencesAction(notifs),
    ]);
    setSaving(false);

    if (r1.error || r2.error) {
      toast.error(r1.error || r2.error || "Failed to save settings");
      return;
    }
    document.documentElement.setAttribute(
      "data-theme",
      prefs.theme === "light" ? "light" : "dark"
    );
    toast.success("Settings saved");
    router.refresh();
  };

  return (
    <form onSubmit={saveAll} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Study &amp; Spaced Repetition Preferences</CardTitle>
          <CardDescription>Customize Focus Mode presets, daily task cap, and review intervals.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Default Session (min)</Label>
            <Input
              type="number"
              value={prefs.default_session_minutes}
              onChange={(e) => setPrefs({ ...prefs, default_session_minutes: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Max Tasks / Day</Label>
            <Input
              type="number"
              min={1}
              max={15}
              value={prefs.daily_max_tasks}
              onChange={(e) => setPrefs({ ...prefs, daily_max_tasks: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Default Theme</Label>
            <SelectField
              value={prefs.theme}
              onChange={(e) =>
                setPrefs({ ...prefs, theme: e.target.value as "dark" | "light" | "system" })
              }
            >
              <option value="dark">Dark (Default)</option>
              <option value="light">Light</option>
              <option value="system">System</option>
            </SelectField>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Spaced Repetition Intervals (days, comma-separated)</Label>
            <Input
              value={prefs.intervals_text}
              onChange={(e) => setPrefs({ ...prefs, intervals_text: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Timezone</Label>
            <Input
              value={prefs.timezone}
              onChange={(e) => setPrefs({ ...prefs, timezone: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Interview Readiness Score Weights</CardTitle>
          <CardDescription>Customize how each preparation dimension contributes to your transparent readiness score.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {(Object.keys(weights) as Array<keyof ReadinessWeights>).map((key) => (
            <div key={key} className="space-y-1.5">
              <Label className="capitalize">{key.replace("_", " ")}</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={weights[key]}
                onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>In-App Notification Preferences</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["daily_plan_reminder", "Today's study plan reminders"],
              ["upcoming_task_alerts", "Upcoming study task alerts"],
              ["revision_due_alerts", "Pending revision queue alerts"],
              ["overdue_task_alerts", "Overdue task recovery prompts"],
              ["weekly_test_reminder", "Weekly knowledge test reminder"],
              ["mock_interview_reminder", "Upcoming mock interview reminders"],
              ["milestone_alerts", "Preparation milestone celebrations"],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs text-[var(--fg)] cursor-pointer"
            >
              <input
                type="checkbox"
                checked={notifs[key]}
                onChange={(e) => setNotifs({ ...notifs, [key]: e.target.checked })}
                className="accent-indigo-500"
              />
              {label}
            </label>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save All Settings"}
        </Button>
      </div>
    </form>
  );
}
