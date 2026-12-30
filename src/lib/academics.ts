import type { GradingStep, Subject } from "@/types/biotrack";

// Preserved verbatim from original BioTrack src/lib/academics.js
export const DEFAULT_SCALE: GradingStep[] = [
  { grade: "O", min: 90, points: 10 },
  { grade: "A+", min: 80, points: 9 },
  { grade: "A", min: 70, points: 8 },
  { grade: "B+", min: 60, points: 7 },
  { grade: "B", min: 50, points: 6 },
  { grade: "C", min: 40, points: 5 },
  { grade: "F", min: 0, points: 0 },
];

export const PRESET_SCALES: Record<string, { label: string; scale: GradingStep[] }> = {
  indian_10: {
    label: "Indian 10-point (UGC / O–F)",
    scale: DEFAULT_SCALE,
  },
  indian_4_letter: {
    label: "US / ECTS-friendly 4.0",
    scale: [
      { grade: "A", min: 90, points: 4.0 },
      { grade: "A-", min: 85, points: 3.7 },
      { grade: "B+", min: 80, points: 3.3 },
      { grade: "B", min: 75, points: 3.0 },
      { grade: "B-", min: 70, points: 2.7 },
      { grade: "C+", min: 65, points: 2.3 },
      { grade: "C", min: 60, points: 2.0 },
      { grade: "D", min: 50, points: 1.0 },
      { grade: "F", min: 0, points: 0 },
    ],
  },
  percent_100: {
    label: "Percentage (First / Second Class)",
    scale: [
      { grade: "Distinction", min: 75, points: 10 },
      { grade: "First", min: 60, points: 8 },
      { grade: "Second", min: 50, points: 6 },
      { grade: "Pass", min: 40, points: 5 },
      { grade: "Fail", min: 0, points: 0 },
    ],
  },
};

export function parseScale(value?: string | null): GradingStep[] {
  try {
    const parsed = JSON.parse(value || "[]");
    if (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed.every(
        (step) =>
          step &&
          typeof step.grade === "string" &&
          Number.isFinite(Number(step.min)) &&
          Number.isFinite(Number(step.points)),
      )
    ) {
      return parsed.map((step) => ({
        grade: step.grade,
        min: Number(step.min),
        points: Number(step.points),
      }));
    }
  } catch {
    /* fall through to the default scale */
  }
  return DEFAULT_SCALE;
}

/**
 * Computes percentage score from internal and external marks.
 * Unlike the legacy helper which returned null for a 0 total score,
 * this returns 0 when at least one mark was explicitly entered as 0,
 * and returns null only when both internal and external marks are empty.
 */
export function marksPercent(subject: Partial<Subject>): number | null {
  const hasInternal = subject.internal_marks !== null && subject.internal_marks !== undefined && String(subject.internal_marks) !== "";
  const hasExternal = subject.external_marks !== null && subject.external_marks !== undefined && String(subject.external_marks) !== "";
  if (!hasInternal && !hasExternal) return null;
  const max = (Number(subject.max_internal) || 0) + (Number(subject.max_external) || 0);
  if (!max) return null;
  const scored = (hasInternal ? Number(subject.internal_marks) : 0) + (hasExternal ? Number(subject.external_marks) : 0);
  if (!Number.isFinite(scored)) return null;
  return Math.max(0, Math.min(100, (scored / max) * 100));
}

export function gradeFor(percent: number | null | undefined, scale: GradingStep[] = DEFAULT_SCALE): GradingStep | null {
  if (percent === null || percent === undefined || Number.isNaN(percent)) return null;
  const sorted = [...scale].sort((a, b) => b.min - a.min);
  return sorted.find((step) => percent >= step.min) ?? sorted[sorted.length - 1] ?? null;
}

export function sgpa(subjects: Subject[], scale: GradingStep[] = DEFAULT_SCALE): number | null {
  const graded = subjects
    .map((subject) => ({ subject, percent: marksPercent(subject) }))
    .filter((entry): entry is { subject: Subject; percent: number } => entry.percent !== null);
  const credits = graded.reduce((total, entry) => total + (Number(entry.subject.credits) || 0), 0);
  if (!credits) return null;
  const points = graded.reduce((total, entry) => {
    const grade = gradeFor(entry.percent, scale);
    return total + (grade?.points ?? 0) * (Number(entry.subject.credits) || 0);
  }, 0);
  return points / credits;
}

export function cgpa(subjects: Subject[], scale: GradingStep[] = DEFAULT_SCALE): number | null {
  return sgpa(subjects, scale);
}

export function attendancePercent(subject: Partial<Subject>): number | null {
  const held = Number(subject.attendance_held) || 0;
  const attended = Number(subject.attendance_attended) || 0;
  if (!held) return null;
  return Math.round((attended / held) * 100);
}

export function totalCredits(subjects: Subject[]): number {
  return subjects
    .filter((subject) => subject.status !== "upcoming")
    .reduce((total, subject) => total + (Number(subject.credits) || 0), 0);
}

// Credits only count as earned once an official passing mark exists for the subject.
export function earnedCredits(subjects: Subject[], scale: GradingStep[] = DEFAULT_SCALE): number {
  return subjects
    .filter((subject) => {
      const pct = marksPercent(subject);
      if (pct === null) return false;
      const g = gradeFor(pct, scale);
      return (g?.points ?? 0) > 0 && subject.status !== "backlog";
    })
    .reduce((total, subject) => total + (Number(subject.credits) || 0), 0);
}

export function maxScalePoints(scale: GradingStep[] = DEFAULT_SCALE): number {
  if (!scale.length) return 10;
  return Math.max(...scale.map((s) => Number(s.points) || 0));
}

export function semesterBreakdown(subjects: Subject[], scale: GradingStep[] = DEFAULT_SCALE) {
  return [1, 2, 3, 4, 5, 6].map((sem) => {
    const list = subjects.filter((s) => Number(s.semester) === sem);
    const value = sgpa(list, scale);
    const credits = list.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
    const earned = earnedCredits(list, scale);
    const backlogs = list.filter((s) => s.status === "backlog").length;
    return {
      semester: sem,
      label: `Sem ${sem}`,
      count: list.length,
      credits,
      earned,
      sgpa: value !== null ? Number(value.toFixed(2)) : null,
      backlogs,
    };
  });
}
