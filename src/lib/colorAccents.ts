/**
 * Subtle, consistent archival color accents for subjects and tracks.
 * Calm, muted hues designed for both #0B0F14 dark and #F6F4EF Paper light modes.
 */

export interface AccentToken {
  key: string;
  dot: string;
  text: string;
  bg: string;
  border: string;
}

const PALETTE: AccentToken[] = [
  { key: "teal", dot: "#059669", text: "var(--trk-teal)", bg: "rgba(16, 185, 129, 0.12)", border: "rgba(16, 185, 129, 0.28)" },
  { key: "sky", dot: "#2563eb", text: "var(--trk-sky)", bg: "rgba(37, 99, 235, 0.1)", border: "rgba(37, 99, 235, 0.24)" },
  { key: "amber", dot: "#e5a92a", text: "var(--trk-amber)", bg: "rgba(229, 169, 42, 0.14)", border: "rgba(229, 169, 42, 0.32)" },
  { key: "indigo", dot: "#4f46e5", text: "var(--trk-indigo)", bg: "rgba(79, 70, 229, 0.1)", border: "rgba(79, 70, 229, 0.24)" },
  { key: "rose", dot: "#e11d48", text: "var(--trk-rose)", bg: "rgba(225, 29, 72, 0.1)", border: "rgba(225, 29, 72, 0.24)" },
  { key: "emerald", dot: "#10b981", text: "var(--trk-emerald)", bg: "rgba(16, 185, 129, 0.11)", border: "rgba(16, 185, 129, 0.28)" },
  { key: "violet", dot: "#7c3aed", text: "var(--trk-violet)", bg: "rgba(124, 58, 237, 0.1)", border: "rgba(124, 58, 237, 0.24)" },
  { key: "slate", dot: "#64748b", text: "var(--trk-slate)", bg: "rgba(100, 116, 139, 0.11)", border: "rgba(100, 116, 139, 0.24)" },
];

const KNOWN_TRACK_INDEX: Record<string, number> = {
  python: 1,
  r: 3,
  statistics: 2,
  mathematics: 6,
  linux: 7,
  tooling: 7,
  bioinformatics: 0,
  genomics: 5,
  transcriptomics: 0,
  "machine-learning": 3,
  structural: 6,
  academic: 2,
  projects: 5,
  research: 1,
  career: 4,
  ielts: 4,
  milestone: 2,
  review: 7,
};

export function accentFor(label?: string | null): AccentToken {
  const key = (label || "").trim().toLowerCase();
  if (!key) return PALETTE[7];
  if (key in KNOWN_TRACK_INDEX) return PALETTE[KNOWN_TRACK_INDEX[key]];
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export function normalizeTaskProgress(task: { status: string; progress?: number | null }): number {
  if (task.status === "done") return 100;
  if (typeof task.progress === "number" && Number.isFinite(task.progress)) {
    return Math.max(0, Math.min(100, Math.round(task.progress)));
  }
  return task.status === "in_progress" ? 50 : 0;
}

export function statusFromProgress(progress: number): "todo" | "in_progress" | "done" {
  if (progress >= 100) return "done";
  if (progress > 0) return "in_progress";
  return "todo";
}
