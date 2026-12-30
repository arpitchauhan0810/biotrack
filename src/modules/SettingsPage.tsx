import React, { useRef, useState } from "react";
import {
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Cloud,
  CloudOff,
  Save,
  ShieldCheck,
  FileSpreadsheet,
  Sparkles,
  Bell,
  AlertTriangle,
  Share2,
  Copy,
} from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { ENTITY_NAMES, replaceAllData } from "@/lib/db";
import { createEmptyData } from "@/lib/seed";
import { validateBackupPayload, type BackupValidationResult } from "@/lib/backupSchema";
import { buildPresetFromSettings, encodePresetToUrl, shareablePresetSchema } from "@/lib/sharePreset";
import {
  collectDueReminders,
  getNotificationPermission,
  requestNotificationPermission,
  sendBrowserNotification,
} from "@/lib/notifications";
import { isSupabaseConfigured, getSupabaseClient, pullAllFromSupabase, pushAllToSupabase } from "@/lib/supabase";
import { downloadTextFile, exportCsv, todayIso } from "@/lib/utils";
import type { BioTrackData } from "@/types/biotrack";
import { Field, PageHeader, SectionCard, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";

const PROFILE_FIELDS: Array<{ key: string; label: string; placeholder?: string; multiline?: boolean }> = [
  { key: "display_name", label: "Your name (optional)" },
  { key: "degree", label: "Degree programme" },
  { key: "university", label: "University / College" },
  { key: "location", label: "Location" },
  { key: "academic_year", label: "Current academic year" },
  { key: "current_semester", label: "Current semester" },
  { key: "duration", label: "Degree duration" },
  { key: "start_year", label: "Start year" },
  { key: "graduation", label: "Expected graduation year" },
  { key: "minor", label: "Minor / Specialisation" },
  { key: "lab_group", label: "Lab group / Section" },
  { key: "cgpa_target", label: "CGPA target" },
  { key: "ielts_target_range", label: "IELTS target range" },
  { key: "projects_target", label: "Portfolio projects target" },
  { key: "internship_target", label: "Internship target" },
  { key: "application_cycle", label: "Master's application cycle" },
  { key: "career_goal", label: "Primary career / study goal", multiline: true },
  { key: "funding_requirement", label: "Funding requirement", multiline: true },
];

export function SettingsPage() {
  const {
    data,
    getSetting,
    setSetting,
    buildBackup,
    restoreBackup,
    resetAllData,
    refreshFromDb,
    enabledModules,
    setEnabledModules,
    setWizardOpen,
    notify,
  } = useBioTrack();

  const [profileDraft, setProfileDraft] = useState<Record<string, string>>({});
  const [importPreview, setImportPreview] = useState<BackupValidationResult | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmBlank, setConfirmBlank] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [shareIncludeProgress, setShareIncludeProgress] = useState(false);
  const [shareIncludeNotes, setShareIncludeNotes] = useState(false);
  const [notifPermission, setNotifPermission] = useState(() => getNotificationPermission());

  const notificationsEnabled = getSetting("notifications_enabled", "false") === "true";
  const dueReminders = collectDueReminders(data, 7);

  // Optional Supabase state
  const [sbEmail, setSbEmail] = useState("");
  const [sbPassword, setSbPassword] = useState("");
  const [sbBusy, setSbBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const supabaseReady = isSupabaseConfigured();

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const entries = Object.entries(profileDraft);
    for (const [k, v] of entries) {
      await setSetting(k, v);
    }
    setProfileDraft({});
    notify("Profile settings saved.");
  };

  const handleDownloadBackup = () => {
    const backup = buildBackup();
    downloadTextFile(`biotrack-backup-${todayIso()}.json`, JSON.stringify(backup, null, 2));
    notify("Full JSON backup downloaded.");
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      // Accept shareable preset JSON templates non-destructively (opens Wizard preview)
      if (parsed && typeof parsed === "object" && parsed.kind === "biotrack-preset") {
        const presetCheck = shareablePresetSchema.safeParse(parsed);
        if (!presetCheck.success) {
          notify("Template JSON is invalid.", "error");
          return;
        }
        const url = encodePresetToUrl(presetCheck.data);
        window.history.replaceState({}, "", url);
        window.dispatchEvent(new PopStateEvent("popstate"));
        notify("Template loaded safely in preview — existing data untouched.", "info");
        return;
      }
      const result = validateBackupPayload(parsed);
      if (!result.ok) {
        const firstErr = result.errors[0]?.message || "No valid BioTrack records found.";
        notify(`Backup rejected: ${firstErr}`, "error");
        return;
      }
      setImportPreview(result);
    } catch {
      notify("Could not parse JSON backup file.", "error");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const toggleBrowserNotifications = async () => {
    if (notificationsEnabled) {
      await setSetting("notifications_enabled", "false");
      notify("Browser notifications turned off.", "info");
      return;
    }
    const perm = await requestNotificationPermission();
    setNotifPermission(perm);
    if (perm === "granted") {
      await setSetting("notifications_enabled", "true");
      sendBrowserNotification("BioTrack Notifications Enabled", "You'll receive daily deadline & Pomodoro completion alerts.");
      notify("Browser notifications enabled!");
    } else if (perm === "unsupported") {
      notify("This browser does not support the Notifications API.", "error");
    } else {
      notify("Notification permission denied. Enable it in browser site settings.", "error");
    }
  };

  const handleStartBlank = async () => {
    const empty = createEmptyData();
    empty.AppSetting = [
      { id: "set_degree", key: "degree", value: "My Degree", created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: "set_current_semester", key: "current_semester", value: "1", created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: "set_cgpa_target", key: "cgpa_target", value: "9.0", created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: "set_ielts_target", key: "ielts_target", value: "7.5", created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: "set_ielts_target_range", key: "ielts_target_range", value: "7.0 – 7.5", created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    ];
    await replaceAllData(empty, true);
    await refreshFromDb();
    notify("Started fresh blank workspace — customize everything for any degree!", "info");
  };

  const sbSignIn = async (mode: "signin" | "signup") => {
    const sb = getSupabaseClient();
    if (!sb) return;
    setSbBusy(true);
    try {
      const fn = mode === "signin" ? sb.auth.signInWithPassword({ email: sbEmail, password: sbPassword }) : sb.auth.signUp({ email: sbEmail, password: sbPassword });
      const { error } = await fn;
      if (error) throw error;
      notify(mode === "signin" ? "Signed in to Supabase." : "Account created — check email if confirmation is enabled.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Supabase auth error.", "error");
    } finally {
      setSbBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System · Customisable for Any Student"
        title="Settings, Backup & Cloud Sync"
        description="Every field in BioTrack is editable so you or anyone cloning this GitHub repo can use it as their own study tracker."
      />

      {/* Profile Settings */}
      <SectionCard
        title="Student Profile & Targets"
        description="Customise your degree, university, targets, and goals. Changes reflect immediately across the Dashboard and Academics."
      >
        <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROFILE_FIELDS.map((field) => {
            const val = profileDraft[field.key] ?? getSetting(field.key, "");
            return (
              <Field key={field.key} label={field.label} className={field.multiline ? "sm:col-span-2 lg:col-span-3" : ""}>
                {field.multiline ? (
                  <textarea
                    rows={2}
                    className="field-input"
                    value={val}
                    onChange={(e) => setProfileDraft((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  />
                ) : (
                  <input
                    className="field-input"
                    value={val}
                    onChange={(e) => setProfileDraft((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  />
                )}
              </Field>
            );
          })}
          <div className="flex justify-end sm:col-span-2 lg:col-span-3">
            <button type="submit" className="btn-primary" disabled={!Object.keys(profileDraft).length}>
              <Save className="h-4 w-4" /> Save profile
            </button>
          </div>
        </form>
      </SectionCard>

      {/* Backup & Restore */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          title="JSON Backup & Restore"
          description="Metadata-only by default (large Document Vault binary blobs stay inside IndexedDB so backups remain tiny and fast). Includes schemaVersion v2 & Zod validation."
        >
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={handleDownloadBackup}>
                <Download className="h-4 w-4" /> Export JSON backup
              </button>
              <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" /> Import JSON / Base44 backup
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void handleFilePick(e)} />
            </div>

            <div className="hairline pt-3">
              <p className="label-mono mb-2">CSV Exports</p>
              <div className="flex flex-wrap gap-2">
                <button className="btn-secondary text-xs" onClick={() => exportCsv("biotrack-subjects.csv", data.Subject)}><FileSpreadsheet className="h-3.5 w-3.5" /> Subjects</button>
                <button className="btn-secondary text-xs" onClick={() => exportCsv("biotrack-roadmap.csv", data.RoadmapTask)}><FileSpreadsheet className="h-3.5 w-3.5" /> Roadmap</button>
                <button className="btn-secondary text-xs" onClick={() => exportCsv("biotrack-projects.csv", data.Project)}><FileSpreadsheet className="h-3.5 w-3.5" /> Projects</button>
                <button className="btn-secondary text-xs" onClick={() => exportCsv("biotrack-scholarships.csv", data.Scholarship)}><FileSpreadsheet className="h-3.5 w-3.5" /> Scholarships</button>
                <button className="btn-secondary text-xs" onClick={() => exportCsv("biotrack-universities.csv", data.University)}><FileSpreadsheet className="h-3.5 w-3.5" /> Universities</button>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Public Template & Module Controls"
          description="Tailor BioTrack for any student, degree, or goal."
        >
          <div className="space-y-3 text-xs text-muted-foreground">
            <div className="panel-subtle flex items-center justify-between gap-3 p-3.5">
              <div>
                <p className="font-medium text-foreground">Run Setup Wizard (Switch Track / Aim)</p>
                <p>Generate a tailored tracker for Biotech, Computer Science, Life Sciences, Commerce, or Custom.</p>
              </div>
              <button className="btn-primary shrink-0 text-xs" onClick={() => setWizardOpen(true)}>
                <Sparkles className="h-3.5 w-3.5" /> Setup
              </button>
            </div>
            <div className="panel-subtle space-y-2.5 p-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-foreground">Read-Only Blueprint Link &amp; JSON Template</p>
                  <p>Creates a <code className="font-mono text-[10px]">#/blueprint/...</code> link with a <strong>Clone as My Tracker</strong> button. Progress &amp; notes stay excluded unless toggled on below.</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-secondary text-xs min-h-[40px]"
                    onClick={async () => {
                      const preset = buildPresetFromSettings(getSetting, enabledModules, {
                        data,
                        includeProgress: shareIncludeProgress,
                        includeNotes: shareIncludeNotes,
                      });
                      const url = encodePresetToUrl(preset);
                      setShareUrl(url);
                      try {
                        await navigator.clipboard?.writeText(url);
                        notify("Read-only blueprint link copied!");
                      } catch {
                        notify("Blueprint link generated below.", "info");
                      }
                    }}
                  >
                    <Share2 className="h-3.5 w-3.5" /> Copy link
                  </button>
                  <button
                    type="button"
                    className="btn-secondary text-xs min-h-[40px]"
                    onClick={() => {
                      const preset = buildPresetFromSettings(getSetting, enabledModules, {
                        data,
                        includeProgress: shareIncludeProgress,
                        includeNotes: shareIncludeNotes,
                      });
                      downloadTextFile(`biotrack-template-${todayIso()}.json`, JSON.stringify(preset, null, 2));
                      notify("Shareable JSON template exported (metadata-only).");
                    }}
                  >
                    <Download className="h-3.5 w-3.5" /> Template JSON
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-muted-foreground">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={shareIncludeProgress} onChange={(e) => setShareIncludeProgress(e.target.checked)} />
                  Include progress summary
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={shareIncludeNotes} onChange={(e) => setShareIncludeNotes(e.target.checked)} />
                  Include personal note
                </label>
              </div>
              {shareUrl && (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-2">
                  <input readOnly className="flex-1 bg-transparent font-mono text-[10px] text-primary outline-none" value={shareUrl} aria-label="Shareable preset URL" />
                  <button
                    type="button"
                    className="btn-icon h-9 w-9"
                    aria-label="Copy link again"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(shareUrl);
                      notify("Copied link.");
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
            <div className="panel-subtle space-y-2 p-3.5">
              <p className="font-medium text-foreground">Visible Optional Modules</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["projects", "GitHub / Projects"],
                    ["research", "Internships & CRM"],
                    ["papers", "Paper Library"],
                    ["finalYear", "Final-Year Thesis"],
                    ["studyAbroad", "Study Abroad"],
                    ["scholarships", "Scholarships"],
                    ["ielts", "IELTS / Exam Prep"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enabledModules[key]}
                      onChange={() => void setEnabledModules({ ...enabledModules, [key]: !enabledModules[key] })}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
            <div className="panel-subtle flex items-center justify-between gap-3 p-3.5">
              <div>
                <p className="font-medium text-foreground">Start blank workspace</p>
                <p>Clear all seeded sample data so any student can build their own plan from scratch.</p>
              </div>
              <button className="btn-secondary shrink-0 text-xs" onClick={() => setConfirmBlank(true)}>
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            </div>
            <div className="panel-subtle flex items-center justify-between gap-3 p-3.5">
              <div>
                <p className="font-medium text-foreground">Reload B.Sc. Biotech (2026–2029) template</p>
                <p>Restore the full original roadmap, 6 projects, 14 skills, 9 M.Sc. programmes &amp; 7 scholarships.</p>
              </div>
              <button className="btn-secondary shrink-0 text-xs" onClick={() => setConfirmReset(true)}>
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Appearance Theme Toggle */}
      <SectionCard
        title="Appearance"
        description="Switch between the crisp warm-slate archival dark theme and the warm Paper/Editorial light theme."
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={getSetting("theme_mode", "dark") !== "light" ? "btn-primary text-xs" : "btn-secondary text-xs"}
            onClick={() => void setSetting("theme_mode", "dark")}
          >
            Archival Dark
          </button>
          <button
            type="button"
            className={getSetting("theme_mode", "dark") === "light" ? "btn-primary text-xs" : "btn-secondary text-xs"}
            onClick={() => void setSetting("theme_mode", "light")}
          >
            Paper Light
          </button>
        </div>
      </SectionCard>

      {/* Browser Notifications & Reminders */}
      <SectionCard
        title="Reminders & Browser Notifications"
        description="Uses the native local Web Notifications API (zero push server or subscription required) for due deadlines, exam dates, revisions, follow-ups, and Pomodoro alerts."
        actions={
          <StatusPill
            status={notificationsEnabled && notifPermission === "granted" ? "verified" : "unverified"}
            label={notificationsEnabled && notifPermission === "granted" ? "Enabled" : "Off"}
          />
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-muted-foreground">
            <p>
              Browser permission:{" "}
              <span className="font-mono text-foreground">{notifPermission}</span> ·{" "}
              <span className="stat-num text-foreground">{dueReminders.length}</span> reminder{dueReminders.length === 1 ? "" : "s"} due within 7 days.
            </p>
            <p className="mt-1">Note: Native browser alerts run while BioTrack is open or installed as a PWA.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={notificationsEnabled ? "btn-secondary text-xs" : "btn-primary text-xs"} onClick={() => void toggleBrowserNotifications()}>
              <Bell className="h-3.5 w-3.5" />
              {notificationsEnabled ? "Disable alerts" : "Enable alerts"}
            </button>
            {notificationsEnabled && notifPermission === "granted" && (
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => {
                  sendBrowserNotification("BioTrack Test Alert", `${dueReminders.length} reminder(s) due in the next 7 days.`);
                  notify("Sent test notification.", "info");
                }}
              >
                Test alert
              </button>
            )}
          </div>
        </div>
      </SectionCard>

      {/* Optional Supabase Cloud Sync */}
      <SectionCard
        title="Optional Supabase Cloud Sync"
        description="BioTrack runs 100% offline-first without any cloud subscription. Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY to .env.local to enable sync."
        actions={
          <StatusPill
            status={supabaseReady ? "verified" : "unverified"}
            label={supabaseReady ? "Configured" : "Offline-first"}
          />
        }
      >
        {!supabaseReady ? (
          <div className="panel-subtle flex items-start gap-3 p-4 text-xs text-muted-foreground">
            <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="space-y-1">
              <p className="font-medium text-foreground">No Supabase keys detected (no secrets stored in localStorage).</p>
              <p>
                To enable optional multi-device sync, run the SQL migration in{" "}
                <code className="rounded bg-secondary px-1 py-0.5 font-mono text-primary">supabase/schema.sql</code>{" "}
                and configure <code className="rounded bg-secondary px-1 py-0.5 font-mono">.env.local</code> using{" "}
                <code className="rounded bg-secondary px-1 py-0.5 font-mono">.env.example</code>.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <Field label="Email"><input type="email" className="field-input" value={sbEmail} onChange={(e) => setSbEmail(e.target.value)} /></Field>
              <Field label="Password"><input type="password" className="field-input" value={sbPassword} onChange={(e) => setSbPassword(e.target.value)} /></Field>
              <div className="flex gap-2">
                <button className="btn-primary text-xs" disabled={sbBusy} onClick={() => void sbSignIn("signin")}>Sign in</button>
                <button className="btn-secondary text-xs" disabled={sbBusy} onClick={() => void sbSignIn("signup")}>Create account</button>
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">Use conflict-safe timestamp merge when pulling from the cloud.</p>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn-primary text-xs"
                  disabled={sbBusy}
                  onClick={async () => {
                    setSbBusy(true);
                    try {
                      const res = await pushAllToSupabase(data);
                      notify(`Pushed ${res.rows} records across ${res.syncedTables} tables.`);
                    } catch (err) {
                      notify(err instanceof Error ? err.message : "Push failed.", "error");
                    } finally {
                      setSbBusy(false);
                    }
                  }}
                >
                  <Cloud className="h-3.5 w-3.5" /> Push to cloud
                </button>
                <button
                  className="btn-secondary text-xs"
                  disabled={sbBusy}
                  onClick={async () => {
                    setSbBusy(true);
                    try {
                      const incoming = await pullAllFromSupabase();
                      const res = await restoreBackup(incoming as BioTrackData, "merge");
                      notify(`Merged: ${res.added} added, ${res.updated} updated, ${res.skipped} kept local.`);
                    } catch (err) {
                      notify(err instanceof Error ? err.message : "Pull failed.", "error");
                    } finally {
                      setSbBusy(false);
                    }
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> Pull &amp; merge
                </button>
              </div>
            </div>
          </div>
        )}
      </SectionCard>

      {/* Integrity summary */}
      <SectionCard title="Stored Entity Summary" description="Live record counts persisted in IndexedDB">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
          {ENTITY_NAMES.map((name) => (
            <div key={name} className="panel-subtle px-3 py-2">
              <p className="truncate font-mono text-[10px] text-muted-foreground">{name}</p>
              <p className="stat-num text-base font-semibold text-foreground">{data[name].length}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <span>Data persists across page reloads offline via IndexedDB schema v2.</span>
          <Sparkles className="ml-2 h-3.5 w-3.5 text-primary" />
          <span>All records editable for personal or public reuse.</span>
        </div>
      </SectionCard>

      {/* Import Preview Modal */}
      <Modal
        open={Boolean(importPreview)}
        onClose={() => setImportPreview(null)}
        title="Inspect Validated Backup Before Import"
        description="BioTrack validated every record against the Zod v4 runtime schema and scanned for scores/claims."
      >
        {importPreview && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-emerald-300">
                {importPreview.validCount} valid
              </span>
              <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 font-mono text-muted-foreground">
                {importPreview.format} · v{importPreview.schemaVersion}
              </span>
              {importPreview.rejectedCount > 0 && (
                <span className="rounded-full border border-rose-500/35 bg-rose-500/10 px-2.5 py-0.5 font-mono text-rose-300">
                  {importPreview.rejectedCount} invalid skipped
                </span>
              )}
            </div>

            {importPreview.errors.length > 0 && (
              <div className="panel-subtle space-y-1 p-3 text-xs">
                <p className="flex items-center gap-1.5 label-mono text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5" /> Rejected malformed records
                </p>
                <div className="max-h-28 overflow-y-auto space-y-0.5 text-muted-foreground font-mono text-[11px]">
                  {importPreview.errors.slice(0, 12).map((err, i) => (
                    <p key={i}>
                      {err.entity}[{err.index}]: {err.message}
                    </p>
                  ))}
                  {importPreview.errors.length > 12 && <p>…and {importPreview.errors.length - 12} more</p>}
                </div>
              </div>
            )}

            {importPreview.flagged.length > 0 ? (
              <div className="panel-subtle space-y-1.5 p-3 text-xs">
                <p className="label-mono text-amber-300">Modules containing scores or status claims</p>
                {importPreview.flagged.map((f) => (
                  <p key={f.name} className="flex justify-between">
                    <span>{f.name}</span>
                    <span className="stat-num text-amber-300">{f.count} flagged</span>
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No existing scores or completed claims detected.</p>
            )}

            {importPreview.unknownKeys.length > 0 && (
              <p className="text-[11px] text-muted-foreground">
                Ignored unknown top-level keys: <code className="font-mono">{importPreview.unknownKeys.join(", ")}</code>
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button className="btn-secondary" onClick={() => setImportPreview(null)}>Cancel</button>
              <button
                className="btn-secondary"
                onClick={async () => {
                  const res = await restoreBackup(importPreview.data, "merge");
                  setImportPreview(null);
                  notify(`Merged backup: ${res.added} added, ${res.updated} updated, ${res.skipped} skipped.`);
                }}
              >
                Merge newer records
              </button>
              <button
                className="btn-primary"
                onClick={async () => {
                  const res = await restoreBackup(importPreview.data, "replace");
                  setImportPreview(null);
                  notify(`Restored ${res.added} validated records.`);
                }}
              >
                Replace workspace
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDelete
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        itemName="current workspace data"
        detail="This will replace all records and Vault blobs with the clean B.Sc. Biotechnology (2026–2029) template. Export a backup first if needed."
        onConfirm={resetAllData}
      />

      <ConfirmDelete
        open={confirmBlank}
        onClose={() => setConfirmBlank(false)}
        itemName="all seeded and custom records"
        detail="This clears the workspace so you can start completely blank. Export a backup first if you want to keep your data."
        onConfirm={handleStartBlank}
      />
    </div>
  );
}
