import React, { useMemo } from "react";
import type { BioTrackData } from "@/types/biotrack";
import { formatDate } from "@/lib/utils";

/**
 * Pure-CSS 12-week (84-day) study & habit contribution heatmap.
 * Zero charting library, zero blur, crisp semantic colors in both dark & Paper light modes.
 */
export function ContributionHeatmap({ data, weeks = 12 }: { data: BioTrackData; weeks?: number }) {
  const { cells, activeDays, totalMinutes } = useMemo(() => {
    const scoreByDate = new Map<string, number>();
    const addScore = (iso: string | null | undefined, weight: number) => {
      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
      scoreByDate.set(iso, (scoreByDate.get(iso) || 0) + weight);
    };

    let mins = 0;
    data.StudySession.forEach((s) => {
      mins += Number(s.minutes) || 0;
      addScore(s.date, Math.max(1, Math.ceil((Number(s.minutes) || 0) / 30)));
    });
    data.Habit.forEach((h) => {
      (h.history_dates || []).forEach((d) => addScore(d, 1));
    });
    data.ResearchLog.forEach((l) => {
      addScore(l.date, Math.max(1, Math.ceil((Number(l.hours) || 0) * 2)));
    });

    const totalDays = weeks * 7;
    const list: Array<{ iso: string; score: number; level: 0 | 1 | 2 | 3 | 4 }> = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let active = 0;
    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const score = scoreByDate.get(iso) || 0;
      if (score > 0) active += 1;
      const level: 0 | 1 | 2 | 3 | 4 =
        score === 0 ? 0 : score === 1 ? 1 : score <= 3 ? 2 : score <= 5 ? 3 : 4;
      list.push({ iso, score, level });
    }
    return { cells: list, activeDays: active, totalMinutes: mins };
  }, [data.Habit, data.ResearchLog, data.StudySession, weeks]);

  const colorByLevel: Record<number, string> = {
    0: "var(--well)",
    1: "rgba(20, 184, 166, 0.32)",
    2: "linear-gradient(135deg, #14b8a6, #06b6d4)",
    3: "linear-gradient(135deg, #06b6d4, #6366f1)",
    4: "linear-gradient(135deg, #2dd4bf, #818cf8, #ec4899)",
  };

  return (
    <div data-chart="true" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          <span className="stat-num font-semibold text-foreground">{activeDays}</span> active day{activeDays === 1 ? "" : "s"} in the last {weeks} weeks
        </span>
        <span className="stat-num">{(totalMinutes / 60).toFixed(1)}h focus logged</span>
      </div>
      <div className="overflow-x-auto pb-1">
        <div
          className="grid grid-flow-col grid-rows-7 gap-1 min-w-[260px] w-fit"
          role="img"
          aria-label={`Study activity heatmap across ${weeks} weeks`}
        >
          {cells.map((cell) => (
            <div
              key={cell.iso}
              title={`${formatDate(cell.iso)}: ${cell.score === 0 ? "No activity" : `${cell.score} activity pts`}`}
              className="h-3.5 w-3.5 rounded-[4px] transition-transform duration-150 hover:scale-125"
              style={{
                background: colorByLevel[cell.level],
                border: cell.level === 0 ? "1px solid var(--hairline)" : "1px solid rgba(255,255,255,0.14)",
              }}
            />
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((lvl) => (
          <span
            key={lvl}
            className="h-2.5 w-2.5 rounded-[3px]"
            style={{
              background: colorByLevel[lvl],
              border: lvl === 0 ? "1px solid var(--hairline)" : "none",
            }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
