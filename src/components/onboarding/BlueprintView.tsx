import React, { useState } from "react";
import { Copy, Sparkles, X, ShieldCheck, Calendar, Target, Layers } from "lucide-react";
import { TRACK_PRESETS, generatePersonalizedWorkspace } from "@/lib/templates";
import { clearPresetFromLocation, type ShareablePreset } from "@/lib/sharePreset";
import { replaceAllData } from "@/lib/db";
import { useBioTrack } from "@/lib/store";

const MODULE_LABELS: Array<[keyof ShareablePreset["enabledModules"], string]> = [
  ["projects", "Project Portfolio"],
  ["research", "Internships & CRM"],
  ["papers", "Paper Library"],
  ["finalYear", "Final-Year Thesis"],
  ["studyAbroad", "Study Abroad"],
  ["scholarships", "Scholarships"],
  ["ielts", "IELTS / Exam Prep"],
];

export function BlueprintView({
  preset,
  hasExistingData,
  onClose,
}: {
  preset: ShareablePreset;
  hasExistingData: boolean;
  onClose: () => void;
}) {
  const { refreshFromDb, notify, setRoute } = useBioTrack();
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [busy, setBusy] = useState(false);

  const trackLabel = TRACK_PRESETS.find((t) => t.id === preset.track)?.label || preset.track;
  const activeModules = MODULE_LABELS.filter(([k]) => preset.enabledModules[k]).map(([, label]) => label);

  const cloneWorkspace = async () => {
    setBusy(true);
    try {
      const ws = generatePersonalizedWorkspace({
        displayName: "",
        track: preset.track,
        degree: preset.degree,
        university: "",
        location: "",
        startYear: preset.startYear,
        graduationYear: preset.graduationYear,
        currentSemester: preset.currentSemester,
        totalSemesters: Math.max(2, (preset.graduationYear - preset.startYear) * 2),
        primaryGoal: preset.primaryGoal,
        cgpaTarget: preset.cgpaTarget,
        scaleKey: preset.scaleKey,
        englishTestLabel: preset.englishTestLabel,
        englishTarget: preset.englishTarget,
        enabledModules: preset.enabledModules,
        customMilestones: preset.milestones,
      });
      await replaceAllData(ws, true);
      clearPresetFromLocation();
      await refreshFromDb();
      setRoute("dashboard");
      notify("Blueprint cloned into your private local workspace!");
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not clone blueprint.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-4 py-8">
      <div className="panel overflow-hidden bt-enter">
        <div className="border-b border-border bg-secondary px-6 py-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-accent px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-primary">
                <ShieldCheck className="h-3 w-3" /> Read-Only Blueprint · v{preset.schemaVersion}
              </span>
              <h1 className="mt-2.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {preset.degree || trackLabel}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Track: {trackLabel} · Your local data is completely untouched until you click Clone.
              </p>
            </div>
            <button
              type="button"
              className="btn-icon h-11 w-11 min-h-[44px] min-w-[44px]"
              aria-label="Close blueprint preview"
              onClick={() => {
                clearPresetFromLocation();
                onClose();
              }}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="panel-subtle p-3.5">
              <p className="label-mono flex items-center gap-1"><Calendar className="h-3 w-3" /> Timeline</p>
              <p className="stat-num mt-1 text-sm font-semibold text-foreground">
                {preset.startYear}–{preset.graduationYear} · Sem {preset.currentSemester}
              </p>
            </div>
            <div className="panel-subtle p-3.5">
              <p className="label-mono flex items-center gap-1"><Target className="h-3 w-3" /> Targets</p>
              <p className="stat-num mt-1 text-sm font-semibold text-foreground">
                {preset.cgpaTarget} CGPA · {preset.englishTestLabel} {preset.englishTarget}
              </p>
            </div>
            <div className="panel-subtle p-3.5">
              <p className="label-mono flex items-center gap-1"><Layers className="h-3 w-3" /> Modules</p>
              <p className="stat-num mt-1 text-sm font-semibold text-foreground">
                {activeModules.length} optional enabled
              </p>
            </div>
          </div>

          {preset.primaryGoal && (
            <div className="panel-subtle p-4">
              <p className="label-mono mb-1">Primary Goal</p>
              <p className="text-sm text-foreground">{preset.primaryGoal}</p>
            </div>
          )}

          {preset.progressSummary && (
            <div className="panel-subtle flex flex-wrap gap-4 p-4 text-xs">
              <span className="label-mono text-primary">Shared Progress Snapshot</span>
              <span className="stat-num text-foreground">
                {preset.progressSummary.roadmapDone}/{preset.progressSummary.roadmapTotal} tasks completed
              </span>
              <span className="stat-num text-foreground">{preset.progressSummary.studyHours}h study logged</span>
            </div>
          )}

          {preset.sharedNote && (
            <div className="panel-subtle p-4 text-xs">
              <p className="label-mono mb-1">Shared Note</p>
              <p className="text-muted-foreground">{preset.sharedNote}</p>
            </div>
          )}

          <div>
            <p className="label-mono mb-2">Included Modules</p>
            <div className="flex flex-wrap gap-1.5">
              {activeModules.map((label) => (
                <span key={label} className="rounded-full border border-border bg-secondary px-2.5 py-1 text-xs text-foreground">
                  {label}
                </span>
              ))}
            </div>
          </div>

          {preset.milestones.length > 0 && (
            <div>
              <p className="label-mono mb-2">Blueprint Milestones ({preset.milestones.length})</p>
              <ul className="grid gap-1.5 sm:grid-cols-2 text-xs">
                {preset.milestones.map((m, idx) => (
                  <li key={`${m}_${idx}`} className="panel-subtle flex items-center gap-2 px-3 py-2 text-foreground">
                    <span className="stat-num text-[10px] text-primary">{idx + 1}.</span>
                    <span className="truncate">{m}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {confirmOverwrite && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs space-y-3">
              <p className="font-medium text-foreground">
                You already have an active local workspace. Cloning this blueprint will replace your current local tracker (export a JSON backup first if you want to keep it).
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-primary min-h-[44px]" disabled={busy} onClick={() => void cloneWorkspace()}>
                  <Sparkles className="h-4 w-4" />
                  {busy ? "Cloning…" : "Confirm Clone & Replace"}
                </button>
                <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setConfirmOverwrite(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-secondary px-6 py-4">
          <button
            type="button"
            className="btn-ghost min-h-[44px] text-xs"
            onClick={() => {
              clearPresetFromLocation();
              onClose();
            }}
          >
            <Copy className="h-3.5 w-3.5" /> Keep My Current Tracker
          </button>

          {!confirmOverwrite && (
            <button
              type="button"
              className="btn-primary min-h-[44px]"
              disabled={busy}
              onClick={() => {
                if (hasExistingData) {
                  setConfirmOverwrite(true);
                } else {
                  void cloneWorkspace();
                }
              }}
            >
              <Sparkles className="h-4 w-4" />
              Clone as My Tracker
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
