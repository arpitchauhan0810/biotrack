import { describe, expect, it } from "vitest";
import { accentFor, normalizeTaskProgress, statusFromProgress } from "@/lib/colorAccents";

describe("MyStudyLife color accents & partial progress helpers", () => {
  it("returns deterministic archival accent tokens for subjects and tracks", () => {
    expect(accentFor("Python")).toEqual(accentFor("python"));
    expect(accentFor("Cell Biology")).toEqual(accentFor("Cell Biology"));
    expect(accentFor("bioinformatics").key).toBe("teal");
  });

  it("normalizes partial completion and derives status cleanly", () => {
    expect(normalizeTaskProgress({ status: "todo", progress: null })).toBe(0);
    expect(normalizeTaskProgress({ status: "in_progress", progress: null })).toBe(50);
    expect(normalizeTaskProgress({ status: "in_progress", progress: 25 })).toBe(25);
    expect(normalizeTaskProgress({ status: "done", progress: 50 })).toBe(100);
    expect(statusFromProgress(0)).toBe("todo");
    expect(statusFromProgress(50)).toBe("in_progress");
    expect(statusFromProgress(100)).toBe("done");
  });
});
