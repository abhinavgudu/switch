"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/shared/select-field";
import { DAY_NAMES } from "@/config/navigation";
import {
  addScheduleExceptionAction,
  updateProfileAction,
  updateWorkScheduleAction,
} from "@/features/profile/actions";
import type { Profile, WorkSchedule } from "@/types/database";

export function ProfileEditorClient({
  profile,
  initialSchedules,
}: {
  profile: Profile;
  initialSchedules: WorkSchedule[];
}) {
  const router = useRouter();
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [savingSchedule, setSavingSchedule] = React.useState(false);

  const [form, setForm] = React.useState({
    full_name: profile.full_name,
    current_designation: profile.current_designation,
    current_company: profile.current_company,
    years_of_experience: profile.years_of_experience,
    target_role: profile.target_role,
    target_experience_level: profile.target_experience_level,
    preferred_locations: profile.preferred_locations.join(", "),
    expected_salary_min: profile.expected_salary_min ?? "",
    expected_salary_max: profile.expected_salary_max ?? "",
    salary_currency: profile.salary_currency,
    target_switching_date: profile.target_switching_date ?? "",
    strong_technologies: profile.strong_technologies.join(", "),
    weak_technologies: profile.weak_technologies.join(", "),
    preparation_priorities: profile.preparation_priorities.join(", "),
    career_objective: profile.career_objective,
    is_prep_paused: profile.is_prep_paused,
    paused_reason: profile.paused_reason ?? "",
  });

  const [schedules, setSchedules] = React.useState(
    initialSchedules
      .slice()
      .sort((a, b) => a.day_of_week - b.day_of_week)
      .map((s) => ({
        day_of_week: s.day_of_week,
        day_mode: s.day_mode,
        is_study_day: s.is_study_day,
        wake_up_time: s.wake_up_time.slice(0, 5),
        ready_time: s.ready_time.slice(0, 5),
        office_start_time: s.office_start_time ? s.office_start_time.slice(0, 5) : "",
        office_end_time: s.office_end_time ? s.office_end_time.slice(0, 5) : "",
        commute_minutes: s.commute_minutes,
        target_study_minutes: s.target_study_minutes,
      }))
  );

  const [exc, setExc] = React.useState({
    exception_date: "",
    day_mode: "leave" as "holiday" | "leave" | "wfh" | "wfo" | "paused" | "extra_study",
    target_study_minutes: 0,
    note: "",
  });

  const splitCsv = (v: string) =>
    v
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateProfileAction({
      ...form,
      expected_salary_min: form.expected_salary_min === "" ? null : Number(form.expected_salary_min),
      expected_salary_max: form.expected_salary_max === "" ? null : Number(form.expected_salary_max),
      preferred_locations: splitCsv(form.preferred_locations),
      strong_technologies: splitCsv(form.strong_technologies),
      weak_technologies: splitCsv(form.weak_technologies),
      preparation_priorities: splitCsv(form.preparation_priorities),
      target_switching_date: form.target_switching_date || null,
      paused_reason: form.paused_reason || null,
    });
    setSavingProfile(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Profile updated");
    router.refresh();
  };

  const handleSaveSchedule = async () => {
    setSavingSchedule(true);
    const res = await updateWorkScheduleAction(schedules);
    setSavingSchedule(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Weekly schedule updated");
    router.refresh();
  };

  const handleAddException = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exc.exception_date) return;
    const res = await addScheduleExceptionAction(exc);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Exception added for ${exc.exception_date}`);
    setExc({ exception_date: "", day_mode: "leave", target_study_minutes: 0, note: "" });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Professional Profile &amp; Career Goals</CardTitle>
          <CardDescription>All fields are private to your account (salary range is strictly RLS-protected).</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Current Designation</Label>
                <Input value={form.current_designation} onChange={(e) => setForm({ ...form, current_designation: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Current Company</Label>
                <Input value={form.current_company} onChange={(e) => setForm({ ...form, current_company: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Experience (years)</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={form.years_of_experience}
                  onChange={(e) => setForm({ ...form, years_of_experience: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Target Role</Label>
                <Input value={form.target_role} onChange={(e) => setForm({ ...form, target_role: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Target Switching Date</Label>
                <Input
                  type="date"
                  value={form.target_switching_date}
                  onChange={(e) => setForm({ ...form, target_switching_date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Expected Min Salary ({form.salary_currency})</Label>
                <Input
                  type="number"
                  value={form.expected_salary_min}
                  onChange={(e) => setForm({ ...form, expected_salary_min: e.target.value })}
                  placeholder="Optional / private"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Expected Max Salary ({form.salary_currency})</Label>
                <Input
                  type="number"
                  value={form.expected_salary_max}
                  onChange={(e) => setForm({ ...form, expected_salary_max: e.target.value })}
                  placeholder="Optional / private"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Preferred Locations</Label>
              <Input value={form.preferred_locations} onChange={(e) => setForm({ ...form, preferred_locations: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Strong Technologies</Label>
              <Input value={form.strong_technologies} onChange={(e) => setForm({ ...form, strong_technologies: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Weak Technologies</Label>
              <Input value={form.weak_technologies} onChange={(e) => setForm({ ...form, weak_technologies: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Preparation Priorities</Label>
              <Input value={form.preparation_priorities} onChange={(e) => setForm({ ...form, preparation_priorities: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Career Objective</Label>
              <Textarea value={form.career_objective} onChange={(e) => setForm({ ...form, career_objective: e.target.value })} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
              <label className="flex items-center gap-2 text-xs text-[var(--fg)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_prep_paused}
                  onChange={(e) => setForm({ ...form, is_prep_paused: e.target.checked })}
                  className="accent-amber-500"
                />
                Temporarily pause preparation (stops daily task generation)
              </label>
              <Button type="submit" disabled={savingProfile}>
                <Save className="h-4 w-4" />
                {savingProfile ? "Saving..." : "Save Profile"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Flexible Weekly Work &amp; Study Schedule</CardTitle>
            <CardDescription>Customize wake-up, office, WFO/WFH days, commute, and daily study budget.</CardDescription>
          </div>
          <Button onClick={handleSaveSchedule} disabled={savingSchedule} size="sm">
            <Save className="h-4 w-4" /> {savingSchedule ? "Saving..." : "Save Schedule"}
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] text-[var(--fg-subtle)]">
              <tr>
                <th className="py-2 pr-3">Day</th>
                <th className="py-2 pr-3">Mode</th>
                <th className="py-2 pr-3">Wake</th>
                <th className="py-2 pr-3">Ready</th>
                <th className="py-2 pr-3">Office Start</th>
                <th className="py-2 pr-3">Office End</th>
                <th className="py-2 pr-3">Commute (m)</th>
                <th className="py-2">Study Target (m)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {schedules.map((row, idx) => (
                <tr key={row.day_of_week}>
                  <td className="py-2 pr-3 font-medium text-[var(--fg)]">
                    {DAY_NAMES[row.day_of_week]}
                  </td>
                  <td className="py-2 pr-3">
                    <SelectField
                      className="h-8 text-xs w-36"
                      value={row.day_mode}
                      onChange={(e) => {
                        const next = [...schedules];
                        next[idx] = { ...row, day_mode: e.target.value as typeof row.day_mode };
                        setSchedules(next);
                      }}
                    >
                      <option value="wfo">WFO</option>
                      <option value="wfh">WFH</option>
                      <option value="weekend_deep">Weekend Deep</option>
                      <option value="weekend_light">Weekend Light</option>
                      <option value="holiday">Holiday</option>
                      <option value="leave">Leave</option>
                    </SelectField>
                  </td>
                  <td className="py-2 pr-3">
                    <Input
                      type="time"
                      className="h-8 w-24 text-xs"
                      value={row.wake_up_time}
                      onChange={(e) => {
                        const next = [...schedules];
                        next[idx] = { ...row, wake_up_time: e.target.value };
                        setSchedules(next);
                      }}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <Input
                      type="time"
                      className="h-8 w-24 text-xs"
                      value={row.ready_time}
                      onChange={(e) => {
                        const next = [...schedules];
                        next[idx] = { ...row, ready_time: e.target.value };
                        setSchedules(next);
                      }}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <Input
                      type="time"
                      className="h-8 w-24 text-xs"
                      value={row.office_start_time}
                      onChange={(e) => {
                        const next = [...schedules];
                        next[idx] = { ...row, office_start_time: e.target.value };
                        setSchedules(next);
                      }}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <Input
                      type="time"
                      className="h-8 w-24 text-xs"
                      value={row.office_end_time}
                      onChange={(e) => {
                        const next = [...schedules];
                        next[idx] = { ...row, office_end_time: e.target.value };
                        setSchedules(next);
                      }}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <Input
                      type="number"
                      className="h-8 w-20 text-xs"
                      value={row.commute_minutes}
                      onChange={(e) => {
                        const next = [...schedules];
                        next[idx] = { ...row, commute_minutes: Number(e.target.value) };
                        setSchedules(next);
                      }}
                    />
                  </td>
                  <td className="py-2">
                    <Input
                      type="number"
                      className="h-8 w-20 text-xs"
                      value={row.target_study_minutes}
                      onChange={(e) => {
                        const next = [...schedules];
                        next[idx] = { ...row, target_study_minutes: Number(e.target.value) };
                        setSchedules(next);
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add Holiday, Leave, or Schedule Override</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddException} className="grid gap-3 sm:grid-cols-4 items-end">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                required
                value={exc.exception_date}
                onChange={(e) => setExc({ ...exc, exception_date: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Day Type</Label>
              <SelectField
                value={exc.day_mode}
                onChange={(e) => setExc({ ...exc, day_mode: e.target.value as typeof exc.day_mode })}
              >
                <option value="leave">Leave</option>
                <option value="holiday">Holiday</option>
                <option value="wfh">Extra WFH</option>
                <option value="wfo">WFO</option>
                <option value="paused">Paused</option>
                <option value="extra_study">Extra Study</option>
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label>Study Target (min)</Label>
              <Input
                type="number"
                value={exc.target_study_minutes}
                onChange={(e) => setExc({ ...exc, target_study_minutes: Number(e.target.value) })}
              />
            </div>
            <Button type="submit">Save Override</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
