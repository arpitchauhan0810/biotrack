import React, { useState } from "react";
import {
  Sparkles,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronLeft,
  Plus,
  X,
  Wand2,
  KeyRound,
  Globe2,
  Sliders,
} from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import {
  TRACK_PRESETS,
  generatePersonalizedWorkspace,
  type OptionalModuleConfig,
  type TrackPresetId,
} from "@/lib/templates";
import {
  parseSyllabusText,
  parseSyllabusWithOptionalGemini,
  readOptionalGeminiKey,
  saveOptionalGeminiKey,
} from "@/lib/syllabusParser";
import { clearPresetFromLocation, type ShareablePreset } from "@/lib/sharePreset";
import { replaceAllData } from "@/lib/db";
import { Field } from "@/components/common/ui";

const PRIMARY_PRESET_IDS: TrackPresetId[] = ["biotech", "cs", "exam", "custom"];

const PRESET_ICON_MAP: Record<string, string> = {
  biotech: "./images/icons/biotech.png",
  cs: "./images/icons/cs.png",
  exam: "./images/icons/trophy.png",
  custom: "./images/icons/notebook.png",
};

const MISSION_OPTIONS = [
  { id: "masters_abroad", label: "Fully Funded M.Sc. Abroad" },
  { id: "summer_internship", label: "Summer Research Internship" },
  { id: "phd_prep", label: "PhD / Direct Research Track" },
  { id: "competitive_exam", label: "GATE / GRE / CSIR-NET" },
  { id: "industry_role", label: "Biotech / Tech Placement" },
];

const COUNTRY_CHIPS = ["Germany", "Sweden", "Finland", "Switzerland", "Netherlands", "Belgium", "Italy", "UK", "India"];

const SKILL_CHIPS = [
  "Python",
  "R",
  "Linux & Bash",
  "Git & GitHub",
  "Biopython",
  "Statistics",
  "Genomics & NGS",
  "Transcriptomics / RNA-seq",
  "Machine learning",
  "Structural bioinformatics",
  "Scientific writing",
];

const MODULE_OPTIONS: Array<{ key: keyof OptionalModuleConfig; label: string }> = [
  { key: "projects", label: "Project Portfolio" },
  { key: "research", label: "Internships & CRM" },
  { key: "papers", label: "Paper Library" },
  { key: "finalYear", label: "Final-Year Thesis" },
  { key: "studyAbroad", label: "Study Abroad" },
  { key: "scholarships", label: "Scholarships" },
  { key: "ielts", label: "IELTS / Exam Prep" },
];

export function OnboardingWizard({
  onComplete,
  allowCancel,
  initialPreset,
}: {
  onComplete?: () => void;
  allowCancel?: boolean;
  initialPreset?: ShareablePreset | null;
}) {
  const { refreshFromDb, notify, setRoute, setSetting } = useBioTrack();
  const { user } = useAuth();
  const primaryPresets = PRIMARY_PRESET_IDS.map((id) => TRACK_PRESETS.find((p) => p.id === id)!);
  const matchedPreset = initialPreset
    ? TRACK_PRESETS.find((p) => p.id === initialPreset.track) || primaryPresets[0]
    : primaryPresets[0];

  const [track, setTrack] = useState<TrackPresetId>(initialPreset?.track ?? "biotech");
  const [degree, setDegree] = useState(initialPreset?.degree || matchedPreset.defaultDegree);
  const [primaryGoal, setPrimaryGoal] = useState(initialPreset?.primaryGoal || matchedPreset.defaultGoal);
  const [endDate, setEndDate] = useState(`${initialPreset?.graduationYear ?? 2029}-05-31`);
  const [displayName, setDisplayName] = useState(
    () => (typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : ""),
  );
  const [university, setUniversity] = useState("");
  const [currentSemester, setCurrentSemester] = useState(initialPreset?.currentSemester ?? 1);
  const [cgpaTarget, setCgpaTarget] = useState(initialPreset?.cgpaTarget ?? "9.0");
  const [enabledModules, setEnabledModules] = useState<OptionalModuleConfig>(
    initialPreset?.enabledModules ? { ...initialPreset.enabledModules } : { ...matchedPreset.defaultModules },
  );

  // Collapsible Customize Milestones Drawer
  const [drawerOpen, setDrawerOpen] = useState(Boolean(initialPreset?.milestones?.length));
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [primaryMission, setPrimaryMission] = useState("masters_abroad");
  const [targetCountries, setTargetCountries] = useState<string[]>(["Germany", "Sweden"]);
  const [fundingPreference, setFundingPreference] = useState<"fully_funded" | "tuition_ok" | "self_funded">("fully_funded");
  const [knownSkills, setKnownSkills] = useState<string[]>([]);
  const [dailyStudyHours, setDailyStudyHours] = useState(2);
  const [preferredFocusMinutes, setPreferredFocusMinutes] = useState<25 | 50 | 90>(25);
  const [milestones, setMilestones] = useState<string[]>(initialPreset?.milestones ?? []);
  const [newMilestone, setNewMilestone] = useState("");
  const [syllabusText, setSyllabusText] = useState("");
  const [parsing, setParsing] = useState(false);

  // Optional BYOK Gemini API key (never hardcoded; only stored in localStorage if user explicitly types one)
  const [showByok, setShowByok] = useState(false);
  const [geminiKey, setGeminiKey] = useState(() => readOptionalGeminiKey());
  const [busy, setBusy] = useState(false);

  const selectTrack = (nextId: TrackPresetId) => {
    const preset = TRACK_PRESETS.find((p) => p.id === nextId)!;
    setTrack(nextId);
    setDegree(nextId === "custom" ? "" : preset.defaultDegree);
    setPrimaryGoal(nextId === "custom" ? "" : preset.defaultGoal);
    const startYear = new Date().getFullYear();
    setEndDate(`${startYear + preset.defaultDurationYears}-05-31`);
    setEnabledModules({ ...preset.defaultModules });
  };

  const addMilestone = () => {
    const trimmed = newMilestone.trim();
    if (!trimmed) return;
    if (milestones.length >= 24) {
      notify("Maximum 24 custom milestones.", "info");
      return;
    }
    setMilestones((prev) => [...prev, trimmed]);
    setNewMilestone("");
  };

  const handleParseSyllabus = async () => {
    if (!syllabusText.trim()) {
      notify("Paste syllabus units, bullets, or notes first.", "error");
      return;
    }
    setParsing(true);
    try {
      const result = geminiKey.trim()
        ? await parseSyllabusWithOptionalGemini(syllabusText, geminiKey)
        : { milestones: parseSyllabusText(syllabusText), source: "local" as const };
      if (!result.milestones.length) {
        notify("No milestones detected — try putting one topic per line or using bullet points.", "info");
        return;
      }
      setMilestones((prev) => {
        const merged = Array.from(new Set([...prev, ...result.milestones])).slice(0, 24);
        return merged;
      });
      notify(
        result.source === "gemini"
          ? `Extracted ${result.milestones.length} milestones via your Gemini key.`
          : `Auto-split ${result.milestones.length} milestones locally (zero API used).`,
      );
    } finally {
      setParsing(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const gradYear = Number(endDate.slice(0, 4)) || 2029;
      const startYear = Math.min(gradYear - 1, new Date().getFullYear());
      const presetDef = TRACK_PRESETS.find((p) => p.id === track) || primaryPresets[0];
      const workspace = generatePersonalizedWorkspace({
        displayName,
        track,
        degree: degree.trim() || "My Degree",
        university,
        location: "",
        startYear,
        graduationYear: Math.max(startYear + 1, gradYear),
        currentSemester: Number(currentSemester) || 1,
        totalSemesters: Math.max(2, (gradYear - startYear) * 2),
        primaryGoal: primaryGoal.trim() || presetDef.defaultGoal,
        cgpaTarget,
        scaleKey: initialPreset?.scaleKey ?? "indian_10",
        englishTestLabel: initialPreset?.englishTestLabel || presetDef.defaultExamLabel,
        englishTarget: initialPreset?.englishTarget || presetDef.defaultExamTarget,
        enabledModules,
        customMilestones: milestones,
        primaryMission,
        targetCountries,
        knownSkills,
        dailyStudyHours,
        preferredFocusMinutes,
        fundingPreference,
      });
      await replaceAllData(workspace, true);
      clearPresetFromLocation();
      await refreshFromDb();
      setRoute("dashboard");
      notify(`Personal ledger ready for ${degree.trim() || "your course"}!`);
      onComplete?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not generate tracker.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-4 py-8">
      <form onSubmit={handleGenerate} className="panel-hero overflow-hidden bt-enter">
        {/* Header */}
        <div className="border-b border-border px-5 py-5 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="bt-float flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border"
                style={{
                  background: "var(--accent-amber-soft)",
                  borderColor: "rgba(229, 169, 42, 0.3)",
                }}
              >
                <img
                  src={
                    step === 1
                      ? "./images/icons/biotech.png"
                      : step === 2
                        ? "./images/icons/trophy.png"
                        : "./images/icons/streak.png"
                  }
                  alt=""
                  aria-hidden="true"
                  className="bt-cutout h-10 w-10"
                />
              </div>
              <div>
                <p className="label-mono" style={{ color: "var(--accent-teal-text)" }}>
                  {initialPreset ? "Shared Blueprint Preview" : "Academic & Research Ledger"}
                </p>
                <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                  Set up your personal tracker
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono">
              {([1, 2, 3] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStep(n)}
                  className={`h-7 min-w-[28px] rounded-full border px-2 ${
                    step === n ? "border-primary bg-accent text-foreground font-semibold" : "border-border text-muted-foreground"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {step === 1 && "Pick a starter preset & fill 3 essentials — or tap Next to answer tailored questions that reshape your planner."}
            {step === 2 && "Step 2 of 3 · Tell us your exact target mission, countries, funding needs & institution."}
            {step === 3 && "Step 3 of 3 · Tick skills you already know & your daily study rhythm so your roadmap starts right where you are."}
          </p>
        </div>

        <div className="space-y-6 p-5 sm:p-7">
          {step === 1 && (
            <>
          {/* 4 One-Tap Starter Presets */}
          <div className="space-y-2.5">
            <p className="label-mono">1 · One-tap starter preset</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {primaryPresets.map((preset) => {
                const selected = track === preset.id;
                const displayLabel = preset.id === "custom" ? "Blank" : preset.label;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectTrack(preset.id)}
                    className={`group flex min-h-[82px] items-center justify-between gap-3 rounded-2xl border p-3.5 text-left focus-ring ${
                      selected
                        ? "border-primary bg-accent shadow-sm"
                        : "border-border bg-background hover:border-border/80"
                    }`}
                    style={{ transition: "transform 160ms ease, opacity 160ms ease" }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-foreground">{displayLabel}</span>
                        {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{preset.tagline}</p>
                    </div>
                    <img
                      src={PRESET_ICON_MAP[preset.id] || "./images/icons/notebook.png"}
                      alt=""
                      aria-hidden="true"
                      className="bt-cutout h-14 w-14 shrink-0 transition-transform duration-200 group-hover:scale-105"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Field Quick Form */}
          <div className="space-y-3">
            <p className="label-mono">2 · Quick profile (3 essentials)</p>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field label="Course / Stream" required className="sm:col-span-2">
                <input
                  className="field-input"
                  required
                  placeholder="e.g. B.Sc. (Hons) Biotechnology, B.Tech CS, GATE 2027"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                />
              </Field>
              <Field label="Target Goal" required>
                <input
                  className="field-input"
                  required
                  placeholder="e.g. Fully funded M.Sc. Bioinformatics"
                  value={primaryGoal}
                  onChange={(e) => setPrimaryGoal(e.target.value)}
                />
              </Field>
              <Field label="End Date" required>
                <input
                  type="date"
                  className="field-input"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </Field>
            </div>
          </div>

          {/* Optional Customize Milestones Drawer */}
          <div className="rounded-xl border border-border bg-secondary/50 overflow-hidden">
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-foreground focus-ring"
              aria-expanded={drawerOpen}
            >
              <span className="flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-primary" />
                Customize Milestones &amp; Paste Syllabus
                {milestones.length > 0 && (
                  <span className="goal-pill">{milestones.length} added</span>
                )}
              </span>
              {drawerOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
            </button>

            {drawerOpen && (
              <div className="space-y-4 border-t border-border p-4 bt-enter">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Your name (optional)">
                    <input className="field-input" placeholder="e.g. Riya" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                  </Field>
                  <Field label="Current semester">
                    <input type="number" min="1" max="12" className="field-input" value={currentSemester} onChange={(e) => setCurrentSemester(Number(e.target.value))} />
                  </Field>
                  <Field label="CGPA target">
                    <input className="field-input" value={cgpaTarget} onChange={(e) => setCgpaTarget(e.target.value)} />
                  </Field>
                </div>

                {/* Deterministic Syllabus / Notes Parser */}
                <div className="space-y-2">
                  <Field
                    label="Paste Syllabus / Notes"
                    hint="Auto-splits units, modules, weeks, and bullet points locally on your device — zero API required."
                  >
                    <textarea
                      rows={3}
                      className="field-input font-mono text-xs"
                      placeholder={"Unit 1: Cell Biology & Microscopy\n- Python fundamentals & Biopython\n- RNA-seq differential expression"}
                      value={syllabusText}
                      onChange={(e) => setSyllabusText(e.target.value)}
                    />
                  </Field>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      className="btn-secondary min-h-[40px] text-xs"
                      disabled={parsing}
                      onClick={() => void handleParseSyllabus()}
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      {parsing ? "Parsing…" : "Auto-split milestones"}
                    </button>
                    <button
                      type="button"
                      className="btn-ghost min-h-[36px] text-[11px]"
                      onClick={() => setShowByok((v) => !v)}
                    >
                      <KeyRound className="h-3 w-3" />
                      {showByok ? "Hide optional AI key" : "Optional: BYOK Gemini key"}
                    </button>
                  </div>
                </div>

                {showByok && (
                  <div className="panel-subtle space-y-2 p-3 text-xs">
                    <p className="text-muted-foreground">
                      Optional Bring-Your-Own Gemini API key. Saved strictly in your browser&apos;s <code className="font-mono">localStorage</code> only if you enter one (never committed or sent to BioTrack).
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        className="field-input font-mono text-xs"
                        placeholder="AIza... (optional)"
                        value={geminiKey}
                        onChange={(e) => {
                          setGeminiKey(e.target.value);
                          saveOptionalGeminiKey(e.target.value);
                        }}
                      />
                      {geminiKey && (
                        <button
                          type="button"
                          className="btn-secondary text-xs shrink-0"
                          onClick={() => {
                            setGeminiKey("");
                            saveOptionalGeminiKey("");
                            notify("Removed local Gemini key.", "info");
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Manual Milestone Add */}
                <div className="flex gap-2">
                  <input
                    className="field-input flex-1 text-xs"
                    placeholder="Add a custom milestone manually..."
                    value={newMilestone}
                    onChange={(e) => setNewMilestone(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addMilestone();
                      }
                    }}
                  />
                  <button type="button" className="btn-secondary min-h-[42px] shrink-0 text-xs" onClick={addMilestone}>
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>

                {milestones.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {milestones.map((m, i) => (
                      <span
                        key={`${m}_${i}`}
                        className="inline-flex items-center gap-1 rounded-full border border-primary/35 bg-accent px-2.5 py-1 text-xs text-foreground"
                      >
                        {m}
                        <button
                          type="button"
                          onClick={() => setMilestones((prev) => prev.filter((_, idx) => idx !== i))}
                          className="text-muted-foreground hover:text-foreground"
                          aria-label={`Remove milestone ${m}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Optional Modules */}
                <div className="space-y-1.5 pt-1">
                  <p className="label-mono">Optional Modules</p>
                  <div className="flex flex-wrap gap-2">
                    {MODULE_OPTIONS.map((opt) => {
                      const active = enabledModules[opt.key];
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setEnabledModules((prev) => ({ ...prev, [opt.key]: !prev[opt.key] }))}
                          className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs ${
                            active ? "border-primary/45 bg-accent text-foreground" : "border-border bg-background text-muted-foreground"
                          }`}
                        >
                          {active ? "✓ " : ""}{opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
            </>
          )}

          {step === 2 && (
            <div className="space-y-5 bt-enter">
              <div className="space-y-2">
                <p className="label-mono flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5 text-primary" /> Primary Mission</p>
                <div className="flex flex-wrap gap-2">
                  {MISSION_OPTIONS.map((m) => {
                    const active = primaryMission === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPrimaryMission(m.id)}
                        className={`min-h-[40px] rounded-xl border px-3 text-xs font-medium ${active ? "border-primary bg-accent text-foreground" : "border-border bg-background/40 text-muted-foreground"}`}
                      >
                        {active ? "✓ " : ""}{m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="label-mono">Target Countries (sets your Discover &amp; Study Abroad focus)</p>
                <div className="flex flex-wrap gap-2">
                  {COUNTRY_CHIPS.map((c) => {
                    const active = targetCountries.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          setTargetCountries((prev) =>
                            prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
                          )
                        }
                        className={`min-h-[38px] rounded-full border px-3 text-xs ${active ? "border-primary bg-accent text-foreground" : "border-border bg-background/40 text-muted-foreground"}`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field label="Your name">
                  <input className="field-input" placeholder="e.g. Arpit" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                </Field>
                <Field label="University / College">
                  <input className="field-input" placeholder="e.g. Your University" value={university} onChange={(e) => setUniversity(e.target.value)} />
                </Field>
                <Field label="Funding Requirement">
                  <select className="field-input" value={fundingPreference} onChange={(e) => setFundingPreference(e.target.value as typeof fundingPreference)}>
                    <option value="fully_funded">Fully funded required (tuition + living)</option>
                    <option value="tuition_ok">Tuition waiver / partial ok</option>
                    <option value="self_funded">Self-funded / open to all</option>
                  </select>
                </Field>
                <Field label="Current Semester & CGPA Goal">
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" min="1" max="12" className="field-input" value={currentSemester} onChange={(e) => setCurrentSemester(Number(e.target.value))} placeholder="Sem" />
                    <input className="field-input" value={cgpaTarget} onChange={(e) => setCgpaTarget(e.target.value)} placeholder="9.0" />
                  </div>
                </Field>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5 bt-enter">
              <div className="space-y-2">
                <p className="label-mono flex items-center gap-1.5"><Sliders className="h-3.5 w-3.5 text-primary" /> Skills you already know (auto-marked 50% in progress)</p>
                <div className="flex flex-wrap gap-2">
                  {SKILL_CHIPS.map((sk) => {
                    const active = knownSkills.includes(sk);
                    return (
                      <button
                        key={sk}
                        type="button"
                        onClick={() =>
                          setKnownSkills((prev) =>
                            prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk],
                          )
                        }
                        className={`min-h-[38px] rounded-full border px-3 text-xs ${active ? "border-primary bg-accent text-foreground" : "border-border bg-background/40 text-muted-foreground"}`}
                      >
                        {active ? "✓ " : ""}{sk}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="label-mono">Daily available study time</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setDailyStudyHours(h)}
                        className={`min-h-[42px] rounded-xl border text-xs font-medium ${dailyStudyHours === h ? "border-primary bg-accent text-foreground" : "border-border text-muted-foreground"}`}
                      >
                        {h === 4 ? "4h+" : `${h}h`}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="label-mono">Preferred Focus Timer (Pomodoro default)</p>
                  <div className="grid grid-cols-3 gap-2">
                    {([25, 50, 90] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPreferredFocusMinutes(m)}
                        className={`min-h-[42px] rounded-xl border text-xs font-medium ${preferredFocusMinutes === m ? "border-primary bg-accent text-foreground" : "border-border text-muted-foreground"}`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <p className="panel-subtle p-3 text-xs text-muted-foreground">
                Your choices automatically tailor your <strong className="text-foreground">default Pomodoro duration ({preferredFocusMinutes}m)</strong>,{" "}
                <strong className="text-foreground">Discover country filter ({targetCountries[0] || "All"})</strong>,{" "}
                <strong className="text-foreground">skill starting progress ({knownSkills.length} boosted)</strong>, and{" "}
                <strong className="text-foreground">funding rules</strong>. You can edit everything later in Settings.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 sm:px-7">
          <div className="flex items-center gap-2">
            {step > 1 ? (
              <button
                type="button"
                className="btn-secondary min-h-[44px] text-xs"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
            ) : allowCancel ? (
              <button
                type="button"
                className="btn-ghost min-h-[44px] text-xs"
                onClick={() => {
                  clearPresetFromLocation();
                  onComplete?.();
                }}
              >
                Cancel
              </button>
            ) : (
              <button
                type="button"
                className="btn-ghost min-h-[44px] text-xs"
                onClick={async () => {
                  await setSetting("onboarding_completed", "true");
                  clearPresetFromLocation();
                  onComplete?.();
                  notify("Loaded default B.Sc. Biotechnology sample — customize anytime in Settings.", "info");
                }}
              >
                Skip — explore sample
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {step < 3 && (
              <button
                type="button"
                className="btn-primary min-h-[44px] text-xs"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              >
                {step === 1 ? "Next: Goals & Countries" : "Next: Skills & Rhythm"} <ChevronRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              className={step === 3 ? "btn-primary min-h-[44px]" : "btn-secondary min-h-[44px] text-xs"}
              disabled={busy}
            >
              <Sparkles className="h-4 w-4" />
              {busy ? "Generating…" : "Create My Tracker"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
