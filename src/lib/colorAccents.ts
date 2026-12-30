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
  { key: "teal", dot: "#14b8a6", text: "#2dd4bf", bg: "rgba(20, 184, 166, 0.11)", border: "rgba(20, 184, 166, 0.28)" },
  { key: "sky", dot: "#38bdf8", text: "#38bdf8", bg: "rgba(56, 189, 248, 0.11)", border: "rgba(56, 189, 248, 0.28)" },
  { key: "amber", dot: "#f59e0b", text: "#f59e0b", bg: "rgba(245, 158, 11, 0.11)", border: "rgba(245, 158, 11, 0.28)" },
  { key: "indigo", dot: "#818cf8", text: "#818cf8", bg: "rgba(129, 140, 248, 0.11)", border: "rgba(129, 140, 248, 0.28)" },
  { key: "rose", dot: "#fb7185", text: "#fb7185", bg: "rgba(251, 113, 133, 0.11)", border: "rgba(251, 113, 133, 0.28)" },
  { key: "emerald", dot: "#34d399", text: "#34d399", bg: "rgba(52, 211, 153, 0.11)", border: "rgba(52, 211, 153, 0.28)" },
  { key: "violet", dot: "#a78bfa", text: "#a78bfa", bg: "rgba(167, 139, 250, 0.11)", border: "rgba(167, 139, 250, 0.28)" },
  { key: "slate", dot: "#94a3b8", text: "#94a3b8", bg: "rgba(148, 163, 184, 0.12)", border: "rgba(148, 163, 184, 0.26)" },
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
