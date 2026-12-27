"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { noteSchema } from "@/lib/validations";

export async function saveNoteAction(raw: unknown, existingId?: string | null) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const parsed = noteSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid note data" };
  }

  const payload = {
    ...parsed.data,
    technology_id: parsed.data.technology_id || null,
    topic_id: parsed.data.topic_id || null,
    question_id: parsed.data.question_id || null,
  };

  if (existingId) {
    const { error } = await supabase
      .from("notes")
      .update(payload)
      .eq("id", existingId)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
    revalidatePath("/notes");
    return { success: true, id: existingId };
  }

  const { data, error } = await supabase
    .from("notes")
    .insert({ user_id: user.id, ...payload })
    .select("id")
    .single();
  if (error) return { error: error.message };
  revalidatePath("/notes");
  return { success: true, id: data.id };
}

export async function deleteNoteAction(id: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const { error } = await supabase.from("notes").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/notes");
  return { success: true };
}
