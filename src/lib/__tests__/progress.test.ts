import { describe, expect, it } from "vitest";
import {
  buildHabitTogglePatch,
  calculateIeltsOverall,
  computeHabitStreak,
  flagsRecord,
  hasClaim,
  hasScore,
  scanBackup,
} from "@/lib/progress";
import { buildSeedData } from "@/lib/seed";

describe("progress and verification helpers", () => {
  it("flags records with scores or completion claims", () => {
    expect(hasScore({ internal_marks: 25 })).toBe(true);
    expect(hasScore({ internal_marks: null })).toBe(false);
    expect(hasClaim({ status: "completed" })).toBe(true);
    expect(hasClaim({ certificate_url: "https://example.com/cert.pdf" })).toBe(true);
    expect(flagsRecord({ status: "planned", verification: "unverified" })).toBe(false);
  });

  it("preserves honest clean baseline in seed data (zero fabricated scores/completions)", () => {
    const seed = buildSeedData();
    expect(seed.RoadmapTask.length).toBe(79);
    expect(seed.Project.length).toBe(6);
    expect(seed.ProjectTask.length).toBe(24);
    expect(seed.Internship.length).toBe(2);
    expect(seed.University.length).toBe(9);
    expect(seed.Scholarship.length).toBe(7);
    expect(seed.Skill.length).toBe(14);
    expect(seed.Subject.length).toBe(4);
    expect(scanBackup(seed as unknown as Record<string, unknown>)).toEqual([]);
  });

  it("calculates official IELTS rounded overall band with 1:2 writing weight", () => {
    expect(
      calculateIeltsOverall({
        listening: 8.0,
        reading: 7.5,
        writing_task1: 6.5,
        writing_task2: 7.0,
        speaking: 7.5,
      }),
    ).toBe(7.5);
    expect(calculateIeltsOverall({ listening: 6.5, reading: 6.0, writing: 6.0, speaking: 6.5 })).toBe(6.5); // 6.25 -> 6.5
    expect(calculateIeltsOverall({ listening: 7.0, reading: 6.5, writing: 7.0, speaking: 6.5 })).toBe(7.0); // 6.75 -> 7.0
    expect(calculateIeltsOverall({ listening: 7.0, reading: 7.0 })).toBeNull();
  });

  it("computes consecutive-day habit streaks accurately without inflating skipped days", () => {
    expect(computeHabitStreak(["2026-12-27", "2026-12-28", "2026-12-29"], "2026-12-29")).toBe(3);
    expect(computeHabitStreak(["2026-12-27", "2026-12-28"], "2026-12-29")).toBe(2);
    expect(computeHabitStreak(["2026-12-20", "2026-12-29"], "2026-12-29")).toBe(1);
    expect(computeHabitStreak(["2026-12-20"], "2026-12-29")).toBe(0);

    const toggledOn = buildHabitTogglePatch({ last_done: "2026-12-28", history_dates: ["2026-12-27", "2026-12-28"], total_done: 2 }, "2026-12-29");
    expect(toggledOn.doneNow).toBe(true);
    expect(toggledOn.patch.streak).toBe(3);
    expect(toggledOn.patch.total_done).toBe(3);

    const toggledOff = buildHabitTogglePatch({ last_done: "2026-12-29", history_dates: ["2026-12-27", "2026-12-28", "2026-12-29"], total_done: 3 }, "2026-12-29");
    expect(toggledOff.doneNow).toBe(false);
    expect(toggledOff.patch.streak).toBe(2);
    expect(toggledOff.patch.last_done).toBe("2026-12-28");
  });
});
