"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { mockInterviewSchema } from "@/lib/validations";

export async function saveMockInterviewAction(raw: unknown, existingId?: string | null) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const parsed = mockInterviewSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid mock interview data" };
  }

  const payload = {
    ...parsed.data,
    company_id: parsed.data.company_id || null,
    overall_score: parsed.data.overall_score ?? null,
    confidence_rating: parsed.data.confidence_rating ?? null,
  };

  if (existingId) {
    const { error } = await supabase
      .from("mock_interviews")
      .update(payload)
      .eq("id", existingId)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("mock_interviews")
      .insert({ user_id: user.id, ...payload });
    if (error) return { error: error.message };
  }

  revalidatePath("/mock-interviews");
  revalidatePath("/analytics");
  return { success: true };
}

export async function deleteMockInterviewAction(id: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase
    .from("mock_interviews")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: error.message };

  revalidatePath("/mock-interviews");
  revalidatePath("/analytics");
  return { success: true };
}
