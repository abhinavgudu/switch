import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-indigo-500/30 bg-indigo-500/15 text-indigo-300",
        secondary: "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]",
        success: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
        warning: "border-amber-500/30 bg-amber-500/15 text-amber-300",
        danger: "border-rose-500/30 bg-rose-500/15 text-rose-300",
        violet: "border-violet-500/30 bg-violet-500/15 text-violet-300",
        sky: "border-sky-500/30 bg-sky-500/15 text-sky-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export function difficultyBadgeVariant(diff: string): BadgeProps["variant"] {
  if (diff === "easy") return "success";
  if (diff === "hard") return "danger";
  return "warning";
}

export function statusBadgeVariant(status: string): BadgeProps["variant"] {
  switch (status) {
    case "completed":
    case "solved":
    case "mastered":
    case "offer":
      return "success";
    case "in_progress":
    case "learned":
    case "interviewing":
    case "applied":
      return "default";
    case "needs_revision":
    case "attempted":
    case "rescheduled":
    case "preparing":
      return "warning";
    case "skipped":
    case "rejected":
    case "cancelled":
    case "expired":
      return "danger";
    default:
      return "secondary";
  }
}
