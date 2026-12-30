// Preserved verbatim from original BioTrack src/lib/progress.js
// The five states BioTrack uses. Lifecycle (planned → in progress → completed)
// is separate from verification, so nothing looks proven until it is.

export const VERIFICATION_OPTIONS = ["unverified", "awaiting_verification", "verified"] as const;

export const STATE_LEGEND = [
  { key: "planned", hint: "recorded, not started" },
  { key: "in_progress", hint: "work has started" },
  { key: "completed", hint: "you marked it finished" },
  { key: "awaiting_verification", hint: "finished, proof pending" },
  { key: "verified", hint: "confirmed by a document" },
] as const;

// Entities that carry a verification field.
export const VERIFICATION_ENTITIES = [
  "Subject",
  "Project",
  "Internship",
  "Scholarship",
  "Skill",
  "Course",
  "IeltsRecord",
] as const;

const SCORE_FIELDS = [
  "internal_marks",
  "external_marks",
  "quiz_score",
  "listening",
  "reading",
  "writing",
  "writing_task1",
  "writing_task2",
  "speaking",
];

const CLAIM_VALUES = [
  "completed",
  "submitted",
  "published",
  "awarded",
  "admitted",
  "offer",
  "real_test",
  "verified",
  "awaiting_verification",
];

const CLAIM_FIELDS = ["status", "publication_status", "verification", "kind"];

export function hasScore(record: Record<string, unknown> | null | undefined): boolean {
  if (!record) return false;
  return SCORE_FIELDS.some((field) => {
    const value = record[field];
    return value !== null && value !== undefined && value !== "" && Number(value) > 0;
  });
}

export function hasClaim(record: Record<string, unknown> | null | undefined): boolean {
  if (!record) return false;
  if (record.certificate_url || record.recommendation_url) return true;
  return CLAIM_FIELDS.some((field) => {
    const val = record[field];
    return typeof val === "string" && CLAIM_VALUES.includes(val);
  });
}

export function flagsRecord(record: Record<string, unknown> | null | undefined): boolean {
  return hasScore(record) || hasClaim(record);
}

// Scans a parsed backup and reports every module holding scores or achievements.
export function scanBackup(data: Record<string, unknown> | null | undefined): Array<{ name: string; count: number }> {
  const flagged: Array<{ name: string; count: number }> = [];
  Object.entries(data || {}).forEach(([name, records]) => {
    if (!Array.isArray(records)) return;
    const count = records.filter((rec) => flagsRecord(rec as Record<string, unknown>)).length;
    if (count) flagged.push({ name, count });
  });
  return flagged;
}

export function calculateIeltsOverall(record: {
  listening?: number | null;
  reading?: number | null;
  writing?: number | null;
  writing_task1?: number | null;
  writing_task2?: number | null;
  speaking?: number | null;
}): number | null {
  const l = toBand(record.listening);
  const r = toBand(record.reading);
  const s = toBand(record.speaking);
  let w = toBand(record.writing);
  const w1 = toBand(record.writing_task1);
  const w2 = toBand(record.writing_task2);
  if (w === null && w1 !== null && w2 !== null) {
    // IELTS Writing Task 2 carries double the weight of Task 1
    w = Math.round(((w1 + w2 * 2) / 3) * 2) / 2;
  }
  const scores = [l, r, w, s].filter((n): n is number => n !== null);
  if (scores.length < 4) return null;
  const avg = scores.reduce((sum, n) => sum + n, 0) / 4;
  // Standard IELTS rounding: .25 rounds up to .5, .75 rounds up to next whole band
  return Math.floor(avg * 2 + 0.5) / 2;
}

function toBand(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 9) return null;
  return num;
}

/**
 * Computes consecutive-day habit streak ending on `referenceDate` (or yesterday if not done today).
 * Prevents inflated streaks when days are skipped or corrupted streaks when unchecking today.
 */
export function computeHabitStreak(historyDates: string[] | undefined, referenceDate: string): number {
  const unique = new Set((historyDates || []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)));
  if (!unique.size) return 0;

  const parse = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const fmt = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  const cursor = parse(referenceDate);
  if (!unique.has(fmt(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!unique.has(fmt(cursor))) return 0;
  }

  let streak = 0;
  while (unique.has(fmt(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function buildHabitTogglePatch(
  habit: { last_done?: string | null; history_dates?: string[]; total_done: number },
  today: string,
) {
  const dates = new Set(habit.history_dates || []);
  const wasDone = habit.last_done === today || dates.has(today);
  if (wasDone) {
    dates.delete(today);
    const sorted = Array.from(dates).sort();
    return {
      doneNow: false,
      patch: {
        last_done: sorted.length ? sorted[sorted.length - 1] : null,
        total_done: Math.max(0, (habit.total_done || 0) - 1),
        streak: computeHabitStreak(sorted, today),
        history_dates: sorted,
      },
    };
  }
  dates.add(today);
  const sorted = Array.from(dates).sort();
  return {
    doneNow: true,
    patch: {
      last_done: today,
      total_done: (habit.total_done || 0) + 1,
      streak: computeHabitStreak(sorted, today),
      history_dates: sorted,
    },
  };
}
