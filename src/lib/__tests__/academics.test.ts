import { describe, expect, it } from "vitest";
import {
  DEFAULT_SCALE,
  attendancePercent,
  cgpa,
  earnedCredits,
  gradeFor,
  marksPercent,
  parseScale,
  sgpa,
  totalCredits,
} from "@/lib/academics";
import type { Subject } from "@/types/biotrack";

const makeSub = (overrides: Partial<Subject>): Subject => ({
  id: "s1",
  name: "Cell Biology",
  semester: 1,
  credits: 4,
  max_internal: 30,
  max_external: 70,
  status: "ongoing",
  verification: "unverified",
  created_at: "2026-11-01T00:00:00.000Z",
  updated_at: "2026-11-01T00:00:00.000Z",
  ...overrides,
});

describe("academics calculations", () => {
  it("returns null when both marks are empty", () => {
    expect(marksPercent(makeSub({ internal_marks: null, external_marks: null }))).toBeNull();
  });

  it("handles explicit zero scores properly", () => {
    expect(marksPercent(makeSub({ internal_marks: 0, external_marks: 0 }))).toBe(0);
  });

  it("computes percentage and grades on the default Indian 10-point scale", () => {
    const pct = marksPercent(makeSub({ internal_marks: 27, external_marks: 65 }));
    expect(pct).toBeCloseTo(92);
    expect(gradeFor(pct, DEFAULT_SCALE)?.grade).toBe("O");
    expect(gradeFor(pct, DEFAULT_SCALE)?.points).toBe(10);
  });

  it("computes credit-weighted SGPA and CGPA", () => {
    const subjects = [
      makeSub({ id: "1", credits: 4, internal_marks: 27, external_marks: 63 }), // 90% -> 10
      makeSub({ id: "2", credits: 2, internal_marks: 20, external_marks: 55 }), // 75% -> 8
    ];
    expect(sgpa(subjects, DEFAULT_SCALE)).toBeCloseTo((4 * 10 + 2 * 8) / 6);
    expect(cgpa(subjects, DEFAULT_SCALE)).toBeCloseTo((4 * 10 + 2 * 8) / 6);
  });

  it("falls back safely when custom scale JSON is malformed", () => {
    expect(parseScale("invalid-json")).toEqual(DEFAULT_SCALE);
  });

  it("computes attendance percentage", () => {
    expect(attendancePercent(makeSub({ attendance_attended: 18, attendance_held: 20 }))).toBe(90);
    expect(attendancePercent(makeSub({ attendance_attended: 0, attendance_held: 0 }))).toBeNull();
  });

  it("excludes upcoming subjects from totalCredits and failing marks from earnedCredits", () => {
    const subjects = [
      makeSub({ id: "1", credits: 4, status: "upcoming" }),
      makeSub({ id: "2", credits: 4, status: "completed", internal_marks: 25, external_marks: 55 }),
      makeSub({ id: "3", credits: 3, status: "backlog", internal_marks: 10, external_marks: 15 }),
    ];
    expect(totalCredits(subjects)).toBe(7);
    expect(earnedCredits(subjects, DEFAULT_SCALE)).toBe(4);
  });
});
