"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { companyProfileSchema } from "@/lib/validations";

export async function saveCompanyProfileAction(raw: unknown, existingId?: string | null) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const parsed = companyProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid company profile" };
  }

  const payload = {
    ...parsed.data,
    application_url: parsed.data.application_url || null,
    applied_date: parsed.data.applied_date || null,
  };

  if (existingId) {
    const { error } = await supabase
      .from("company_profiles")
      .update(payload)
      .eq("id", existingId)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("company_profiles")
      .insert({ user_id: user.id, ...payload });
    if (error) return { error: error.message };
  }

  revalidatePath("/companies");
  return { success: true };
}

export async function deleteCompanyProfileAction(id: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase
    .from("company_profiles")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: error.message };

  revalidatePath("/companies");
  return { success: true };
}

export async function addCompanyTopicLinkAction(payload: {
  company_id: string;
  question_id?: string | null;
  topic_id?: string | null;
  custom_label?: string;
  source_type:
    | "verified_experience"
    | "publicly_reported"
    | "community_reported"
    | "role_based_practice"
    | "ai_generated";
  source_note?: string;
}) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase.from("company_preparation_topics").insert({
    user_id: user.id,
    company_id: payload.company_id,
    question_id: payload.question_id || null,
    topic_id: payload.topic_id || null,
    custom_label: payload.custom_label?.trim() || null,
    source_type: payload.source_type,
    source_note: payload.source_note?.trim() || null,
  });
  if (error) return { error: error.message };

  revalidatePath("/companies");
  return { success: true };
}
