import * as React from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)]/60 px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--card)] text-indigo-400">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[var(--fg)]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--fg-muted)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
