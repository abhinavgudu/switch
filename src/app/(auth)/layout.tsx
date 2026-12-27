import Link from "next/link";
import { SwitchLogo } from "@/components/shared/switch-logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 py-12">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-indigo-600/10 blur-3xl" />
      </div>

      <Link
        href="/"
        className="relative mb-6 inline-flex items-center hover:opacity-90"
      >
        <SwitchLogo
          markClassName="h-10 w-10 shadow-lg shadow-indigo-950/50"
          subtitle="Prepare Smarter. Switch Confidently."
        />
      </Link>

      <div className="relative w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-7 shadow-2xl">
        {children}
      </div>
    </div>
  );
}
