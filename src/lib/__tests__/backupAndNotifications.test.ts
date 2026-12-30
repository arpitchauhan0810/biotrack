import { describe, expect, it } from "vitest";
import { validateBackupPayload } from "@/lib/backupSchema";
import { decodePresetParam, encodePresetToUrl } from "@/lib/sharePreset";
import { collectDueReminders } from "@/lib/notifications";
import { buildSeedData } from "@/lib/seed";

describe("Zod backup validation", () => {
  it("accepts and validates a full BioTrack v2 backup payload with schemaVersion", () => {
    const seed = buildSeedData();
    const res = validateBackupPayload({
      schemaVersion: 2,
      schema_version: 2,
      app: "BioTrack",
      exported_at: "2026-12-30T00:00:00.000Z",
      data: seed,
    });
    expect(res.ok).toBe(true);
    expect(res.schemaVersion).toBe(2);
    expect(res.format).toBe("biotrack-v2");
    expect(res.rejectedCount).toBe(0);
    expect(res.data.RoadmapTask.length).toBe(79);
    expect(res.data.AppSetting.find((s) => s.key === "university")?.value).toBe("Your University");
  });

  it("round-trips shareable preset URLs safely via Zod without leaking personal fields", () => {
    const url = encodePresetToUrl(
      {
        schemaVersion: 2,
        kind: "biotrack-preset",
        track: "cs",
        degree: "B.Tech AI & Data Science",
        startYear: 2026,
        graduationYear: 2030,
        currentSemester: 1,
        primaryGoal: "Publish ML paper & land research internship",
        cgpaTarget: "9.0",
        scaleKey: "indian_10",
        englishTestLabel: "GRE",
        englishTarget: "325",
        enabledModules: {
          projects: true,
          research: true,
          papers: true,
          finalYear: true,
          studyAbroad: true,
          scholarships: true,
          ielts: false,
        },
        milestones: ["Complete DSA sheet", "Submit 1st paper"],
      },
      "https://example.app/",
    );
    const hashPart = url.split("#/blueprint/")[1];
    const decoded = decodePresetParam(hashPart);
    expect(url).toContain("#/blueprint/");
    expect(decoded).not.toBeNull();
    expect(decoded?.degree).toBe("B.Tech AI & Data Science");
    expect(decoded?.milestones).toEqual(["Complete DSA sheet", "Submit 1st paper"]);
    expect(decoded?.enabledModules.ielts).toBe(false);
    expect(decodePresetParam("not-valid-base64!!!")).toBeNull();
  });

  it("supports flat Base44 entity exports and deduplicates AppSetting keys by latest updated_at", () => {
    const res = validateBackupPayload({
      AppSetting: [
        { id: "rand1", key: "degree", value: "Old Degree", updated_at: "2026-11-01T00:00:00.000Z" },
        { id: "rand2", key: "degree", value: "New Degree", updated_at: "2026-12-01T00:00:00.000Z" },
      ],
      Subject: [{ name: "Molecular Biology", semester: "3", credits: "4", status: "ongoing" }],
      extraIgnored: [1, 2, 3],
    });
    expect(res.ok).toBe(true);
    expect(res.format).toBe("flat-entity-map");
    expect(res.data.AppSetting.length).toBe(1);
    expect(res.data.AppSetting[0].value).toBe("New Degree");
    expect(res.data.AppSetting[0].id).toBe("set_degree");
    expect(res.data.Subject[0].semester).toBe(3);
    expect(res.unknownKeys).toEqual(["extraIgnored"]);
  });

  it("quarantines malformed items while keeping valid records", () => {
    const res = validateBackupPayload({
      RoadmapTask: [
        { title: "Valid task", month: "2027-01", track: "python", priority: "high", estimated_hours: 4 },
        { title: "Bad month", month: "January 2027" },
        { title: "" },
      ],
      StudySession: [
        { minutes: -10, date: "2026-12-30", focus: "Invalid" },
        { minutes: 25, date: "2026-12-30", focus: "Valid" },
      ],
    });
    expect(res.ok).toBe(true);
    expect(res.validCount).toBe(2);
    expect(res.rejectedCount).toBe(3);
    expect(res.errors.length).toBe(3);
  });

  it("rejects non-object or empty payloads", () => {
    expect(validateBackupPayload("not-an-object").ok).toBe(false);
    expect(validateBackupPayload([]).ok).toBe(false);
    expect(validateBackupPayload({ Subject: [{ name: "" }] }).ok).toBe(false);
  });
});

describe("reminder collector", () => {
  it("collects overdue, today, and upcoming reminders within window across modules", () => {
    const seed = buildSeedData();
    seed.Deadline.push({
      id: "dl_test",
      title: "Submit Bioinformatics Lab Report",
      type: "lab",
      due_date: "2026-12-30",
      status: "open",
      created_at: "2026-12-01T00:00:00.000Z",
      updated_at: "2026-12-01T00:00:00.000Z",
    });
    seed.RoadmapTask[0].revision_date = "2027-01-01";
    seed.University[0].deadline = "2027-02-15"; // outside 3-day window

    const list = collectDueReminders(seed, 3, "2026-12-30");
    expect(list.some((r) => r.title === "Submit Bioinformatics Lab Report" && r.daysLeft === 0)).toBe(true);
    expect(list.some((r) => r.kind === "revision" && r.daysLeft === 2)).toBe(true);
    expect(list.some((r) => r.kind === "university")).toBe(false);
  });
});
