import React from "react";
import { cn } from "@/lib/utils";

/**
 * Lightweight, theme-aware SVG/CSS charts engineered for 60fps on low-end mobile devices.
 * Uses CSS variables so both Warm-Slate Dark and Paper/Editorial Light modes render crisply.
 */

export interface StackedBarDatum {
  label: string;
  done: number;
  remaining: number;
}

export function StackedBarChart({
  data,
  height = 172,
  doneLabel = "Done",
  remainingLabel = "Remaining",
}: {
  data: StackedBarDatum[];
  height?: number;
  doneLabel?: string;
  remainingLabel?: string;
}) {
  const maxTotal = Math.max(1, ...data.map((d) => d.done + d.remaining));
  if (!data.length) {
    return <p className="py-8 text-center text-xs text-muted-foreground">No chart data yet.</p>;
  }

  return (
    <div data-chart="true" role="img" aria-label="Monthly progress bar chart" className="w-full space-y-3">
      <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: "linear-gradient(135deg, #14b8a6, #6366f1)" }} />
          {doneLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "var(--well)", border: "1px solid var(--hairline-strong)" }} />
          {remainingLabel}
        </span>
      </div>
      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-[320px] items-end gap-2 px-1" style={{ height }}>
          {data.map((item, idx) => {
            const total = item.done + item.remaining;
            const totalRatio = total / maxTotal;
            const donePct = total > 0 ? (item.done / total) * 100 : 0;
            return (
              <div key={`${item.label}_${idx}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5 min-w-[26px]">
                <span className="stat-num text-[10px] text-muted-foreground">{item.done}/{total}</span>
                <div className="relative flex w-full max-w-[32px] flex-1 items-end">
                  <div
                    className="bt-bar-v relative flex w-full flex-col justify-end overflow-hidden rounded-t"
                    style={{
                      height: `${Math.max(8, Math.round(totalRatio * 100))}%`,
                      backgroundColor: "var(--well)",
                      border: "1px solid var(--hairline)",
                    }}
                    title={`${item.label}: ${item.done} done, ${item.remaining} remaining`}
                  >
                    <div
                      className="w-full"
                      style={{ height: `${donePct}%`, background: "linear-gradient(180deg, #2dd4bf 0%, #06b6d4 52%, #6366f1 100%)" }}
                    />
                  </div>
                </div>
                <span className="truncate text-[10px] text-muted-foreground max-w-full">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface SimpleBarDatum {
  label: string;
  value: number;
  display?: string;
}

export function SimpleBarChart({
  data,
  maxValue,
  height = 172,
  unit = "",
}: {
  data: SimpleBarDatum[];
  maxValue?: number;
  height?: number;
  unit?: string;
}) {
  const max = Math.max(1, maxValue ?? Math.max(...data.map((d) => d.value), 0));
  if (!data.length) {
    return <p className="py-8 text-center text-xs text-muted-foreground">No chart data yet.</p>;
  }

  return (
    <div data-chart="true" role="img" aria-label="Bar chart" className="overflow-x-auto pb-1">
      <div className="flex min-w-[300px] items-end gap-2 px-1" style={{ height }}>
        {data.map((d, idx) => {
          const pct = Math.max(0, Math.min(100, (d.value / max) * 100));
          return (
            <div key={`${d.label}_${idx}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5 min-w-[32px]">
              <span className="stat-num text-[10px] text-muted-foreground">
                {d.display ?? `${d.value}${unit}`}
              </span>
              <div
                className="flex w-full max-w-[36px] flex-1 items-end overflow-hidden rounded-t"
                style={{ backgroundColor: "var(--well)", border: "1px solid var(--hairline)" }}
              >
                <div
                  className="bt-bar-v w-full rounded-t"
                  style={{ height: `${d.value > 0 ? Math.max(5, pct) : 0}%`, background: "linear-gradient(180deg, #38bdf8 0%, #14b8a6 55%, #6366f1 100%)" }}
                  title={`${d.label}: ${d.display ?? `${d.value}${unit}`}`}
                />
              </div>
              <span className="truncate text-[10px] text-muted-foreground max-w-full">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalMeterList({
  items,
  max = 100,
  unit = "%",
  className,
}: {
  items: Array<{ label: string; value: number; subtitle?: string }>;
  max?: number;
  unit?: string;
  className?: string;
}) {
  if (!items.length) {
    return <p className="py-6 text-center text-xs text-muted-foreground">No items to visualize yet.</p>;
  }
  return (
    <div data-chart="true" role="img" aria-label="Progress breakdown meters" className={cn("space-y-3", className)}>
      {items.map((item, idx) => {
        const ratio = Math.max(0, Math.min(1, item.value / (max || 1)));
        return (
          <div key={`${item.label}_${idx}`} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate font-medium text-foreground">
                {item.label}
                {item.subtitle && <span className="ml-1.5 text-muted-foreground font-normal">· {item.subtitle}</span>}
              </span>
              <span className="stat-num shrink-0 text-muted-foreground">{item.value}{unit}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full border border-border/50" style={{ background: "var(--glass-well-bg)" }}>
              <div
                className="bt-bar-fill h-full w-full rounded-full"
                style={{ transform: `scaleX(${ratio})`, background: "linear-gradient(90deg, #14b8a6, #06b6d4, #6366f1)" }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SparklineTrend({
  points,
  min = 0,
  max,
  targetLine,
  height = 148,
  unit = "",
}: {
  points: Array<{ label: string; value: number }>;
  min?: number;
  max?: number;
  targetLine?: number;
  height?: number;
  unit?: string;
}) {
  if (!points.length) {
    return <p className="py-8 text-center text-xs text-muted-foreground">No trend records yet.</p>;
  }
  const hi = Math.max(max ?? Math.max(...points.map((p) => p.value), targetLine ?? 0, 1), min + 1);
  const w = 360;
  const h = height;
  const padX = 16;
  const padY = 16;
  const spanX = w - padX * 2;
  const spanY = h - padY * 2;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? w / 2 : padX + (i / (points.length - 1)) * spanX;
    const norm = (p.value - min) / (hi - min);
    const y = padY + (1 - Math.max(0, Math.min(1, norm))) * spanY;
    return { x, y, label: p.label, value: p.value };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const areaPath =
    coords.length > 1
      ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(h - padY).toFixed(1)} L${coords[0].x.toFixed(1)},${(h - padY).toFixed(1)} Z`
      : "";

  const targetY =
    targetLine !== undefined
      ? padY + (1 - Math.max(0, Math.min(1, (targetLine - min) / (hi - min)))) * spanY
      : null;

  return (
    <div data-chart="true" role="img" aria-label="Trend line chart" className="w-full space-y-2">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible" style={{ height }}>
        <defs>
          <linearGradient id="btSparkArea" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#6366f1" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="btSparkStroke" gradientUnits="userSpaceOnUse" x1={padX} y1="0" x2={w - padX} y2="0">
            <stop offset="0%" stopColor="#14b8a6" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={padY} x2={w - padX} y2={padY} stroke="var(--grid-line)" strokeDasharray="3 3" strokeWidth="1" />
        <line x1={padX} y1={h / 2} x2={w - padX} y2={h / 2} stroke="var(--grid-line)" strokeDasharray="3 3" strokeWidth="1" />
        <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="var(--grid-line)" strokeWidth="1" />

        {targetY !== null && (
          <>
            <line
              x1={padX}
              y1={targetY}
              x2={w - padX}
              y2={targetY}
              stroke="var(--accent-amber)"
              strokeDasharray="4 4"
              strokeWidth="1.2"
            />
            <text x={w - padX} y={Math.max(10, targetY - 4)} fill="var(--accent-amber)" fontSize="9" textAnchor="end">
              Goal {targetLine}{unit}
            </text>
          </>
        )}

        {areaPath && <path d={areaPath} fill="url(#btSparkArea)" />}
        {coords.length > 1 && <path d={linePath} fill="none" stroke="url(#btSparkStroke)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
        {coords.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r="5.8" fill="#2dd4bf" fillOpacity="0.18" />
            <circle cx={c.x} cy={c.y} r="3.4" fill="var(--surface-solid)" stroke="url(#btSparkStroke)" strokeWidth="2" />
            <title>{`${c.label}: ${c.value}${unit}`}</title>
          </g>
        ))}
      </svg>
      <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground font-mono">
        {points.map((p, i) => (
          <span key={`${p.label}_${i}`} className="truncate">
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}
