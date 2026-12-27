"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Building2, ExternalLink, Plus, Trash2 } from "lucide-react";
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
import { SOURCE_VERIFICATION_LABELS } from "@/config/navigation";
import {
  addCompanyTopicLinkAction,
  deleteCompanyProfileAction,
  saveCompanyProfileAction,
} from "@/features/companies/actions";
import { safeUrl } from "@/lib/utils";
import type { CompanyProfile, Question } from "@/types/database";

interface CompanyLinkRow {
  id: string;
  company_id: string;
  question_id: string | null;
  custom_label: string | null;
  source_type: string;
  source_note: string | null;
}

export function CompaniesClient({
  companies,
  links,
  questions,
}: {
  companies: CompanyProfile[];
  links: CompanyLinkRow[];
  questions: Pick<Question, "id" | "title">[];
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [linkCompanyId, setLinkCompanyId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    company_name: "",
    target_role: "Software Engineer II",
    location: "",
    required_skills: "Java, Spring Boot, SQL, React, AWS",
    dsa_expectations: "",
    system_design_expectations: "",
    behavioural_notes: "",
    interview_notes: "",
    application_url: "",
    status: "preparing" as "researching" | "preparing" | "applied" | "interviewing" | "offer" | "rejected" | "archived",
  });

  const [linkForm, setLinkForm] = React.useState({
    question_id: "",
    custom_label: "",
    source_type: "role_based_practice" as
      | "verified_experience"
      | "publicly_reported"
      | "community_reported"
      | "role_based_practice"
      | "ai_generated",
    source_note: "",
  });

  const qMap = new Map(questions.map((q) => [q.id, q.title]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveCompanyProfileAction({
      ...form,
      required_skills: form.required_skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Company profile added");
    setOpen(false);
    setForm({ ...form, company_name: "" });
    router.refresh();
  };

  const handleLinkSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkCompanyId) return;
    const res = await addCompanyTopicLinkAction({
      company_id: linkCompanyId,
      question_id: linkForm.question_id || null,
      custom_label: linkForm.custom_label,
      source_type: linkForm.source_type,
      source_note: linkForm.source_note,
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Question/topic mapped with source label");
    setLinkCompanyId(null);
    setLinkForm({ question_id: "", custom_label: "", source_type: "role_based_practice", source_note: "" });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {Object.entries(SOURCE_VERIFICATION_LABELS).map(([k, v]) => (
            <span key={k} className={`rounded-full border px-2 py-0.5 ${v.tone}`}>
              {v.label}
            </span>
          ))}
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Add Company Profile
        </Button>
      </div>

      {companies.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No target companies added yet"
          description="Track job descriptions, interview rounds, DSA/SD expectations, and question mappings with honest source verification tags."
          action={
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> Add First Company
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {companies.map((c) => {
            const cLinks = links.filter((l) => l.company_id === c.id);
            const appHref = safeUrl(c.application_url);
            return (
              <Card key={c.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-lg">{c.company_name}</CardTitle>
                        <Badge variant={statusBadgeVariant(c.status)}>{c.status}</Badge>
                      </div>
                      <CardDescription className="mt-0.5">
                        {c.target_role}
                        {c.location ? ` · ${c.location}` : ""}
                      </CardDescription>
                    </div>
                    <div className="flex gap-1">
                      {appHref && (
                        <Button size="icon" variant="ghost" asChild>
                          <a href={appHref} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-rose-400 hover:bg-rose-500/10"
                        onClick={async () => {
                          await deleteCompanyProfileAction(c.id);
                          router.refresh();
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {c.required_skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {c.required_skills.map((s) => (
                        <Badge key={s} variant="secondary">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {c.dsa_expectations && (
                    <p className="text-[var(--fg-muted)]">
                      <strong className="text-[var(--fg)]">DSA:</strong> {c.dsa_expectations}
                    </p>
                  )}
                  {c.system_design_expectations && (
                    <p className="text-[var(--fg-muted)]">
                      <strong className="text-[var(--fg)]">System Design:</strong>{" "}
                      {c.system_design_expectations}
                    </p>
                  )}
                  {c.interview_notes && (
                    <p className="rounded-lg bg-[var(--surface)] p-2.5 text-[var(--fg-muted)]">
                      {c.interview_notes}
                    </p>
                  )}

                  <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--fg)]">
                        Mapped Questions / Focus ({cLinks.length})
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setLinkCompanyId(c.id)}
                      >
                        + Map Question
                      </Button>
                    </div>
                    {cLinks.map((l) => {
                      const meta =
                        SOURCE_VERIFICATION_LABELS[l.source_type] ??
                        SOURCE_VERIFICATION_LABELS.role_based_practice;
                      return (
                        <div
                          key={l.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-2"
                        >
                          <span className="text-[var(--fg)]">
                            {l.question_id ? qMap.get(l.question_id) : l.custom_label}
                          </span>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] ${meta.tone}`}>
                            {meta.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Company Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Target Company</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Company Name</Label>
                <Input
                  required
                  value={form.company_name}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Target Role</Label>
                <Input
                  required
                  value={form.target_role}
                  onChange={(e) => setForm({ ...form, target_role: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Location</Label>
                <Input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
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
                  <option value="researching">Researching</option>
                  <option value="preparing">Preparing</option>
                  <option value="applied">Applied</option>
                  <option value="interviewing">Interviewing</option>
                  <option value="offer">Offer</option>
                  <option value="rejected">Rejected</option>
                  <option value="archived">Archived</option>
                </SelectField>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Required Skills (comma-separated)</Label>
              <Input
                value={form.required_skills}
                onChange={(e) => setForm({ ...form, required_skills: e.target.value })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>DSA Expectations</Label>
                <Textarea
                  value={form.dsa_expectations}
                  onChange={(e) => setForm({ ...form, dsa_expectations: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>System Design Expectations</Label>
                <Textarea
                  value={form.system_design_expectations}
                  onChange={(e) =>
                    setForm({ ...form, system_design_expectations: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Application URL (optional)</Label>
              <Input
                value={form.application_url}
                onChange={(e) => setForm({ ...form, application_url: e.target.value })}
                placeholder="https://careers...."
              />
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                value={form.interview_notes}
                onChange={(e) => setForm({ ...form, interview_notes: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Company</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Map Question Dialog */}
      <Dialog open={Boolean(linkCompanyId)} onOpenChange={(o) => !o && setLinkCompanyId(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Map Practice Question (With Honest Source Tag)</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleLinkSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Pick From Question Bank (optional)</Label>
              <SelectField
                value={linkForm.question_id}
                onChange={(e) => setLinkForm({ ...linkForm, question_id: e.target.value })}
              >
                <option value="">Custom label below...</option>
                {questions.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label>Custom Topic / Question Label</Label>
              <Input
                value={linkForm.custom_label}
                onChange={(e) => setLinkForm({ ...linkForm, custom_label: e.target.value })}
                placeholder="Only needed if not choosing from Question Bank"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Source Verification Status</Label>
              <SelectField
                value={linkForm.source_type}
                onChange={(e) =>
                  setLinkForm({
                    ...linkForm,
                    source_type: e.target.value as typeof linkForm.source_type,
                  })
                }
              >
                <option value="role_based_practice">General Role-Based Practice</option>
                <option value="verified_experience">Verified Personal Interview Experience</option>
                <option value="publicly_reported">Publicly Reported Write-up</option>
                <option value="community_reported">Community Reported (Unverified)</option>
                <option value="ai_generated">AI Practice Prompt</option>
              </SelectField>
            </div>
            <div className="space-y-1.5">
              <Label>Source Note / Link</Label>
              <Input
                value={linkForm.source_note}
                onChange={(e) => setLinkForm({ ...linkForm, source_note: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setLinkCompanyId(null)}>
                Cancel
              </Button>
              <Button type="submit">Map</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
