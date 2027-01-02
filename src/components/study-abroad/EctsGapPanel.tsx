import React, { useMemo, useState } from "react";
import { Scale, CheckCircle2, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import {
  DEFAULT_ECTS_MULTIPLIER,
  ECTS_CATEGORIES,
  buildEctsGapReport,
  type CreditCategory,
} from "@/lib/ects";
import { Field, ProgressBar, SectionCard } from "@/components/common/ui";

export function EctsGapPanel() {
  const { data, getSetting, setSetting } = useBioTrack();
  const [expanded, setExpanded] = useState(false);

  const multiplier = Number(getSetting("ects_multiplier", String(DEFAULT_ECTS_MULTIPLIER))) || DEFAULT_ECTS_MULTIPLIER;
  const totalTarget = Number(getSetting("ects_total_target", "180")) || 180;

  const overrides = useMemo<Record<string, CreditCategory>>(() => {
    try {
      const parsed = JSON.parse(getSetting("ects_subject_overrides", "{}"));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }, [getSetting]);

  const categoryTargets = useMemo<Partial<Record<CreditCategory, number>>>(() => {
    try {
      const parsed = JSON.parse(getSetting("ects_category_targets", "{}"));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }, [getSetting]);

  const report = useMemo(
    () =>
      buildEctsGapReport({
        subjects: data.Subject,
        overrides,
        multiplier,
        totalTargetEcts: totalTarget,
        categoryTargets,
      }),
    [data.Subject, overrides, multiplier, totalTarget, categoryTargets],
  );

  const overallPct = report.totalTargetEcts ? Math.min(100, Math.round((report.totalEstimatedEcts / report.totalTargetEcts) * 100)) : 0;

  return (
    <SectionCard
      title="3-Year B.Sc. → European ECTS & Prerequisite Gap Mapper"
      description="Editable estimate converting your recorded subjects into EU ECTS buckets to spot Math, Stats, CS, or Lab gaps early. Always confirm official conversion & APS rules with each university."
      actions={
        <div className="flex items-center gap-2">
          <span className="goal-pill">
            <Scale className="h-3 w-3" /> {report.totalEstimatedEcts} / {report.totalTargetEcts} ECTS est.
          </span>
          <button
            type="button"
            className="btn-ghost min-h-[36px] text-xs"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? <><ChevronUp className="h-3.5 w-3.5" /> Hide mapper</> : <><ChevronDown className="h-3.5 w-3.5" /> Customize &amp; map</>}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Overall 180-ECTS Benchmark */}
        <div className="panel-subtle p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-foreground">
              Recorded credits: <span className="stat-num">{report.totalRawCredits}</span> cr ×{" "}
              <span className="stat-num">{report.multiplier}</span> ={" "}
              <span className="stat-num font-semibold text-primary">{report.totalEstimatedEcts} ECTS</span> (est.)
            </span>
            <span className="stat-num text-muted-foreground">
              {report.totalGapEcts > 0 ? `${report.totalGapEcts} ECTS remaining to target` : "Meets target total"}
            </span>
          </div>
          <ProgressBar value={overallPct} tone={report.totalGapEcts === 0 ? "teal" : "indigo"} />
        </div>

        {/* Category breakdown grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {report.categories.map((cat) => {
            const pct = cat.targetEcts > 0 ? Math.min(100, Math.round((cat.estimatedEcts / cat.targetEcts) * 100)) : cat.estimatedEcts > 0 ? 100 : 0;
            return (
              <div key={cat.id} className="panel-subtle p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span className="truncate text-xs font-medium text-foreground">{cat.label}</span>
                  </div>
                  {cat.targetEcts > 0 && (
                    cat.met ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent-amber)" }} />
                    )
                  )}
                </div>
                <div className="flex items-baseline justify-between gap-2 stat-num text-xs">
                  <span className="text-foreground font-semibold">{cat.estimatedEcts} ECTS</span>
                  <span className="text-muted-foreground">
                    {cat.targetEcts > 0 ? (cat.met ? `Target ${cat.targetEcts} met` : `Gap: ${cat.gapEcts} ECTS`) : `${cat.rawCredits} cr logged`}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full border border-border/50" style={{ background: "var(--canvas)" }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: cat.color }} />
                </div>
              </div>
            );
          })}
        </div>

        {expanded && (
          <div className="hairline pt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Credits → ECTS ratio" hint="Estimate only (e.g. 1.5 for 120 cr ≈ 180 ECTS)">
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  max="5"
                  className="field-input text-xs"
                  value={multiplier}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (v > 0) void setSetting("ects_multiplier", String(v));
                  }}
                />
              </Field>
              <Field label="Total target ECTS" hint="Typically 180 for EU 3-yr B.Sc.">
                <input
                  type="number"
                  min="60"
                  max="300"
                  className="field-input text-xs"
                  value={totalTarget}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (v > 0) void setSetting("ects_total_target", String(v));
                  }}
                />
              </Field>
              {ECTS_CATEGORIES.filter((c) => c.id === "math_stats" || c.id === "cs_bioinfo").map((cat) => (
                <Field key={cat.id} label={`Min ${cat.label} (ECTS)`}>
                  <input
                    type="number"
                    min="0"
                    className="field-input text-xs"
                    value={categoryTargets[cat.id] ?? cat.defaultTargetEcts}
                    onChange={(e) => {
                      const next = { ...categoryTargets, [cat.id]: Math.max(0, Number(e.target.value) || 0) };
                      void setSetting("ects_category_targets", JSON.stringify(next));
                    }}
                  />
                </Field>
              ))}
            </div>

            {data.Subject.length > 0 && (
              <div className="space-y-2">
                <p className="label-mono">Subject Category Mapping (override any subject)</p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {data.Subject.map((sub) => (
                    <div key={sub.id} className="panel-subtle flex items-center justify-between gap-2 px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{sub.name}</p>
                        <p className="stat-num text-[10px] text-muted-foreground">Sem {sub.semester} · {sub.credits} cr</p>
                      </div>
                      <select
                        className="field-input min-h-[34px] w-32 py-1 text-[11px]"
                        value={report.subjectAssignments[sub.id]}
                        onChange={(e) => {
                          const next = { ...overrides, [sub.id]: e.target.value as CreditCategory };
                          void setSetting("ects_subject_overrides", JSON.stringify(next));
                        }}
                      >
                        {ECTS_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>{c.label.split(" ")[0]}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </SectionCard>
  );
}
