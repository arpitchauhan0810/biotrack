import React, { useId } from "react";
import { cn } from "@/lib/utils";

export type AccentTone = "teal" | "indigo" | "sky" | "amber" | "rose";

const TONE_MAP: Record<
  AccentTone,
  { grad: string; softBg: string; border: string; text: string; start: string; end: string }
> = {
  teal: {
    grad: "#059669",
    softBg: "var(--accent-teal-soft)",
    border: "rgba(16, 185, 129, 0.28)",
    text: "var(--accent-teal-text)",
    start: "#059669",
    end: "#10b981",
  },
  indigo: {
    grad: "#e5a92a",
    softBg: "var(--accent-amber-soft)",
    border: "rgba(229, 169, 42, 0.34)",
    text: "var(--accent-amber)",
    start: "#d99b1e",
    end: "#e5a92a",
  },
  sky: {
    grad: "#0f172a",
    softBg: "var(--accent-sky-soft)",
    border: "rgba(29, 78, 216, 0.22)",
    text: "var(--accent-sky)",
    start: "#2563eb",
    end: "#3b82f6",
  },
  amber: {
    grad: "#e5a92a",
    softBg: "var(--accent-amber-soft)",
    border: "rgba(229, 169, 42, 0.36)",
    text: "var(--accent-amber)",
    start: "#d99b1e",
    end: "#f59e0b",
  },
  rose: {
    grad: "#e11d48",
    softBg: "var(--accent-rose-soft)",
    border: "rgba(225, 29, 72, 0.26)",
    text: "var(--accent-rose)",
    start: "#e11d48",
    end: "#fb7185",
  },
};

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
        {eyebrow && (
          <p className="label-mono mb-2 inline-flex items-center gap-1.5" style={{ color: "var(--accent-teal-text)" }}>
            <span className="bt-pulse-dot inline-block h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent-teal)" }} />
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-muted-foreground line-clamp-2 sm:line-clamp-none">{description}</p>}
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
  tone = "teal",
  pill,
  action,
  ring,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  accent?: boolean;
  tone?: AccentTone;
  pill?: React.ReactNode;
  action?: React.ReactNode;
  ring?: number;
}) {
  const palette = TONE_MAP[tone];
  return (
    <div className="panel bt-tile-lift flex min-w-0 flex-col justify-between overflow-hidden p-4 sm:p-5">
      <span
        aria-hidden="true"
        className="pointer-events-none h-0.5 w-full"
        style={{ position: "absolute", top: 0, left: 0, background: palette.grad, opacity: 0.65 }}
      />
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className="label-mono">{label}</span>
          {Icon && (
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
              style={{
                background: palette.softBg,
                borderColor: palette.border,
                color: palette.text,
              }}
            >
              <Icon className="h-4 w-4" />
            </span>
          )}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <div
            className="stat-num text-[28px] font-semibold leading-none"
            style={accent ? { color: palette.text } : undefined}
          >
            {value}
          </div>
          {ring !== undefined && <ProgressRing value={ring} size={42} strokeWidth={4} tone={tone} />}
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
  in_progress: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300",
  ongoing: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300",
  reading: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300",
  preparing: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300",
  contacted: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300",
  applied: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300",
  submitted: "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-300",
  draft: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300",
  replied: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  interview: "border-amber-200 bg-[#fef7e6] text-[#9a6700] dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300",
  goal: "border-amber-200 bg-[#fef7e6] text-[#9a6700] dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300",
  awaiting_verification: "border-amber-200 bg-[#fef7e6] text-[#9a6700] dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300",
  partial: "border-amber-200 bg-[#fef7e6] text-[#9a6700] dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300",
  tuition_only: "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-400/35 dark:bg-orange-500/15 dark:text-orange-300",
  done: "border-emerald-200 bg-[#ecfdf5] text-[#047857] dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  completed: "border-emerald-200 bg-[#ecfdf5] text-[#047857] dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  read: "border-emerald-200 bg-[#ecfdf5] text-[#047857] dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  summarised: "border-emerald-200 bg-[#ecfdf5] text-[#047857] dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  verified: "border-emerald-200 bg-[#ecfdf5] text-[#047857] dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300",
  fully_funded: "border-emerald-200 bg-[#ecfdf5] text-[#047857] dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300",
  awarded: "border-emerald-200 bg-[#ecfdf5] text-[#047857] dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300",
  admitted: "border-emerald-200 bg-[#ecfdf5] text-[#047857] dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300",
  offer: "border-emerald-200 bg-[#ecfdf5] text-[#047857] dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300",
  published: "border-emerald-200 bg-[#ecfdf5] text-[#047857] dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300",
  open: "border-amber-200 bg-[#fef7e6] text-[#9a6700] dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300",
  high: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300",
  medium: "border-amber-200 bg-[#fef7e6] text-[#9a6700] dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300",
  low: "border-border bg-secondary text-muted-foreground",
  backlog: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300",
  blocked: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300",
  rejected: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300",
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
  tone = "teal",
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  tone?: AccentTone;
}) {
  const gradId = useId().replace(/:/g, "");
  const palette = TONE_MAP[tone];
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={`ring-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.start} />
            <stop offset="100%" stopColor={palette.end} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--hairline-strong)"
          strokeWidth={strokeWidth}
          opacity={0.45}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#ring-${gradId})`}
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

export function ProgressBar({
  value,
  className,
  tone = "teal",
}: {
  value: number;
  className?: string;
  tone?: AccentTone;
}) {
  const ratio = Math.max(0, Math.min(1, value / 100));
  const palette = TONE_MAP[tone];
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full border border-border/50", className)} style={{ background: "var(--glass-well-bg)" }}>
      <div
        className="bt-bar-fill h-full w-full rounded-full"
        style={{ transform: `scaleX(${ratio})`, background: palette.grad }}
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
