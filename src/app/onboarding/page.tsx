"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Loader2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateProfileAction } from "@/features/profile/actions";

export default function OnboardingPage() {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);

  const [form, setForm] = React.useState({
    full_name: "",
    current_designation: "Member Technical",
    current_company: "ADP India",
    years_of_experience: 3.5,
    target_role: "Software Engineer II / Full Stack Software Engineer",
    target_experience_level: "Mid-Senior (3–6 years)",
    preferred_locations: "Hyderabad, Bengaluru, Pune, Remote",
    target_switching_date: "",
    strong_technologies:
      "Java, Spring Boot, Microservices, JavaScript, TypeScript, React, Redux, SQL, AWS, JUnit 5, Selenium, TestNG, Jenkins, Git, Splunk",
    weak_technologies: "DSA, System Design, Kafka, Kubernetes",
    preparation_priorities: "DSA, Java Backend, Spring Boot, System Design, React",
    career_objective:
      "Switch to a strong product-based engineering team by improving Java backend, full-stack development, DSA, and System Design.",
  });

  const splitList = (val: string) =>
    val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateProfileAction({
      ...form,
      preferred_locations: splitList(form.preferred_locations),
      strong_technologies: splitList(form.strong_technologies),
      weak_technologies: splitList(form.weak_technologies),
      preparation_priorities: splitList(form.preparation_priorities),
      target_switching_date: form.target_switching_date || null,
      is_prep_paused: false,
    });
    setSaving(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Profile configured! Default WFO/WFH schedule is ready.");
    router.replace("/dashboard");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--fg)]">Personalize SwitchReady</h1>
            <p className="text-xs text-[var(--fg-muted)]">
              Pre-filled from your initial profile — edit anything anytime.
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Career Profile &amp; Objectives</CardTitle>
            <CardDescription>
              Your default schedule (Mon–Wed WFO, Thu–Fri WFH, Sat Deep Study, Sun Light Revision; 7:00 AM wake, 11:30 AM–8:30 PM office) is automatically initialized and editable in My Profile.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Full Name</Label>
                  <Input
                    id="full_name"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="Your name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="years">Years of Experience</Label>
                  <Input
                    id="years"
                    type="number"
                    step="0.5"
                    min="0"
                    value={form.years_of_experience}
                    onChange={(e) =>
                      setForm({ ...form, years_of_experience: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="desig">Current Designation</Label>
                  <Input
                    id="desig"
                    value={form.current_designation}
                    onChange={(e) => setForm({ ...form, current_designation: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="company">Current Company</Label>
                  <Input
                    id="company"
                    value={form.current_company}
                    onChange={(e) => setForm({ ...form, current_company: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="target_role">Target Role</Label>
                  <Input
                    id="target_role"
                    value={form.target_role}
                    onChange={(e) => setForm({ ...form, target_role: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="locations">Preferred Locations (comma-separated)</Label>
                  <Input
                    id="locations"
                    value={form.preferred_locations}
                    onChange={(e) => setForm({ ...form, preferred_locations: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="switch_date">Target Switching Date</Label>
                  <Input
                    id="switch_date"
                    type="date"
                    value={form.target_switching_date}
                    onChange={(e) => setForm({ ...form, target_switching_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="strong">Strong Technologies</Label>
                <Input
                  id="strong"
                  value={form.strong_technologies}
                  onChange={(e) => setForm({ ...form, strong_technologies: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="weak">Weak / Focus Technologies</Label>
                <Input
                  id="weak"
                  value={form.weak_technologies}
                  onChange={(e) => setForm({ ...form, weak_technologies: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="objective">Career Objective</Label>
                <Textarea
                  id="objective"
                  value={form.career_objective}
                  onChange={(e) => setForm({ ...form, career_objective: e.target.value })}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Stored securely in Supabase
                </div>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Continue to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
