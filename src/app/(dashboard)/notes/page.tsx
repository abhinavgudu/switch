import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { NotesVaultClient } from "@/components/notes/notes-vault-client";
import type { Note, Technology, Topic } from "@/types/database";

async function NotesContent() {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) redirect("/login");

  const [{ data: notes }, { data: technologies }, { data: topics }] = await Promise.all([
    supabase
      .from("notes")
      .select("*")
      .eq("user_id", user.id)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false }),
    supabase.from("technologies").select("*").order("sort_order"),
    supabase.from("topics").select("id, title").order("sort_order"),
  ]);

  return (
    <div>
      <PageHeader
        title="My Notes (Knowledge Vault)"
        description="Private Markdown notes with code snippets, tags, pinning, and roadmap topic links."
      />
      <NotesVaultClient
        notes={(notes ?? []) as Note[]}
        technologies={(technologies ?? []) as Technology[]}
        topics={(topics ?? []) as Pick<Topic, "id" | "title">[]}
      />
    </div>
  );
}

export default function NotesPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading notes...</div>}>
      <NotesContent />
    </Suspense>
  );
}
