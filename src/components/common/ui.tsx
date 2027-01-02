import React, { useId } from "react";
import { cn } from "@/lib/utils";

export type AccentTone = "teal" | "indigo" | "sky" | "amber" | "rose";

const TONE_MAP: Record<
  AccentTone,
  { grad: string; softBg: string; border: string; text: string; start: string; end: string }
> = {
  teal: {
    grad: "linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)",
    softBg: "rgba(20, 184, 166, 0.14)",
    border: "rgba(45, 212, 191, 0.28)",
    text: "var(--accent-teal-text)",
    start: "#14b8a6",
    end: "#06b6d4",
  },
  indigo: {
    grad: "linear-gradient(135deg, #6366f1 0%, #a855f7 100%)",
    softBg: "var(--accent-indigo-soft)",
    border: "rgba(129, 140, 248, 0.3)",
    text: "var(--accent-indigo)",
    start: "#6366f1",
    end: "#a855f7",
  },
  sky: {
    grad: "linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)",
    softBg: "var(--accent-sky-soft)",
    border: "rgba(56, 189, 248, 0.3)",
    text: "var(--accent-sky)",
    start: "#0ea5e9",
    end: "#3b82f6",
  },
  amber: {
    grad: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)",
    softBg: "var(--accent-amber-soft)",
    border: "rgba(251, 191, 36, 0.32)",
    text: "var(--accent-amber)",
    start: "#f59e0b",
    end: "#f97316",
  },
  rose: {
    grad: "linear-gradient(135deg, #fb7185 0%, #ec4899 100%)",
    softBg: "var(--accent-rose-soft)",
    border: "rgba(251, 113, 133, 0.32)",
    text: "var(--accent-rose)",
    start: "#fb7185",
    end: "#ec4899",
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
