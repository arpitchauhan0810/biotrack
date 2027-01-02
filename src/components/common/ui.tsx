import React from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="label-mono mb-1.5" style={{ color: "var(--accent-teal-text)" }}>{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-muted-foreground truncate sm:whitespace-normal">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function SectionCard({
  title,
  description,
  actions,
  className,
  children,
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("panel min-w-0 p-4 sm:p-6", className)}>
      {(title || description || actions) && (
        <div className="mb-4 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold tracking-tight text-foreground">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  accent,
  pill,
  action,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  accent?: boolean;
  pill?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="panel flex min-w-0 flex-col justify-between p-4 sm:p-5">
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className="label-mono">{label}</span>
          {Icon && (
            <Icon
              className="h-4 w-4 shrink-0 text-muted-foreground"
            />
          )}
        </div>
        <div
          className="stat-num mt-2.5 text-[28px] font-semibold leading-none"
          style={accent ? { color: "var(--accent-teal-text)" } : undefined}
        >
          {value}
        </div>
      </div>
      {(hint || pill || action) && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {pill}
            {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
          </div>
          {action}
        </div>
      )}
    </div>
  );
}

const STATUS_STYLE_MAP: Record<string, string> = {
  planned: "border-border bg-secondary text-muted-foreground",
  todo: "border-border bg-secondary text-muted-foreground",
  not_started: "border-border bg-secondary text-muted-foreground",
  upcoming: "border-border bg-secondary text-muted-foreground",
  unverified: "border-border bg-secondary text-muted-foreground",
  to_read: "border-border bg-secondary text-muted-foreground",
  researching: "border-border bg-secondary text-muted-foreground",
  none: "border-border bg-secondary text-muted-foreground",
  in_progress: "border-sky-500/30 bg-sky-500/10 text-sky-400",
  ongoing: "border-sky-500/30 bg-sky-500/10 text-sky-400",
  reading: "border-sky-500/30 bg-sky-500/10 text-sky-400",
  preparing: "border-sky-500/30 bg-sky-500/10 text-sky-400",
  contacted: "border-sky-500/30 bg-sky-500/10 text-sky-400",
  applied: "border-sky-500/30 bg-sky-500/10 text-sky-400",
  submitted: "border-indigo-400/30 bg-indigo-400/10 text-indigo-400",
  draft: "border-sky-500/30 bg-sky-500/10 text-sky-400",
  replied: "border-teal-400/30 bg-teal-400/10 text-teal-400",
  interview: "border-amber-500/30 bg-amber-500/10 text-amber-500",
  goal: "border-amber-500/30 bg-amber-500/10 text-amber-500",
  awaiting_verification: "border-amber-500/30 bg-amber-500/10 text-amber-500",
  partial: "border-amber-500/30 bg-amber-500/10 text-amber-500",
  tuition_only: "border-orange-500/30 bg-orange-500/10 text-orange-400",
  done: "border-teal-500/30 bg-teal-500/10 text-teal-400",
  completed: "border-teal-500/30 bg-teal-500/10 text-teal-400",
  read: "border-teal-500/30 bg-teal-500/10 text-teal-400",
  summarised: "border-teal-500/30 bg-teal-500/10 text-teal-400",
  verified: "border-teal-500/35 bg-teal-500/12 text-teal-400",
  fully_funded: "border-teal-500/35 bg-teal-500/12 text-teal-400",
  awarded: "border-teal-500/35 bg-teal-500/12 text-teal-400",
  admitted: "border-teal-500/35 bg-teal-500/12 text-teal-400",
  offer: "border-teal-500/35 bg-teal-500/12 text-teal-400",
  published: "border-teal-500/35 bg-teal-500/12 text-teal-400",
  open: "border-amber-500/30 bg-amber-500/10 text-amber-500",
  high: "border-rose-500/35 bg-rose-500/12 text-rose-400",
  medium: "border-amber-500/30 bg-amber-500/10 text-amber-500",
  low: "border-border bg-secondary text-muted-foreground",
  backlog: "border-rose-500/35 bg-rose-500/12 text-rose-400",
  blocked: "border-rose-500/35 bg-rose-500/12 text-rose-400",
  rejected: "border-rose-500/35 bg-rose-500/12 text-rose-400",
};

export function StatusPill({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const display = label ?? status.replace(/_/g, " ");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] whitespace-nowrap",
        STATUS_STYLE_MAP[status] ?? "border-border bg-secondary text-muted-foreground",
        className,
      )}
    >
      {display}
    </span>
  );
}

export function ProgressRing({
  value,
  size = 44,
  strokeWidth = 4.5,
  label,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--well)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent-teal)"
          strokeWidth={strokeWidth}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="stat-num absolute text-[10px] font-semibold text-foreground">{label ?? `${clamped}%`}</span>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-secondary/50 px-6 py-10 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const ratio = Math.max(0, Math.min(1, value / 100));
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full", className)} style={{ backgroundColor: "var(--well)" }}>
      <div
        className="bt-bar-fill h-full w-full rounded-full"
        style={{ transform: `scaleX(${ratio})`, backgroundColor: "var(--accent-teal)" }}
      />
    </div>
  );
}

export function Field({
  label,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block min-w-0 space-y-1.5", className)}>
      <span className="block text-xs font-medium text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-primary">*</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-muted-foreground/80">{hint}</span>}
    </label>
  );
}
