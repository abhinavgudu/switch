import Link from "next/link";
import { Database, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function SetupNotice() {
  return (
    <div className="mx-auto max-w-2xl py-12 px-4">
      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardContent className="p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[var(--fg)]">
                Connect Supabase to Activate SwitchReady
              </h1>
              <p className="text-xs text-[var(--fg-muted)]">
                SwitchReady never uses fake data — connect your PostgreSQL database to continue.
              </p>
            </div>
          </div>

          <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--fg-muted)]">
            <li>
              Copy <code className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--fg)]">.env.example</code> to{" "}
              <code className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--fg)]">.env.local</code>.
            </li>
            <li>
              Add your <code className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--fg)]">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--fg)]">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (or anon key).
            </li>
            <li>
              Run <code className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--fg)]">supabase/migrations/0001_initial_schema.sql</code> in the Supabase SQL Editor.
            </li>
            <li>
              Run the seed files in <code className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--fg)]">supabase/seed/</code> (0001 and 0002).
            </li>
            <li>Restart <code className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--fg)]">npm run dev</code> and sign up to initialize your profile.</li>
          </ol>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button asChild>
              <Link href="/">
                Back to Home <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
