import { describe, expect, it } from "vitest";
import {
  DEFAULT_ENABLED_MODULES,
  TRACK_PRESETS,
  generatePersonalizedWorkspace,
  parseEnabledModules,
} from "@/lib/templates";
import { parseSyllabusText } from "@/lib/syllabusParser";

describe("personalized onboarding track generator", () => {
  it("preserves the full 79-item B.Sc. Biotechnology dataset with user overrides", () => {
    const ws = generatePersonalizedWorkspace({
      displayName: "Aarav",
      track: "biotech",
      degree: "B.Sc. (Hons.) Biotechnology",
      university: "My Bio University",
      location: "Pune, India",
      startYear: 2026,
      graduationYear: 2029,
      currentSemester: 1,
      totalSemesters: 6,
      primaryGoal: "Fully funded M.Sc. Bioinformatics",
      cgpaTarget: "9.2",
      scaleKey: "indian_10",
      englishTestLabel: "IELTS",
      englishTarget: "7.5",
      enabledModules: DEFAULT_ENABLED_MODULES,
    });
    expect(ws.RoadmapTask.length).toBe(79);
    expect(ws.Project.length).toBe(6);
    expect(ws.Internship.length).toBe(2);
    expect(ws.University.length).toBe(9);
    expect(ws.Scholarship.length).toBe(7);
    expect(ws.AppSetting.find((s) => s.key === "university")?.value).toBe("My Bio University");
    expect(ws.AppSetting.find((s) => s.key === "onboarding_completed")?.value).toBe("true");
  });

  it("generates a tailored Computer Science workspace with practical-only lab (max_internal=0)", () => {
    const cs = generatePersonalizedWorkspace({
      displayName: "Riya",
      track: "cs",
      degree: "B.Tech Computer Science",
      university: "Tech Institute",
      location: "Bengaluru, India",
      startYear: 2026,
      graduationYear: 2030,
      currentSemester: 2,
      totalSemesters: 8,
      primaryGoal: "Top software engineering internship and MS abroad",
      cgpaTarget: "8.8",
      scaleKey: "indian_10",
      englishTestLabel: "GRE",
      englishTarget: "325",
      enabledModules: { ...DEFAULT_ENABLED_MODULES, papers: false, ielts: false },
    });
    expect(cs.Subject.some((s) => s.name === "Data Structures & Algorithms")).toBe(true);
    expect(cs.Subject.find((s) => s.code === "CS-104P")?.max_internal).toBe(0);
    expect(cs.Habit.some((h) => h.name.includes("DSA"))).toBe(true);
    expect(parseEnabledModules(cs.AppSetting.find((s) => s.key === "enabled_modules")?.value).papers).toBe(false);
  });

  it("supports custom blank track with only user settings and core habits", () => {
    const custom = generatePersonalizedWorkspace({
      displayName: "",
      track: "custom",
      degree: "B.Arch",
      university: "",
      location: "",
      startYear: 2026,
      graduationYear: 2031,
      currentSemester: 1,
      totalSemesters: 10,
      primaryGoal: "Design portfolio & international M.Arch",
      cgpaTarget: "8.5",
      scaleKey: "indian_4_letter",
      englishTestLabel: "TOEFL",
      englishTarget: "105",
      enabledModules: { ...DEFAULT_ENABLED_MODULES, ielts: false, scholarships: false },
    });
    expect(custom.Subject.length).toBe(0);
    expect(custom.RoadmapTask.length).toBe(0);
    expect(custom.Habit.length).toBe(2);
    expect(TRACK_PRESETS.some((p) => p.id === "exam")).toBe(true);
  });

  it("parses pasted syllabus notes deterministically without any API", () => {
    const raw = `
      Unit 1: Molecular Genetics & DNA Repair
      - Python basics, Biopython FASTA parsing
      * Differential expression with DESeq2
      1. Prepare full-length mock test review
      Linear Algebra; Probability Distributions
    `;
    const parsed = parseSyllabusText(raw);
    expect(parsed).toContain("Unit 1: Molecular Genetics & DNA Repair");
    expect(parsed).toContain("Python basics, Biopython FASTA parsing");
    expect(parsed).toContain("Differential expression with DESeq2");
    expect(parsed).toContain("Prepare full-length mock test review");
    expect(parsed).toContain("Linear Algebra");
    expect(parsed).toContain("Probability Distributions");
  });
});
