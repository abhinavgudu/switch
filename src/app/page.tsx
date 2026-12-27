import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  ClipboardCheck,
  Code2,
  Layers,
  Repeat,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SwitchLogo } from "@/components/shared/switch-logo";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const FEATURES = [
  {
    icon: Layers,
    title: "12-Week Structured Roadmap",
    desc: "6 phases from Core Java & DSA through Spring Boot, Microservices, React, AWS, and mock loops.",
  },
  {
    icon: CalendarCheck2,
    title: "Flexible Study Planner",
    desc: "Adapts to WFO, WFH, weekends, leaves, and commute times — with non-overloading task recovery.",
  },
  {
    icon: Code2,
    title: "DSA & Question Bank",
    desc: "82 curated DSA problems, technical Q&As, private saved answers with revision history, and bookmarks.",
  },
  {
    icon: ClipboardCheck,
    title: "Server-Scored Assessments",
    desc: "Timed knowledge tests with protected answer keys, refresh-safe saving, and auto weak-topic detection.",
  },
  {
    icon: Repeat,
    title: "Spaced Repetition Engine",
    desc: "Configurable 1/3/7/14/30-day review intervals tuned by confidence and test performance.",
  },
  {
    icon: ShieldCheck,
    title: "Private & RLS-Secured",
    desc: "Built on Supabase PostgreSQL with Row Level Security. Zero fake dashboard metrics.",
  },
];

export default function LandingPage() {
  const configured = isSupabaseConfigured();

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <SwitchLogo />

          <div className="flex items-center gap-2.5">
            <Button variant="ghost" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
            Personal Career Preparation &amp; Interview Intelligence Platform
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-[var(--fg)] sm:text-6xl">
            Prepare Smarter.{" "}
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              Practice Deeper.
            </span>{" "}
            Switch Confidently.
          </h1>

          <p className="mt-6 text-base leading-relaxed text-[var(--fg-muted)] sm:text-lg">
            One database-driven workspace for your entire software engineering switch — roadmap,
            flexible WFO/WFH planner, DSA tracker, personal Q&amp;A repository, timed assessments,
            spaced repetition, mock interviews, and honest readiness analytics.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link href={configured ? "/signup" : "/dashboard"}>
                {configured ? "Start Preparation" : "View Setup Guide"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/login">Sign in to Workspace</Link>
            </Button>
          </div>

          {!configured && (
            <p className="mt-5 text-xs text-amber-400">
              Supabase environment variables are not configured yet. Follow the setup guide in{" "}
              <code className="rounded bg-[var(--surface)] px-1.5 py-0.5">.env.example</code> or{" "}
              <Link href="/setup" className="underline">
                /setup
              </Link>
              .
            </p>
          )}
        </div>

        <section className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 transition-colors hover:border-indigo-500/40"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-semibold text-[var(--fg)]">{f.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">{f.desc}</p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
