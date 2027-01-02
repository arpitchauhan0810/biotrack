import type { Subject } from "@/types/biotrack";

/**
 * Editable 3-year B.Sc. -> European ECTS & Prerequisite Gap Mapper.
 * IMPORTANT: Credit conversion ratios vary by university & APS/credential evaluators.
 * Always verify exact equivalence with the target admissions office.
 */

export type CreditCategory = "biology" | "math_stats" | "cs_bioinfo" | "chem_biochem" | "lab" | "other";

export interface CategoryMeta {
  id: CreditCategory;
  label: string;
  color: string;
  defaultTargetEcts: number;
}

export const ECTS_CATEGORIES: CategoryMeta[] = [
  { id: "biology", label: "Biology / Biotech Core", color: "#14b8a6", defaultTargetEcts: 60 },
  { id: "math_stats", label: "Math & Statistics", color: "#818cf8", defaultTargetEcts: 15 },
  { id: "cs_bioinfo", label: "CS & Bioinformatics", color: "#38bdf8", defaultTargetEcts: 15 },
  { id: "chem_biochem", label: "Chemistry & Biochem", color: "#f59e0b", defaultTargetEcts: 18 },
  { id: "lab", label: "Wet-Lab / Practicals", color: "#fb7185", defaultTargetEcts: 24 },
  { id: "other", label: "Languages / Electives", color: "#94a3b8", defaultTargetEcts: 0 },
];

export const DEFAULT_ECTS_MULTIPLIER = 1.5;

export function autoClassifySubject(subject: Pick<Subject, "name" | "code" | "kind">): CreditCategory {
  const txt = `${subject.name} ${subject.code || ""}`.toLowerCase();
  if (subject.kind === "practical" || /\b(lab|practical|workshop|dissertation|project)\b/.test(txt)) {
    return "lab";
  }
  if (/\b(bioinform|python|comput|algorithm|programming|data\s*struct|machine\s*learning|sql|coding|software|r\b)/.test(txt)) {
    return "cs_bioinfo";
  }
  if (/\b(math|stat|biostat|calculus|algebra|probab|quant|discrete)/.test(txt)) {
    return "math_stats";
  }
  if (/\b(biochem|chem|organic|inorganic|enzym|metabol)/.test(txt)) {
    return "chem_biochem";
  }
  if (/\b(bio|cell|gene|microb|immun|molecular|biotech|physio|botan|zool|eco|neuro|plant|animal)/.test(txt)) {
    return "biology";
  }
  return "other";
}

export interface EctsCategorySummary {
  id: CreditCategory;
  label: string;
  color: string;
  rawCredits: number;
  estimatedEcts: number;
  targetEcts: number;
  gapEcts: number;
  met: boolean;
}

export interface EctsGapReport {
  totalRawCredits: number;
  totalEstimatedEcts: number;
  totalTargetEcts: number;
  totalGapEcts: number;
  multiplier: number;
  categories: EctsCategorySummary[];
  subjectAssignments: Record<string, CreditCategory>;
}

export function buildEctsGapReport({
  subjects,
  overrides = {},
  multiplier = DEFAULT_ECTS_MULTIPLIER,
  totalTargetEcts = 180,
  categoryTargets = {},
}: {
  subjects: Subject[];
  overrides?: Record<string, CreditCategory>;
  multiplier?: number;
  totalTargetEcts?: number;
  categoryTargets?: Partial<Record<CreditCategory, number>>;
}): EctsGapReport {
  const safeMult = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : DEFAULT_ECTS_MULTIPLIER;
  const rawByCat: Record<CreditCategory, number> = {
    biology: 0,
    math_stats: 0,
    cs_bioinfo: 0,
    chem_biochem: 0,
    lab: 0,
    other: 0,
  };
  const assignments: Record<string, CreditCategory> = {};

  let totalRaw = 0;
  for (const s of subjects) {
    const cr = Math.max(0, Number(s.credits) || 0);
    const cat = overrides[s.id] || autoClassifySubject(s);
    assignments[s.id] = cat;
    rawByCat[cat] += cr;
    totalRaw += cr;
  }

  const totalEst = Number((totalRaw * safeMult).toFixed(1));
  const categories: EctsCategorySummary[] = ECTS_CATEGORIES.map((meta) => {
    const raw = rawByCat[meta.id];
    const est = Number((raw * safeMult).toFixed(1));
    const target = Math.max(0, categoryTargets[meta.id] ?? meta.defaultTargetEcts);
    const gap = Number(Math.max(0, target - est).toFixed(1));
    return {
      id: meta.id,
      label: meta.label,
      color: meta.color,
      rawCredits: raw,
      estimatedEcts: est,
      targetEcts: target,
      gapEcts: gap,
      met: est >= target,
    };
  });

  return {
    totalRawCredits: totalRaw,
    totalEstimatedEcts: totalEst,
    totalTargetEcts,
    totalGapEcts: Number(Math.max(0, totalTargetEcts - totalEst).toFixed(1)),
    multiplier: safeMult,
    categories,
    subjectAssignments: assignments,
  };
}
