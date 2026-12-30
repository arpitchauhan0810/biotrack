import { z } from "zod";
import { PRESET_SCALES } from "@/lib/academics";
import { TRACK_PRESETS, type OptionalModuleConfig, type TrackPresetId } from "@/lib/templates";
import type { BioTrackData } from "@/types/biotrack";

/**
 * Shareable Read-Only Blueprint URL-hash link (#/blueprint/<base64url>) & JSON template codec.
 * Safe default: excludes personal progress, journal entries, scores, emails, Vault blobs, and notes
 * unless the sharer explicitly opts in.
 */

export const SHARE_SCHEMA_VERSION = 2;

export const shareablePresetSchema = z.object({
  schemaVersion: z.number().int().min(1).default(SHARE_SCHEMA_VERSION),
  kind: z.literal("biotrack-preset").default("biotrack-preset"),
  track: z.enum(["biotech", "cs", "exam", "lifescience", "commerce", "custom"]).default("custom"),
  degree: z.string().trim().max(160).default(""),
  startYear: z.number().int().min(2015).max(2045).default(2026),
  graduationYear: z.number().int().min(2016).max(2050).default(2029),
  currentSemester: z.number().int().min(1).max(12).default(1),
  primaryGoal: z.string().trim().max(600).default(""),
  cgpaTarget: z.string().trim().max(20).default("9.0"),
  scaleKey: z.enum(["indian_10", "indian_4_letter", "percent_100"]).default("indian_10"),
  englishTestLabel: z.string().trim().max(40).default("IELTS"),
  englishTarget: z.string().trim().max(40).default("7.0 – 7.5"),
  enabledModules: z.object({
    projects: z.boolean().default(true),
    research: z.boolean().default(true),
    papers: z.boolean().default(true),
    finalYear: z.boolean().default(true),
    studyAbroad: z.boolean().default(true),
    scholarships: z.boolean().default(true),
    ielts: z.boolean().default(true),
  }),
  milestones: z.array(z.string().trim().min(1).max(160)).max(24).default([]),
  includeProgress: z.boolean().optional(),
  includeNotes: z.boolean().optional(),
  progressSummary: z
    .object({
      roadmapDone: z.number().int().min(0).default(0),
      roadmapTotal: z.number().int().min(0).default(0),
      studyHours: z.number().min(0).default(0),
    })
    .optional(),
  sharedNote: z.string().trim().max(400).optional(),
});

export type ShareablePreset = z.infer<typeof shareablePresetSchema>;

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((encoded.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Generates a read-only URL-hash blueprint link (#/blueprint/<base64url>).
 * Compatible with static hosting (GitHub Pages, Vercel, Netlify, offline hash routing).
 */
export function encodeBlueprintHashUrl(preset: ShareablePreset, baseHref?: string): string {
  const clean = shareablePresetSchema.parse(preset);
  const encoded = toBase64Url(JSON.stringify(clean));
  const base =
    baseHref || (typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}` : "./");
  const normalizedBase = base.split("#")[0].split("?")[0];
  return `${normalizedBase}#/blueprint/${encoded}`;
}

export function encodePresetToUrl(preset: ShareablePreset, baseHref?: string): string {
  return encodeBlueprintHashUrl(preset, baseHref);
}

export function decodePresetParam(encoded: string | null | undefined): ShareablePreset | null {
  if (!encoded || encoded.length > 10240) return null;
  try {
    const raw = JSON.parse(fromBase64Url(encoded));
    const parsed = shareablePresetSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function readPresetFromLocation(): ShareablePreset | null {
  if (typeof window === "undefined") return null;
  // Prefer read-only hash blueprint format: #/blueprint/<payload>
  const hashMatch = window.location.hash.match(/^#\/blueprint\/([^?&#]+)/);
  if (hashMatch?.[1]) {
    return decodePresetParam(hashMatch[1]);
  }
  // Backward compatibility for ?preset=<payload>
  const searchParams = new URLSearchParams(window.location.search);
  return decodePresetParam(searchParams.get("preset"));
}

export function isBlueprintHashRoute(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.hash.startsWith("#/blueprint/");
}

export function clearPresetFromLocation(): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  let changed = false;
  if (url.searchParams.has("preset")) {
    url.searchParams.delete("preset");
    changed = true;
  }
  if (url.hash.startsWith("#/blueprint/")) {
    url.hash = "#/dashboard";
    changed = true;
  }
  if (changed) {
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }
}

export function buildPresetFromSettings(
  getSetting: (key: string, fallback?: string) => string,
  enabledModules: OptionalModuleConfig,
  options?: {
    customMilestones?: string[];
    includeProgress?: boolean;
    includeNotes?: boolean;
    data?: BioTrackData;
    sharedNote?: string;
  },
): ShareablePreset {
  const trackRaw = getSetting("track_preset", "biotech") as TrackPresetId;
  const track = TRACK_PRESETS.some((t) => t.id === trackRaw) ? trackRaw : "custom";
  const rawScale = getSetting("grading_scale_key", "indian_10");
  const scaleKey = rawScale in PRESET_SCALES ? (rawScale as ShareablePreset["scaleKey"]) : "indian_10";

  const derivedMilestones =
    options?.customMilestones && options.customMilestones.length > 0
      ? options.customMilestones
      : (options?.data?.RoadmapTask || [])
          .filter((t) => t.track === "milestone" || t.custom)
          .slice(0, 12)
          .map((t) => t.title);

  const includeProgress = Boolean(options?.includeProgress);
  const includeNotes = Boolean(options?.includeNotes);

  return {
    schemaVersion: SHARE_SCHEMA_VERSION,
    kind: "biotrack-preset",
    track,
    degree: getSetting("degree", "My Degree"),
    startYear: Number(getSetting("start_year", "2026")) || 2026,
    graduationYear: Number(getSetting("graduation", "2029")) || 2029,
    currentSemester: Number(getSetting("current_semester", "1")) || 1,
    primaryGoal: getSetting("career_goal", ""),
    cgpaTarget: getSetting("cgpa_target", "9.0"),
    scaleKey,
    englishTestLabel: getSetting("english_exam_label", "IELTS"),
    englishTarget: getSetting("ielts_target_range", "7.0 – 7.5"),
    enabledModules: { ...enabledModules },
    milestones: derivedMilestones.filter((m) => m.trim().length > 0).slice(0, 24),
    includeProgress,
    includeNotes,
    progressSummary:
      includeProgress && options?.data
        ? {
            roadmapDone: options.data.RoadmapTask.filter((t) => t.status === "done").length,
            roadmapTotal: options.data.RoadmapTask.length,
            studyHours: Math.round(
              options.data.StudySession.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0) / 60,
            ),
          }
        : undefined,
    sharedNote: includeNotes && options?.sharedNote?.trim() ? options.sharedNote.trim().slice(0, 400) : undefined,
  };
}
