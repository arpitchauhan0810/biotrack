import { describe, expect, it } from "vitest";
import catalogJson from "../../../public/data/catalog.json";
import {
  analyzeDna,
  computeDilutionV1,
  computeMolarityMassGrams,
  computeQpcrDdct,
  computeSerialDilution,
  findOrfs,
} from "@/lib/bioTools";
import { autoClassifySubject, buildEctsGapReport } from "@/lib/ects";
import { buildIcsCalendar } from "@/lib/ics";
import { parseCatalogPayload } from "@/lib/catalog";
import { generatePersonalizedWorkspace } from "@/lib/templates";
import { buildSeedData } from "@/lib/seed";

describe("bioTools (offline bioinformatics & wet-lab suite)", () => {
  it("parses FASTA headers, GC%, reverse complement, and RNA accurately", () => {
    const res = analyzeDna(">Test_Seq\nATGGCC\nGCGTAA");
    expect(res.header).toBe("Test_Seq");
    expect(res.length).toBe(12);
    expect(res.gcPercent).toBeCloseTo(58.33, 1);
    expect(res.reverseComplement).toBe("TTACGCGGCCAT");
    expect(res.rna).toBe("AUGGCCGCGUAA");
    expect(res.tmCelsius).toBe(38); // Wallace <14nt: 2*5 + 4*7 = 38
  });

  it("detects ORFs across 6 frames", () => {
    const orfs = findOrfs("ATGGCCATTGTAATGGGCCGCTGAAAGGGTGCCCGATAG", 4);
    expect(orfs.length).toBeGreaterThanOrEqual(1);
    expect(orfs[0].frame).toBe("+1");
    expect(orfs[0].protein.startsWith("M")).toBe(true);
  });

  it("calculates molarity, dilution, serial dilution, and qPCR ΔΔCt accurately", () => {
    expect(computeMolarityMassGrams(0.1, 0.5, 58.44)).toBeCloseTo(2.922, 3);
    expect(computeDilutionV1(10, 1, 500)).toBe(50);
    const serial = computeSerialDilution(10, 3, 1000);
    expect(serial).toHaveLength(3);
    expect(serial[0]).toMatchObject({ label: "1:10", transferVolumeUl: 100, diluentVolumeUl: 900 });
    const qpcr = computeQpcrDdct({ controlGoi: 24, controlRef: 20, treatedGoi: 22, treatedRef: 20 });
    expect(qpcr?.deltaDeltaCt).toBe(-2);
    expect(qpcr?.foldChange).toBe(4);
  });
});

describe("ects mapper", () => {
  it("classifies biosciences subjects and computes ECTS gaps", () => {
    const now = new Date().toISOString();
    expect(autoClassifySubject({ name: "Biostatistics", code: "MAT-101", kind: "theory" })).toBe("math_stats");
    expect(autoClassifySubject({ name: "Python & Bioinformatics", code: "BIO-202", kind: "theory" })).toBe("cs_bioinfo");
    expect(autoClassifySubject({ name: "Microbiology Lab", code: "BIO-104P", kind: "practical" })).toBe("lab");

    const report = buildEctsGapReport({
      subjects: [
        { id: "1", name: "Cell Biology", semester: 1, credits: 4, max_internal: 30, max_external: 70, status: "ongoing", verification: "unverified", created_at: now, updated_at: now },
        { id: "2", name: "Biostatistics", semester: 2, credits: 4, max_internal: 30, max_external: 70, status: "upcoming", verification: "unverified", created_at: now, updated_at: now },
      ],
      multiplier: 1.5,
      totalTargetEcts: 180,
    });
    expect(report.totalRawCredits).toBe(8);
    expect(report.totalEstimatedEcts).toBe(12);
    expect(report.categories.find((c) => c.id === "math_stats")?.estimatedEcts).toBe(6);
    expect(report.categories.find((c) => c.id === "math_stats")?.gapEcts).toBe(9);
  });
});

describe("ics calendar export", () => {
  it("emits valid RFC 5545 VCALENDAR/VEVENT blocks", () => {
    const ics = buildIcsCalendar([{ uid: "exam-1@biotrack", date: "2027-05-10", summary: "Cell Bio; Exam", description: "Unit 1, 2" }]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270510");
    expect(ics).toContain("DTEND;VALUE=DATE:20270511");
    expect(ics).toContain("SUMMARY:Cell Bio\\; Exam");
    expect(ics).toContain("END:VCALENDAR");
  });
});

describe("living catalog schema", () => {
  it("validates public/data/catalog.json cleanly with Zod", () => {
    const parsed = parseCatalogPayload(catalogJson);
    expect(parsed.items.length).toBeGreaterThanOrEqual(20);
    expect(parsed.items.some((i) => i.kind === "internship")).toBe(true);
    expect(parsed.items.some((i) => i.kind === "program")).toBe(true);
    expect(parsed.items.some((i) => i.kind === "scholarship")).toBe(true);
    expect(parsed.items.every((i) => i.officialUrl.startsWith("https://"))).toBe(true);
  });
});

describe("regression guards (exact skill match & deep course URLs)", () => {
  it("boosts ONLY exact matched knownSkills (picking R must not match RNA-seq or Machine learning)", () => {
    const ws = generatePersonalizedWorkspace({
      displayName: "Test",
      track: "biotech",
      degree: "B.Sc. Biotech",
      university: "",
      location: "",
      startYear: 2026,
      graduationYear: 2029,
      currentSemester: 1,
      totalSemesters: 6,
      primaryGoal: "M.Sc. Bioinformatics",
      cgpaTarget: "9.0",
      scaleKey: "indian_10",
      englishTestLabel: "IELTS",
      englishTarget: "7.5",
      enabledModules: { projects: true, research: true, papers: true, finalYear: true, studyAbroad: true, scholarships: true, ielts: true },
      knownSkills: ["R"],
    });
    expect(ws.Skill.find((s) => s.name === "R")?.progress).toBe(50);
    expect(ws.Skill.find((s) => s.name === "Transcriptomics / RNA-seq")?.progress).toBe(0);
    expect(ws.Skill.find((s) => s.name === "Machine learning")?.progress).toBe(0);
    expect(ws.Skill.find((s) => s.name === "Structural bioinformatics")?.progress).toBe(0);
    expect(ws.Skill.find((s) => s.name === "Scientific writing")?.progress).toBe(0);
  });

  it("uses exact deep course URLs instead of generic root homepages", () => {
    const seed = buildSeedData();
    const generic = new Set(["https://www.youtube.com", "https://www.coursera.org", "https://ocw.mit.edu"]);
    for (const c of seed.Course) {
      expect(c.url).toBeTruthy();
      expect(generic.has(c.url!)).toBe(false);
    }
  });
});
