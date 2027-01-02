import type {
  AppSetting,
  BioTrackData,
  Course,
  Deadline,
  Habit,
  Internship,
  Paper,
  Project,
  ProjectTask,
  RoadmapTask,
  RouteId,
  Scholarship,
  Skill,
  Subject,
  University,
} from "@/types/biotrack";
import { buildSeedData, createEmptyData, GRADING_SCALE_SEED } from "@/lib/seed";
import { PRESET_SCALES } from "@/lib/academics";
import { nowIso } from "@/lib/utils";

export type TrackPresetId = "biotech" | "cs" | "exam" | "lifescience" | "commerce" | "custom";

export interface OptionalModuleConfig {
  projects: boolean;
  research: boolean;
  papers: boolean;
  finalYear: boolean;
  studyAbroad: boolean;
  scholarships: boolean;
  ielts: boolean;
}

export interface OnboardingProfileInput {
  displayName: string;
  track: TrackPresetId;
  degree: string;
  university: string;
  location: string;
  startYear: number;
  graduationYear: number;
  currentSemester: number;
  totalSemesters: number;
  primaryGoal: string;
  cgpaTarget: string;
  scaleKey: keyof typeof PRESET_SCALES;
  englishTestLabel: string; // e.g., "IELTS", "TOEFL", "GRE", "GATE"
  englishTarget: string;
  enabledModules: OptionalModuleConfig;
  customMilestones?: string[];
  // Adaptive Phase 2 questionnaire fields
  primaryMission?: string;
  targetCountries?: string[];
  knownSkills?: string[];
  dailyStudyHours?: number;
  preferredFocusMinutes?: 25 | 50 | 90;
  fundingPreference?: "fully_funded" | "tuition_ok" | "self_funded";
}

export interface TrackPresetDefinition {
  id: TrackPresetId;
  label: string;
  tagline: string;
  defaultDegree: string;
  defaultGoal: string;
  defaultDurationYears: number;
  defaultModules: OptionalModuleConfig;
  defaultExamLabel: string;
  defaultExamTarget: string;
}

export const TRACK_PRESETS: TrackPresetDefinition[] = [
  {
    id: "biotech",
    label: "Bioinformatics / Biotech",
    tagline: "79-item genomics roadmap, 6 bioinformatics projects, 2 internships, 9 EU M.Sc. programmes & 7 scholarships.",
    defaultDegree: "B.Sc. (Hons.) Biotechnology",
    defaultGoal: "Fully funded master's degree abroad in Bioinformatics, focused on genomics and computational biology.",
    defaultDurationYears: 3,
    defaultModules: {
      projects: true,
      research: true,
      papers: true,
      finalYear: true,
      studyAbroad: true,
      scholarships: true,
      ielts: true,
    },
    defaultExamLabel: "IELTS",
    defaultExamTarget: "7.0 – 7.5",
  },
  {
    id: "cs",
    label: "CS & Engineering",
    tagline: "DSA, full-stack systems, GitHub portfolio projects, summer internships & placement or MS prep.",
    defaultDegree: "B.Tech Computer Science",
    defaultGoal: "Build a strong engineering portfolio, complete summer internships, and secure a top tech role or MS.",
    defaultDurationYears: 4,
    defaultModules: {
      projects: true,
      research: true,
      papers: true,
      finalYear: true,
      studyAbroad: true,
      scholarships: true,
      ielts: true,
    },
    defaultExamLabel: "IELTS / GRE",
    defaultExamTarget: "7.5 / 320+",
  },
  {
    id: "exam",
    label: "Competitive Exam Prep",
    tagline: "Structured mock tests, revision cycles, Pomodoro focus tracking & syllabus milestones (GATE, GRE, CAT, NEET, UPSC).",
    defaultDegree: "Competitive Exam Preparation",
    defaultGoal: "Achieve a top-percentile rank through disciplined daily revision, mock analysis, and consistency.",
    defaultDurationYears: 1,
    defaultModules: {
      projects: false,
      research: false,
      papers: false,
      finalYear: false,
      studyAbroad: false,
      scholarships: true,
      ielts: true,
    },
    defaultExamLabel: "Target Exam",
    defaultExamTarget: "99%ile",
  },
  {
    id: "lifescience",
    label: "Pre-Med / Life Sciences / Pharmacy",
    tagline: "Focused on core biology/chemistry coursework, lab records, clinical/research internships, paper reading & entrance prep.",
    defaultDegree: "B.Sc. Life Sciences / B.Pharm",
    defaultGoal: "Excel in core sciences, gain wet-lab or clinical research experience, and qualify for top postgraduate programmes.",
    defaultDurationYears: 3,
    defaultModules: {
      projects: false,
      research: true,
      papers: true,
      finalYear: true,
      studyAbroad: true,
      scholarships: true,
      ielts: true,
    },
    defaultExamLabel: "IELTS / NEET PG",
    defaultExamTarget: "7.0+",
  },
  {
    id: "commerce",
    label: "Commerce / BBA / Economics / Law",
    tagline: "Clean academic tracker for semesters, case-study projects, internships, scholarships, and exam prep without coding bloat.",
    defaultDegree: "BBA / B.Com (Hons.)",
    defaultGoal: "Maintain high CGPA, build analytical skills, complete industry internships, and prepare for MBA/MS admissions.",
    defaultDurationYears: 3,
    defaultModules: {
      projects: true,
      research: true,
      papers: false,
      finalYear: true,
      studyAbroad: true,
      scholarships: true,
      ielts: true,
    },
    defaultExamLabel: "IELTS / GMAT",
    defaultExamTarget: "7.5 / 700+",
  },
  {
    id: "custom",
    label: "Custom — Any Degree or Exam",
    tagline: "Starts clean with your own degree metadata, grading scale, and chosen modules so you build every item from scratch.",
    defaultDegree: "",
    defaultGoal: "",
    defaultDurationYears: 3,
    defaultModules: {
      projects: true,
      research: false,
      papers: false,
      finalYear: false,
      studyAbroad: false,
      scholarships: false,
      ielts: false,
    },
    defaultExamLabel: "IELTS",
    defaultExamTarget: "7.0 – 7.5",
  },
];

export const ROUTE_MODULE_MAP: Partial<Record<RouteId, keyof OptionalModuleConfig>> = {
  projects: "projects",
  research: "research",
  papers: "papers",
  "final-year": "finalYear",
  "study-abroad": "studyAbroad",
  scholarships: "scholarships",
  ielts: "ielts",
};

export const DEFAULT_ENABLED_MODULES: OptionalModuleConfig = {
  projects: true,
  research: true,
  papers: true,
  finalYear: true,
  studyAbroad: true,
  scholarships: true,
  ielts: true,
};

export function parseEnabledModules(raw?: string | null): OptionalModuleConfig {
  if (!raw) return DEFAULT_ENABLED_MODULES;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return {
        projects: parsed.projects !== false,
        research: parsed.research !== false,
        papers: parsed.papers !== false,
        finalYear: parsed.finalYear !== false,
        studyAbroad: parsed.studyAbroad !== false,
        scholarships: parsed.scholarships !== false,
        ielts: parsed.ielts !== false,
      };
    }
  } catch {
    /* fallback */
  }
  return DEFAULT_ENABLED_MODULES;
}

function makeMonth(year: number, monthIndex0: number): string {
  const d = new Date(year, monthIndex0, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function generatePersonalizedWorkspace(input: OnboardingProfileInput): BioTrackData {
  const ts = nowIso();
  const base = { created_at: ts, updated_at: ts };
  const scaleJson = PRESET_SCALES[input.scaleKey]
    ? JSON.stringify(PRESET_SCALES[input.scaleKey].scale)
    : GRADING_SCALE_SEED;

  const settingsEntries: Array<[string, string]> = [
    ["onboarding_completed", "true"],
    ["track_preset", input.track],
    ["display_name", input.displayName.trim()],
    ["degree", input.degree.trim() || "My Degree"],
    ["programme", `${input.degree.trim() || "My Degree"} · ${input.startYear}–${input.graduationYear}`],
    ["university", input.university.trim() || "Your University"],
    ["location", input.location.trim() || "Your City, Country"],
    ["duration", `${Math.max(1, input.graduationYear - input.startYear)} years`],
    ["current_semester", String(Math.max(1, input.currentSemester))],
    ["academic_year", `Year ${Math.ceil(Math.max(1, input.currentSemester) / 2)}`],
    ["start_year", String(input.startYear)],
    ["graduation", String(input.graduationYear)],
    ["cgpa_target", input.cgpaTarget.trim() || "9.0"],
    ["ielts_target_range", input.englishTarget.trim() || "7.0 – 7.5"],
    ["ielts_target", (input.englishTarget.match(/\d+(\.\d+)?/)?.[0] || "7.5")],
    ["english_exam_label", input.englishTestLabel.trim() || "IELTS"],
    ["career_goal", input.primaryGoal.trim() || "Achieve top academic performance and reach my target career/study goal."],
    ["grading_scale", scaleJson],
    ["grading_scale_key", String(input.scaleKey)],
    ["enabled_modules", JSON.stringify(input.enabledModules)],
    ["primary_mission", input.primaryMission || "masters_abroad"],
    ["target_countries", JSON.stringify(input.targetCountries || [])],
    ["known_skills", JSON.stringify(input.knownSkills || [])],
    ["daily_study_hours", String(input.dailyStudyHours || 2)],
    ["preferred_focus_minutes", String(input.preferredFocusMinutes || 25)],
    ["funding_preference", input.fundingPreference || "fully_funded"],
  ];

  if (input.fundingPreference === "fully_funded") {
    settingsEntries.push([
      "funding_requirement",
      "A scholarship that covers tuition fees and living expenses. A tuition-fee waiver alone is not sufficient.",
    ]);
  } else if (input.fundingPreference === "tuition_ok") {
    settingsEntries.push([
      "funding_requirement",
      "Tuition waiver or partial scholarship acceptable; living expenses planned separately.",
    ]);
  }

  const normalizeSkill = (val: string) => val.trim().toLowerCase().replace(/\s+/g, " ");
  const applyKnownSkills = (list: Skill[]): Skill[] => {
    const knownSet = new Set((input.knownSkills || []).map(normalizeSkill).filter(Boolean));
    if (!knownSet.size) return list;
    return list.map((s) => {
      // Strict exact match so short skill names like "R" never falsely match unrelated skills.
      if (!knownSet.has(normalizeSkill(s.name))) return s;
      return { ...s, status: "in_progress" as const, progress: Math.max(s.progress, 50), level: "intermediate" as const };
    });
  };

  // Helper to append user-specified milestones evenly across startYear → graduationYear
  const appendCustomMilestones = (target: RoadmapTask[]) => {
    const customList = (input.customMilestones || []).map((m) => m.trim()).filter(Boolean);
    if (!customList.length) return target;
    const totalMonths = Math.max(1, (input.graduationYear - input.startYear) * 12);
    const added: RoadmapTask[] = customList.map((title, idx) => {
      const monthOffset = Math.round(((idx + 1) / (customList.length + 1)) * totalMonths);
      return {
        id: `rm_custom_ms_${idx + 1}`,
        title,
        month: makeMonth(input.startYear, monthOffset),
        week: null,
        track: "milestone",
        priority: "high",
        status: "todo",
        estimated_hours: 10,
        actual_hours: null,
        notes: "Added during setup wizard.",
        recurring: "none",
        custom: true,
        ...base,
      };
    });
    return [...target, ...added];
  };

  // For the flagship B.Sc. Biotechnology track, preserve ALL original BioTrack seed records verbatim!
  if (input.track === "biotech") {
    const bio = buildSeedData();
    const overrideMap = new Map(settingsEntries);
    const mergedSettings: AppSetting[] = [];
    const seen = new Set<string>();
    for (const s of bio.AppSetting) {
      seen.add(s.key);
      mergedSettings.push(overrideMap.has(s.key) ? { ...s, value: overrideMap.get(s.key)!, updated_at: ts } : s);
    }
    for (const [key, value] of settingsEntries) {
      if (!seen.has(key)) {
        mergedSettings.push({ id: `set_${key}`, key, value, ...base });
      }
    }
    return {
      ...bio,
      AppSetting: mergedSettings,
      Skill: applyKnownSkills(bio.Skill),
      RoadmapTask: appendCustomMilestones(bio.RoadmapTask),
    };
  }

  // Custom blank track: only settings + custom milestones + 2 sensible starter habits
  const AppSetting: AppSetting[] = settingsEntries.map(([key, value]) => ({
    id: `set_${key}`,
    key,
    value,
    ...base,
  }));

  if (input.track === "custom") {
    const empty = createEmptyData();
    return {
      ...empty,
      AppSetting,
      RoadmapTask: appendCustomMilestones([]),
      Habit: [
        { id: "hab_1", name: "90 minutes of deep study", streak: 0, target_per_week: 6, total_done: 0, last_done: null, history_dates: [], ...base },
        { id: "hab_2", name: "Review lecture notes", streak: 0, target_per_week: 5, total_done: 0, last_done: null, history_dates: [], ...base },
      ],
    };
  }

  const m0 = makeMonth(input.startYear, 7);
  const m1 = makeMonth(input.startYear, 8);
  const m2 = makeMonth(input.startYear, 9);
  const m3 = makeMonth(input.startYear, 10);
  const m4 = makeMonth(input.startYear, 11);
  const m5 = makeMonth(input.startYear + 1, 4);
  const mFinal = makeMonth(input.graduationYear, 3);

  let Subject: Subject[] = [];
  let RoadmapTask: RoadmapTask[] = [];
  let Skill: Skill[] = [];
  let Course: Course[] = [];
  let Project: Project[] = [];
  let ProjectTask: ProjectTask[] = [];
  let Internship: Internship[] = [];
  let Paper: Paper[] = [];
  let University: University[] = [];
  let Scholarship: Scholarship[] = [];
  let Habit: Habit[] = [];
  let Deadline: Deadline[] = [];

  if (input.track === "exam") {
    Subject = [
      { id: "sub_ex_1", name: "Core Subject Paper I", code: "EX-101", semester: 1, credits: 4, kind: "theory", max_internal: 0, max_external: 100, status: "ongoing", verification: "unverified", ...base },
      { id: "sub_ex_2", name: "Quantitative & Analytical Aptitude", code: "EX-102", semester: 1, credits: 3, kind: "theory", max_internal: 0, max_external: 100, status: "ongoing", verification: "unverified", ...base },
      { id: "sub_ex_3", name: "Full-Length Mock Analysis", code: "EX-103", semester: 1, credits: 3, kind: "theory", max_internal: 0, max_external: 100, status: "ongoing", verification: "unverified", ...base },
    ];
    RoadmapTask = [
      { id: "rm_ex_1", title: "Diagnostic baseline test & weak-topic audit", month: m0, week: 1, track: "assessment", priority: "high", status: "todo", estimated_hours: 4, custom: false, ...base },
      { id: "rm_ex_2", title: "Complete Phase 1 core concepts & short notes", month: m1, week: 4, track: "syllabus", priority: "high", status: "todo", estimated_hours: 18, custom: false, ...base },
      { id: "rm_ex_3", title: "Previous 10 years question paper sprint", month: m2, week: 8, track: "practice", priority: "high", status: "todo", estimated_hours: 15, custom: false, ...base },
      { id: "rm_ex_4", title: "Timed full-length mock series & error log", month: m3, week: 12, track: "mocks", priority: "high", status: "todo", estimated_hours: 14, custom: false, ...base },
      { id: "rm_ex_5", title: "Final rapid revision & formula sheet pass", month: mFinal, week: null, track: "milestone", priority: "high", status: "todo", estimated_hours: 12, custom: false, ...base },
    ];
    Skill = [
      { id: "skl_ex_1", name: "Core Theory & Recall", category: "Foundation", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 120, verification: "unverified", ...base },
      { id: "skl_ex_2", name: "Problem Solving Speed", category: "Practice", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 90, verification: "unverified", ...base },
      { id: "skl_ex_3", name: "Mock Test Accuracy", category: "Exam Craft", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 60, verification: "unverified", ...base },
    ];
    Habit = [
      { id: "hab_ex_1", name: "90 minutes deep revision", streak: 0, target_per_week: 6, total_done: 0, last_done: null, history_dates: [], ...base },
      { id: "hab_ex_2", name: "30 timed practice questions", streak: 0, target_per_week: 6, total_done: 0, last_done: null, history_dates: [], ...base },
      { id: "hab_ex_3", name: "Review error notebook", streak: 0, target_per_week: 5, total_done: 0, last_done: null, history_dates: [], ...base },
    ];
    Deadline = [
      { id: "dl_ex_1", title: "Target examination date", type: "exam", status: "open", priority: "high", notes: "Add official admit card & reporting time once announced.", ...base },
    ];
  } else if (input.track === "cs") {
    Subject = [
      { id: "sub_cs_1", name: "Data Structures & Algorithms", code: "CS-101", semester: input.currentSemester, credits: 4, kind: "theory_practical", max_internal: 30, max_external: 70, status: "ongoing", verification: "unverified", ...base },
      { id: "sub_cs_2", name: "Discrete Mathematics", code: "MA-102", semester: input.currentSemester, credits: 4, kind: "theory", max_internal: 30, max_external: 70, status: "ongoing", verification: "unverified", ...base },
      { id: "sub_cs_3", name: "Computer Organization", code: "CS-103", semester: input.currentSemester, credits: 3, kind: "theory", max_internal: 30, max_external: 70, status: "ongoing", verification: "unverified", ...base },
      { id: "sub_cs_4", name: "Programming Lab", code: "CS-104P", semester: input.currentSemester, credits: 2, kind: "practical", max_internal: 0, max_external: 100, status: "ongoing", verification: "unverified", ...base },
    ];
    RoadmapTask = [
      { id: "rm_cs_1", title: "Master Git, Linux terminal & development setup", month: m0, week: 1, track: "tooling", priority: "high", status: "todo", estimated_hours: 6, custom: false, ...base },
      { id: "rm_cs_2", title: "Core language fluency (Python / C++ / TypeScript)", month: m0, week: 2, track: "programming", priority: "high", status: "todo", estimated_hours: 10, custom: false, ...base },
      { id: "rm_cs_3", title: "Arrays, hashing, two pointers & recursion", month: m1, week: 5, track: "dsa", priority: "high", status: "todo", estimated_hours: 12, custom: false, ...base },
      { id: "rm_cs_4", title: "Build & deploy first full-stack web project", month: m2, week: 9, track: "projects", priority: "high", status: "todo", estimated_hours: 15, custom: false, ...base },
      { id: "rm_cs_5", title: "SQL, relational modeling & REST API design", month: m3, week: 13, track: "backend", priority: "medium", status: "todo", estimated_hours: 8, custom: false, ...base },
      { id: "rm_cs_6", title: "End-semester exam revision & past papers", month: m4, week: 17, track: "academic", priority: "high", status: "todo", estimated_hours: 15, custom: false, ...base },
      { id: "rm_cs_7", title: "Summer internship outreach — resume + 15 applications", month: m5, week: null, track: "career", priority: "high", status: "todo", estimated_hours: 10, custom: false, ...base },
      { id: "rm_cs_8", title: "Final-year capstone submission & graduation checkpoint", month: mFinal, week: null, track: "milestone", priority: "high", status: "todo", estimated_hours: 20, custom: false, ...base },
    ];
    Skill = [
      { id: "skl_cs_1", name: "Data Structures & Algorithms", category: "Core CS", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 150, verification: "unverified", ...base },
      { id: "skl_cs_2", name: "TypeScript & React", category: "Engineering", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 100, verification: "unverified", ...base },
      { id: "skl_cs_3", name: "Python & Backend APIs", category: "Engineering", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 80, verification: "unverified", ...base },
      { id: "skl_cs_4", name: "Databases & SQL", category: "Systems", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 50, verification: "unverified", ...base },
      { id: "skl_cs_5", name: "Git, Linux & Docker", category: "Tooling", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 40, verification: "unverified", ...base },
    ];
    Project = [
      { id: "prj_cs_1", name: "Personal Study & Career Platform", tagline: "Full-stack offline-first portfolio application", kind: "portfolio", status: "planned", verification: "unverified", languages: "TypeScript, React, Tailwind", publication_status: "none", ...base },
      { id: "prj_cs_2", name: "REST API & Auth Service", tagline: "Production backend with testing and docs", kind: "portfolio", status: "planned", verification: "unverified", languages: "Node.js / Python, PostgreSQL", publication_status: "none", ...base },
    ];
    ProjectTask = [
      { id: "ptk_cs_1", project_id: "prj_cs_1", title: "Design schema & responsive UI", type: "milestone", done: false, ...base },
      { id: "ptk_cs_2", project_id: "prj_cs_1", title: "Write README with screenshots & deploy link", type: "readme", done: false, ...base },
      { id: "ptk_cs_3", project_id: "prj_cs_2", title: "Add unit & integration tests", type: "testing", done: false, ...base },
    ];
    Internship = [
      { id: "int_cs_1", title: `Summer ${input.startYear + 1} software / research internship`, year: input.startYear + 1, status: "not_started", verification: "unverified", objectives: "Ship production code or contribute to an open-source research codebase.", ...base },
    ];
    Habit = [
      { id: "hab_cs_1", name: "Solve 2 DSA problems", streak: 0, target_per_week: 6, total_done: 0, last_done: null, history_dates: [], ...base },
      { id: "hab_cs_2", name: "Daily GitHub commit", streak: 0, target_per_week: 5, total_done: 0, last_done: null, history_dates: [], ...base },
      { id: "hab_cs_3", name: "90 minutes of deep work", streak: 0, target_per_week: 6, total_done: 0, last_done: null, history_dates: [], ...base },
    ];
    Deadline = [
      { id: "dl_cs_1", title: `Semester ${input.currentSemester} examinations`, type: "exam", status: "open", priority: "high", notes: "Update with official university timetable once published.", ...base },
    ];
  } else if (input.track === "lifescience") {
    Subject = [
      { id: "sub_ls_1", name: "Cell & Molecular Biology", code: "BIO-101", semester: input.currentSemester, credits: 4, kind: "theory_practical", max_internal: 30, max_external: 70, status: "ongoing", verification: "unverified", ...base },
      { id: "sub_ls_2", name: "Organic & Biochemistry", code: "CHM-102", semester: input.currentSemester, credits: 4, kind: "theory_practical", max_internal: 30, max_external: 70, status: "ongoing", verification: "unverified", ...base },
      { id: "sub_ls_3", name: "Human Physiology", code: "BIO-103", semester: input.currentSemester, credits: 3, kind: "theory", max_internal: 30, max_external: 70, status: "ongoing", verification: "unverified", ...base },
    ];
    RoadmapTask = [
      { id: "rm_ls_1", title: "Organize lecture notes & active-recall flashcards", month: m0, week: 1, track: "academic", priority: "high", status: "todo", estimated_hours: 6, custom: false, ...base },
      { id: "rm_ls_2", title: "Weekly laboratory protocol & record check", month: m1, week: 5, track: "lab", priority: "high", status: "todo", estimated_hours: 5, custom: false, ...base },
      { id: "rm_ls_3", title: "Read and summarize 4 peer-reviewed review papers", month: m2, week: 9, track: "research", priority: "medium", status: "todo", estimated_hours: 8, custom: false, ...base },
      { id: "rm_ls_4", title: "Semester exam revision & mock papers", month: m4, week: 17, track: "academic", priority: "high", status: "todo", estimated_hours: 15, custom: false, ...base },
      { id: "rm_ls_5", title: "Final-year research dissertation & entrance prep", month: mFinal, week: null, track: "milestone", priority: "high", status: "todo", estimated_hours: 20, custom: false, ...base },
    ];
    Skill = [
      { id: "skl_ls_1", name: "Experimental Lab Techniques", category: "Wet Lab", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 100, verification: "unverified", ...base },
      { id: "skl_ls_2", name: "Biostatistics & Excel/R", category: "Quantitative", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 60, verification: "unverified", ...base },
      { id: "skl_ls_3", name: "Scientific Literature Review", category: "Research", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 50, verification: "unverified", ...base },
    ];
    Internship = [
      { id: "int_ls_1", title: `Summer ${input.startYear + 1} research / clinical internship`, year: input.startYear + 1, status: "not_started", verification: "unverified", objectives: "Build hands-on laboratory or clinical exposure and secure a reference letter.", ...base },
    ];
    Habit = [
      { id: "hab_ls_1", name: "Active recall / flashcards", streak: 0, target_per_week: 6, total_done: 0, last_done: null, history_dates: [], ...base },
      { id: "hab_ls_2", name: "Read 1 journal article summary", streak: 0, target_per_week: 4, total_done: 0, last_done: null, history_dates: [], ...base },
    ];
    Deadline = [
      { id: "dl_ls_1", title: `Semester ${input.currentSemester} theory & practical exams`, type: "exam", status: "open", priority: "high", notes: "Update dates once announced.", ...base },
    ];
  } else if (input.track === "commerce") {
    Subject = [
      { id: "sub_cm_1", name: "Financial Accounting", code: "COM-101", semester: input.currentSemester, credits: 4, kind: "theory", max_internal: 30, max_external: 70, status: "ongoing", verification: "unverified", ...base },
      { id: "sub_cm_2", name: "Microeconomics", code: "ECO-102", semester: input.currentSemester, credits: 4, kind: "theory", max_internal: 30, max_external: 70, status: "ongoing", verification: "unverified", ...base },
      { id: "sub_cm_3", name: "Business Statistics", code: "STA-103", semester: input.currentSemester, credits: 3, kind: "theory", max_internal: 30, max_external: 70, status: "ongoing", verification: "unverified", ...base },
    ];
    RoadmapTask = [
      { id: "rm_cm_1", title: "Master Excel modeling & pivot tables", month: m0, week: 1, track: "analytics", priority: "high", status: "todo", estimated_hours: 8, custom: false, ...base },
      { id: "rm_cm_2", title: "Analyze 2 annual financial reports as case studies", month: m2, week: 9, track: "finance", priority: "medium", status: "todo", estimated_hours: 8, custom: false, ...base },
      { id: "rm_cm_3", title: "Prepare CV & apply for summer analyst internships", month: m5, week: null, track: "career", priority: "high", status: "todo", estimated_hours: 10, custom: false, ...base },
      { id: "rm_cm_4", title: "Graduation & postgraduate applications checkpoint", month: mFinal, week: null, track: "milestone", priority: "high", status: "todo", estimated_hours: 15, custom: false, ...base },
    ];
    Skill = [
      { id: "skl_cm_1", name: "Excel & Financial Modeling", category: "Analytics", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 80, verification: "unverified", ...base },
      { id: "skl_cm_2", name: "SQL & Data Visualisation", category: "Analytics", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 50, verification: "unverified", ...base },
      { id: "skl_cm_3", name: "Business Communication", category: "Communication", status: "not_started", level: "beginner", progress: 0, hours: 0, target_hours: 40, verification: "unverified", ...base },
    ];
    Project = [
      { id: "prj_cm_1", name: "Equity / Case-Study Research Deck", tagline: "Independent valuation or market analysis report", kind: "portfolio", status: "planned", verification: "unverified", languages: "Excel, PowerPoint, SQL", publication_status: "none", ...base },
    ];
    Internship = [
      { id: "int_cm_1", title: `Summer ${input.startYear + 1} industry internship`, year: input.startYear + 1, status: "not_started", verification: "unverified", objectives: "Apply coursework to live financial, consulting, or operations projects.", ...base },
    ];
    Habit = [
      { id: "hab_cm_1", name: "Read business / economics news", streak: 0, target_per_week: 6, total_done: 0, last_done: null, history_dates: [], ...base },
      { id: "hab_cm_2", name: "Practice quantitative drills", streak: 0, target_per_week: 5, total_done: 0, last_done: null, history_dates: [], ...base },
    ];
    Deadline = [
      { id: "dl_cm_1", title: `Semester ${input.currentSemester} examinations`, type: "exam", status: "open", priority: "high", notes: "Add official timetable once published.", ...base },
    ];
  }

  return {
    AppSetting,
    Subject,
    Deadline,
    RoadmapTask: appendCustomMilestones(RoadmapTask),
    Skill: applyKnownSkills(Skill),
    Course,
    Project,
    ProjectTask,
    Internship,
    ResearchContact: [],
    ResearchLog: [],
    Paper,
    University,
    Scholarship,
    IeltsRecord: [],
    StudySession: [],
    Habit,
    Document: [],
  };
}
