import * as React from "react";
import { cn } from "@/lib/utils";

export function SwitchMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={cn("h-8 w-8 shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sw-logo-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="55%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#sw-logo-bg)" />
      <rect
        x="12"
        y="20"
        width="40"
        height="24"
        rx="12"
        fill="rgba(255,255,255,0.25)"
        stroke="rgba(255,255,255,0.48)"
        strokeWidth="1.5"
      />
      <circle cx="40" cy="32" r="9.5" fill="#ffffff" />
      <path
        d="M36.5 35.5 L43.5 28.5 M38.5 28.5 H43.5 V33.5"
        fill="none"
        stroke="#4f46e5"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="32" r="2.6" fill="rgba(255,255,255,0.8)" />
    </svg>
  );
}

export function SwitchLogo({
  compact = false,
  subtitle,
  markClassName,
}: {
  compact?: boolean;
  subtitle?: string;
  markClassName?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <SwitchMark className={markClassName} />
      {!compact && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-base font-extrabold tracking-tight text-[var(--fg)]">
            Switch
          </span>
          {subtitle && (
            <span className="truncate text-[10px] font-medium text-[var(--fg-subtle)]">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
