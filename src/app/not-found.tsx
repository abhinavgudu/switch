import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400">
        <Compass className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-bold text-[var(--fg)]">Page Not Found</h1>
      <p className="mt-1.5 text-xs text-[var(--fg-muted)]">
        The route you&apos;re looking for doesn&apos;t exist in SwitchReady.
      </p>
      <Button asChild className="mt-5">
        <Link href="/dashboard">Return to Dashboard</Link>
      </Button>
    </div>
  );
}
