import { z } from "zod";
import type { BioTrackData, EntityName } from "@/types/biotrack";
import { ENTITY_NAMES } from "@/lib/db";
import { createEmptyData } from "@/lib/seed";
import { scanBackup } from "@/lib/progress";
import { createId, nowIso } from "@/lib/utils";

const optStr = z.preprocess(
  (v) => (v === null || v === undefined ? null : typeof v === "string" ? v : String(v)),
  z.string().nullable().optional(),
);

const reqStr = z.preprocess(
  (v) => (typeof v === "string" ? v.trim() : v === null || v === undefined ? "" : String(v).trim()),
  z.string().min(1, "Required string field is empty"),
);

const optNum = z.preprocess((v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : v;
}, z.number().finite().nullable().optional());

const numWithDefault = (fallback: number) =>
  z.preprocess((v) => {
    if (v === null || v === undefined || v === "") return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : v;
  }, z.number().finite().default(fallback));

const boolWithDefault = (fallback: boolean) =>
  z.preprocess((v) => (v === null || v === undefined ? fallback : v), z.boolean().default(fallback));

const enumWithDefault = <T extends readonly [string, ...string[]]>(values: T, fallback: T[number]) =>
  z.preprocess(
    (v) => (typeof v === "string" && (values as readonly string[]).includes(v) ? v : fallback),
    z.enum(values),
  );

const verificationEnum = enumWithDefault(["unverified", "awaiting_verification", "verified"] as const, "unverified");

const baseFields = {
  id: optStr,
  created_at: optStr,
  updated_at: optStr,
};

const ENTITY_SCHEMAS: Record<EntityName, z.ZodType<Record<string, unknown>>> = {
  AppSetting: z.object({
    ...baseFields,
    key: reqStr,
    value: z.preprocess((v) => (v === null || v === undefined ? "" : typeof v === "string" ? v : JSON.stringify(v)), z.string()),
  }),
  Subject: z.object({
    ...baseFields,
    name: reqStr,
    code: optStr,
    semester: numWithDefault(1),
    credits: numWithDefault(4),
    kind: enumWithDefault(["theory", "practical", "theory_practical"] as const, "theory_practical"),
    internal_marks: optNum,
    external_marks: optNum,
    max_internal: numWithDefault(30),
    max_external: numWithDefault(70),
    attendance_attended: optNum,
    attendance_held: optNum,
    exam_date: optStr,
    improvement_attempt: boolWithDefault(false),
    previous_grade: optStr,
    status: enumWithDefault(["upcoming", "ongoing", "completed", "backlog"] as const, "upcoming"),
    verification: verificationEnum,
    notes: optStr,
  }),
  Deadline: z.object({
    ...baseFields,
    title: reqStr,
    type: enumWithDefault(["assignment", "lab", "exam", "application", "other"] as const, "other"),
    subject: optStr,
    due_date: optStr,
    status: enumWithDefault(["open", "done"] as const, "open"),
    priority: enumWithDefault(["high", "medium", "low"] as const, "medium"),
    notes: optStr,
  }),
  RoadmapTask: z.object({
    ...baseFields,
    title: reqStr,
    month: z.preprocess(
      (v) => (typeof v === "string" && /^\d{4}-\d{2}$/.test(v.trim()) ? v.trim() : v),
      z.string().regex(/^\d{4}-\d{2}$/, "month must match YYYY-MM"),
    ),
    week: optNum,
    track: z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim() : "general"), z.string()),
    priority: enumWithDefault(["high", "medium", "low"] as const, "medium"),
    status: enumWithDefault(["todo", "in_progress", "done"] as const, "todo"),
    progress: optNum,
    estimated_hours: numWithDefault(0),
    actual_hours: optNum,
    notes: optStr,
    resource_url: optStr,
    due_date: optStr,
    revision_date: optStr,
    recurring: enumWithDefault(["none", "weekly", "monthly"] as const, "none"),
    custom: boolWithDefault(false),
  }),
  Skill: z.object({
    ...baseFields,
    name: reqStr,
    category: z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim() : "General"), z.string()),
    status: enumWithDefault(["not_started", "in_progress", "completed"] as const, "not_started"),
    level: enumWithDefault(["beginner", "intermediate", "advanced"] as const, "beginner"),
    progress: numWithDefault(0),
    hours: numWithDefault(0),
    target_hours: numWithDefault(40),
    practice_exercises: optNum,
    quiz_score: optNum,
    revision_date: optStr,
    verification: verificationEnum,
    notes: optStr,
  }),
  Course: z.object({
    ...baseFields,
    title: reqStr,
    provider: z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim() : "Self-study"), z.string()),
    url: optStr,
    skill: optStr,
    status: enumWithDefault(["planned", "in_progress", "completed"] as const, "planned"),
    verification: verificationEnum,
    progress: numWithDefault(0),
    hours: numWithDefault(0),
    certificate_url: optStr,
    completed_on: optStr,
    notes: optStr,
  }),
  Project: z.object({
    ...baseFields,
    name: reqStr,
    tagline: optStr,
    kind: enumWithDefault(["portfolio", "final_year"] as const, "portfolio"),
    status: enumWithDefault(["planned", "in_progress", "blocked", "completed"] as const, "planned"),
    verification: verificationEnum,
    description: optStr,
    repo_url: optStr,
    languages: optStr,
    dataset_source: optStr,
    research_question: optStr,
    results_notes: optStr,
    readme_notes: optStr,
    testing_notes: optStr,
    publication_status: enumWithDefault(["none", "draft", "submitted", "published"] as const, "none"),
    proposal: optStr,
    objectives: optStr,
    literature_review: optStr,
    methodology: optStr,
    chapters: optStr,
    supervisor: optStr,
    supervisor_email: optStr,
    citations: optStr,
    presentation_notes: optStr,
    viva_notes: optStr,
    viva_date: optStr,
    submission_deadline: optStr,
    github_stars: optNum,
    github_forks: optNum,
    github_language: optStr,
    github_updated_at: optStr,
    github_open_issues: optNum,
  }),
  ProjectTask: z.object({
    ...baseFields,
    project_id: reqStr,
    title: reqStr,
    type: enumWithDefault(["milestone", "task", "readme", "testing", "docs"] as const, "task"),
    done: boolWithDefault(false),
    due_date: optStr,
    notes: optStr,
  }),
  Internship: z.object({
    ...baseFields,
    title: reqStr,
    year: numWithDefault(2027),
    organization: optStr,
    country: optStr,
    status: enumWithDefault(
      ["not_started", "goal", "researching", "applied", "interview", "offer", "completed"] as const,
      "not_started",
    ),
    verification: verificationEnum,
    supervisor: optStr,
    start_date: optStr,
    end_date: optStr,
    stipend: optStr,
    duration: optStr,
    objectives: optStr,
    certificate_url: optStr,
    recommendation_url: optStr,
    notes: optStr,
  }),
  ResearchContact: z.object({
    ...baseFields,
    name: reqStr,
    kind: enumWithDefault(["professor", "lab", "institution"] as const, "professor"),
    institution: optStr,
    country: optStr,
    research_interests: optStr,
    lab_url: optStr,
    email: optStr,
    deadline: optStr,
    status: enumWithDefault(["researching", "contacted", "replied", "interview", "offer", "rejected"] as const, "researching"),
    follow_up: optStr,
    interview_date: optStr,
    stipend: optStr,
    duration: optStr,
    objectives: optStr,
    cv_url: optStr,
    cover_letter_url: optStr,
    notes: optStr,
  }),
  ResearchLog: z.object({
    ...baseFields,
    internship_id: reqStr,
    date: reqStr,
    hours: numWithDefault(0),
    entry: reqStr,
  }),
  Paper: z.object({
    ...baseFields,
    title: reqStr,
    authors: optStr,
    journal: optStr,
    year: optNum,
    doi: optStr,
    url: optStr,
    area: optStr,
    abstract: optStr,
    summary: optStr,
    methodology: optStr,
    findings: optStr,
    gap_notes: optStr,
    status: enumWithDefault(["to_read", "reading", "read", "summarised"] as const, "to_read"),
    tags: optStr,
    citation: optStr,
    final_year_ref: boolWithDefault(false),
  }),
  University: z.object({
    ...baseFields,
    name: reqStr,
    country: reqStr,
    programme: reqStr,
    duration: optStr,
    language: optStr,
    tuition: optStr,
    living_cost: optStr,
    deadline: optStr,
    url: optStr,
    eligibility: optStr,
    credits_required: optStr,
    math_requirement: optStr,
    cs_requirement: optStr,
    ielts_requirement: optStr,
    status: enumWithDefault(["researching", "preparing", "submitted", "interview", "admitted", "rejected"] as const, "researching"),
    verified: boolWithDefault(false),
    notes: optStr,
  }),
  Scholarship: z.object({
    ...baseFields,
    name: reqStr,
    provider: optStr,
    country: optStr,
    funding_type: enumWithDefault(["fully_funded", "tuition_only", "partial"] as const, "partial"),
    eligibility: optStr,
    nationality: optStr,
    tuition_coverage: optStr,
    monthly_allowance: optNum,
    travel_funding: optStr,
    window_open: optStr,
    window_close: optStr,
    documents: optStr,
    recommendation_letters: optStr,
    sop_notes: optStr,
    status: enumWithDefault(["researching", "preparing", "submitted", "interview", "awarded", "rejected"] as const, "researching"),
    verification: verificationEnum,
    interview_date: optStr,
    result_date: optStr,
    url: optStr,
    notes: optStr,
  }),
  IeltsRecord: z.object({
    ...baseFields,
    kind: enumWithDefault(["practice", "mock", "real_test"] as const, "practice"),
    date: reqStr,
    listening: optNum,
    reading: optNum,
    writing_task1: optNum,
    writing_task2: optNum,
    writing: optNum,
    speaking: optNum,
    vocabulary_notes: optStr,
    target: optNum,
    verification: verificationEnum,
    notes: optStr,
  }),
  StudySession: z.object({
    ...baseFields,
    minutes: z.preprocess((v) => Number(v), z.number().finite().positive("minutes must be > 0")),
    focus: z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim() : "Focus session"), z.string()),
    kind: enumWithDefault(["pomodoro", "deep_work", "manual"] as const, "manual"),
    date: reqStr,
    notes: optStr,
  }),
  Habit: z.object({
    ...baseFields,
    name: reqStr,
    streak: numWithDefault(0),
    target_per_week: numWithDefault(5),
    last_done: optStr,
    total_done: numWithDefault(0),
    history_dates: z.preprocess(
      (v) => (Array.isArray(v) ? v.filter((d): d is string => typeof d === "string") : []),
      z.array(z.string()).default([]),
    ),
  }),
  Document: z.object({
    ...baseFields,
    title: reqStr,
    category: enumWithDefault(
      [
        "marksheet",
        "transcript",
        "bonafide",
        "certificate",
        "cv",
        "sop",
        "recommendation",
        "ielts",
        "passport",
        "report",
        "application",
        "other",
      ] as const,
      "other",
    ),
    file_name: optStr,
    file_size: optNum,
    mime_type: optStr,
    has_blob: boolWithDefault(false),
    file_uri: optStr,
    issued_on: optStr,
    notes: optStr,
    verification: verificationEnum,
  }),
};

export interface BackupValidationError {
  entity: string;
  index: number;
  message: string;
}

export interface BackupValidationResult {
  ok: boolean;
  schemaVersion: number;
  format: "biotrack-v2" | "flat-entity-map" | "invalid";
  data: BioTrackData;
  validCount: number;
  rejectedCount: number;
  errors: BackupValidationError[];
  flagged: Array<{ name: string; count: number }>;
  unknownKeys: string[];
}

export function validateBackupPayload(parsed: unknown): BackupValidationResult {
  const empty = createEmptyData();
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      schemaVersion: 0,
      format: "invalid",
      data: empty,
      validCount: 0,
      rejectedCount: 0,
      errors: [{ entity: "root", index: -1, message: "Backup file must be a JSON object." }],
      flagged: [],
      unknownKeys: [],
    };
  }

  const root = parsed as Record<string, unknown>;
  const rawVer = root.schemaVersion ?? root.schema_version;
  const schemaVersion = typeof rawVer === "number" && Number.isFinite(rawVer) ? rawVer : 1;
  const isV2 = root.data && typeof root.data === "object" && !Array.isArray(root.data);
  const candidate = (isV2 ? root.data : root) as Record<string, unknown>;
  const entitySet = new Set<string>(ENTITY_NAMES);
  const unknownKeys = Object.keys(candidate).filter((k) => !entitySet.has(k));

  const cleaned = createEmptyData();
  const errors: BackupValidationError[] = [];
  let validCount = 0;
  let rejectedCount = 0;
  const ts = nowIso();

  for (const entity of ENTITY_NAMES) {
    const rawList = candidate[entity];
    if (rawList === undefined || rawList === null) continue;
    if (!Array.isArray(rawList)) {
      errors.push({ entity, index: -1, message: `Expected an array for ${entity}.` });
      continue;
    }

    const schema = ENTITY_SCHEMAS[entity];
    rawList.forEach((entry, idx) => {
      const result = schema.safeParse(entry);
      if (!result.success) {
        rejectedCount += 1;
        const firstIssue = result.error.issues[0];
        const path = firstIssue?.path?.length ? firstIssue.path.join(".") : "record";
        errors.push({
          entity,
          index: idx,
          message: `${path}: ${firstIssue?.message || "invalid field"}`,
        });
        return;
      }

      const rec = result.data;
      const normalized = {
        ...rec,
        id:
          entity === "AppSetting" && typeof rec.key === "string"
            ? `set_${rec.key}`
            : typeof rec.id === "string" && rec.id.trim()
              ? rec.id.trim()
              : createId(entity.slice(0, 3).toLowerCase()),
        created_at: typeof rec.created_at === "string" && rec.created_at ? rec.created_at : ts,
        updated_at: typeof rec.updated_at === "string" && rec.updated_at ? rec.updated_at : ts,
      };
      (cleaned[entity] as unknown[]).push(normalized);
      validCount += 1;
    });
  }

  // Deduplicate AppSetting entries by key (keep latest updated_at)
  if (cleaned.AppSetting.length > 0) {
    const byKey = new Map<string, BioTrackData["AppSetting"][number]>();
    for (const s of cleaned.AppSetting) {
      const prev = byKey.get(s.key);
      if (!prev || new Date(s.updated_at || 0).getTime() >= new Date(prev.updated_at || 0).getTime()) {
        byKey.set(s.key, s);
      }
    }
    cleaned.AppSetting = Array.from(byKey.values());
  }

  return {
    ok: validCount > 0,
    schemaVersion,
    format: isV2 ? "biotrack-v2" : "flat-entity-map",
    data: cleaned,
    validCount,
    rejectedCount,
    errors,
    flagged: scanBackup(cleaned as unknown as Record<string, unknown>),
    unknownKeys,
  };
}
