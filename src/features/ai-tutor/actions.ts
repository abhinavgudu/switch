"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { z } from "zod";

const saveAiTutorMessageSchema = z.object({
  conversationId: z.string().uuid().optional(),
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1),
  title: z.string().optional(),
});

export async function saveAiTutorMessageAction(raw: unknown) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized" };

  const parsed = saveAiTutorMessageSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { conversationId, role, content, title } = parsed.data;

  let conversationIdResolved = conversationId;

  // If no conversation id, create one
  if (!conversationIdResolved) {
    const { data: conv, error: convError } = await supabase
      .from("ai_tutor_conversations")
      .insert({
        user_id: user.id,
        title: title || "AI Tutor Conversation",
      })
      .select("id")
      .single();

    if (convError) return { error: convError.message };
    conversationIdResolved = conv.id;
  } else {
    // Update last_message_at and optionally title
    const updatePayload: { last_message_at: string; title?: string } = {
      last_message_at: new Date().toISOString(),
    };
    if (title) updatePayload.title = title;

    const { error: updError } = await supabase
      .from("ai_tutor_conversations")
      .update(updatePayload)
      .eq("id", conversationIdResolved)
      .eq("user_id", user.id);

    if (updError) return { error: updError.message };
  }

  // Insert the message
  const { error: msgError } = await supabase.from("ai_tutor_messages").insert({
    conversation_id: conversationIdResolved,
    user_id: user.id,
    role,
    content,
  });

  if (msgError) return { error: msgError.message };

  revalidatePath("/dashboard");
  return { success: true, conversationId: conversationIdResolved };
}

export async function getAiTutorConversationsAction() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized", conversations: [] as Array<Record<string, unknown>> };

  const { data, error } = await supabase
    .from("ai_tutor_conversations")
    .select("id, title, last_message_at, created_at, updated_at")
    .eq("user_id", user.id)
    .order("last_message_at", { ascending: false });

  if (error) return { error: error.message, conversations: [] };
  return { conversations: data ?? [] };
}

export async function getAiTutorMessagesAction(conversationId: string) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { error: "Unauthorized", messages: [] as Array<Record<string, unknown>> };

  // Verify ownership of conversation
  const { data: conv, error: convError } = await supabase
    .from("ai_tutor_conversations")
    .select("id")
    .eq("id", conversationId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (convError) return { error: convError.message, messages: [] };
  if (!conv) return { error: "Conversation not found", messages: [] };

  const { data, error } = await supabase
    .from("ai_tutor_messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (error) return { error: error.message, messages: [] };
  return { messages: data ?? [] };
}
