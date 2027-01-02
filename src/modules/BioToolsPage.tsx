import React, { useMemo, useState } from "react";
import { Dna, Beaker, Activity, Copy, Check } from "lucide-react";
import {
  analyzeDna,
  computeDilutionV1,
  computeMolarityMassGrams,
  computeQpcrDdct,
  computeSerialDilution,
  findOrfs,
  translateFrame,
} from "@/lib/bioTools";
import { Field, PageHeader, SectionCard, StatTile } from "@/components/common/ui";

const SAMPLE_FASTA = `>Sample_Bacterial_Fragment
ATGGCCATTGTAATGGGCCGCTGAAAGGGTGCCCGATAGATGAAAGCCCTGCTGACCGGCGGCTACTAA`;

const UNIT_FACTOR_M: Record<string, number> = {
  M: 1,
  mM: 1e-3,
  uM: 1e-6,
  nM: 1e-9,
  X: 1,
};

export function BioToolsPage() {
  const [tab, setTab] = useState<"dna" | "wetlab" | "qpcr">("dna");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // --- DNA / FASTA Analyzer ---
  const [fastaInput, setFastaInput] = useState(SAMPLE_FASTA);
  const [minOrfAa, setMinOrfAa] = useState(6);

  const dna = useMemo(() => analyzeDna(fastaInput), [fastaInput]);
  const orfs = useMemo(() => findOrfs(fastaInput, Math.max(1, minOrfAa)), [fastaInput, minOrfAa]);
  const frame1Protein = useMemo(() => translateFrame(dna.cleanSequence, 0), [dna.cleanSequence]);

  // --- Molarity & Dilution Calculators ---
  const [molTarget, setMolTarget] = useState(0.5); // M
  const [molUnit, setMolUnit] = useState("mM");
  const [molVolumeMl, setMolVolumeMl] = useState(100);
  const [molMw, setMolMw] = useState(58.44); // NaCl

  const [c1, setC1] = useState(10);
  const [c1Unit, setC1Unit] = useState("X");
  const [c2, setC2] = useState(1);
  const [c2Unit, setC2Unit] = useState("X");
  const [v2Ml, setV2Ml] = useState(500);

  const [serialFactor, setSerialFactor] = useState(10);
  const [serialSteps, setSerialSteps] = useState(5);
  const [serialFinalUl, setSerialFinalUl] = useState(1000);

  const massGrams = useMemo(() => {
    const m = molTarget * (UNIT_FACTOR_M[molUnit] || 1);
    return computeMolarityMassGrams(m, molVolumeMl / 1000, molMw);
  }, [molTarget, molUnit, molVolumeMl, molMw]);

  const dilutionV1Ml = useMemo(() => {
    const c1Norm = c1 * (UNIT_FACTOR_M[c1Unit] || 1);
    const c2Norm = c2 * (UNIT_FACTOR_M[c2Unit] || 1);
    return computeDilutionV1(c1Norm, c2Norm, v2Ml);
  }, [c1, c1Unit, c2, c2Unit, v2Ml]);

  const serialTable = useMemo(
    () => computeSerialDilution(serialFactor, serialSteps, serialFinalUl),
    [serialFactor, serialSteps, serialFinalUl],
  );

  // --- qPCR ΔΔCt Calculator ---
  const [ctrlGoi, setCtrlGoi] = useState(24.5);
  const [ctrlRef, setCtrlRef] = useState(19.2);
  const [trtGoi, setTrtGoi] = useState(21.8);
  const [trtRef, setTrtRef] = useState(19.4);

  const qpcr = useMemo(
    () => computeQpcrDdct({ controlGoi: ctrlGoi, controlRef: ctrlRef, treatedGoi: trtGoi, treatedRef: trtRef }),
    [ctrlGoi, ctrlRef, trtGoi, trtRef],
  );

  const copyText = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const totalBases = Math.max(1, dna.length);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Offline Utility Belt · Wet-Lab & Dry-Lab"
        title="Bio Lab Tools"
        description="100% offline, instant calculators engineered for daily biotechnology & bioinformatics coursework and lab bench prep."
        actions={
          <div className="inline-flex rounded-xl border border-border bg-secondary p-1 text-xs">
            {([
              { id: "dna", label: "DNA / FASTA", icon: Dna },
              { id: "wetlab", label: "Solutions", icon: Beaker },
              { id: "qpcr", label: "qPCR ΔΔCt", icon: Activity },
            ] as const).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 font-medium ${
                    tab === t.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {t.label}
                </button>
              );
            })}
          </div>
        }
      />

      {tab === "dna" && (
        <div className="space-y-5">
          <div className="bt-stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile label="Sequence Length" value={`${dna.length} bp`} hint={dna.header} tone="teal" accent />
            <StatTile label="GC Content" value={`${dna.gcPercent}%`} hint={`AT: ${dna.atPercent}%`} tone="sky" ring={dna.gcPercent} />
            <StatTile label="Est. Oligo Tm" value={dna.tmCelsius !== null ? `${dna.tmCelsius}°C` : "—"} hint="Wallace / basic GC rule" tone="amber" />
            <StatTile label="Est. dsDNA MW" value={`${dna.mwKda} kDa`} hint={`${orfs.length} ORF${orfs.length === 1 ? "" : "s"} found`} tone="indigo" />
          </div>

          <SectionCard
            title="FASTA / Nucleotide Input"
            description="Paste raw DNA/RNA or FASTA text. Headers (>...) and whitespace are parsed automatically."
            actions={
              <div className="flex items-center gap-2 text-xs">
                <img src="./images/icons/biotech.png" alt="" aria-hidden="true" className="bt-cutout hidden h-9 w-9 sm:block" />
                <label className="flex items-center gap-1.5 text-muted-foreground">
                  Min ORF (aa)
                  <input
                    type="number"
                    min={1}
                    max={500}
                    className="field-input min-h-[34px] w-16 py-1 text-xs"
                    value={minOrfAa}
                    onChange={(e) => setMinOrfAa(Number(e.target.value) || 6)}
                  />
                </label>
              </div>
            }
          >
            <textarea
              rows={4}
              className="field-input font-mono text-xs"
              value={fastaInput}
              onChange={(e) => setFastaInput(e.target.value)}
              placeholder=">Seq1&#10;ATGGCCATTGTA..."
            />
            {dna.invalidChars > 0 && (
              <p className="mt-2 text-xs" style={{ color: "var(--accent-amber)" }}>
                Ignored {dna.invalidChars} non-IUPAC character{dna.invalidChars === 1 ? "" : "s"}.
              </p>
            )}

            {/* Nucleotide composition stacked bar */}
            <div className="mt-4 space-y-2">
              <div className="flex h-3 w-full overflow-hidden rounded-full border border-border/60">
                <div style={{ width: `${(dna.counts.A / totalBases) * 100}%`, backgroundColor: "#059669" }} title={`A: ${dna.counts.A}`} />
                <div style={{ width: `${(dna.counts.T / totalBases) * 100}%`, backgroundColor: "#e11d48" }} title={`T: ${dna.counts.T}`} />
                <div style={{ width: `${(dna.counts.G / totalBases) * 100}%`, backgroundColor: "#1d4ed8" }} title={`G: ${dna.counts.G}`} />
                <div style={{ width: `${(dna.counts.C / totalBases) * 100}%`, backgroundColor: "#e5a92a" }} title={`C: ${dna.counts.C}`} />
                {dna.counts.other > 0 && (
                  <div style={{ width: `${(dna.counts.other / totalBases) * 100}%`, backgroundColor: "#94a3b8" }} title={`Other: ${dna.counts.other}`} />
                )}
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] font-mono text-muted-foreground">
                <span><span className="inline-block h-2 w-2 rounded-full bg-[#059669] mr-1" />A: {dna.counts.A}</span>
                <span><span className="inline-block h-2 w-2 rounded-full bg-[#e11d48] mr-1" />T: {dna.counts.T}</span>
                <span><span className="inline-block h-2 w-2 rounded-full bg-[#1d4ed8] mr-1" />G: {dna.counts.G}</span>
                <span><span className="inline-block h-2 w-2 rounded-full bg-[#e5a92a] mr-1" />C: {dna.counts.C}</span>
                {dna.counts.other > 0 && <span>Other: {dna.counts.other}</span>}
              </div>
            </div>
          </SectionCard>

          <div className="grid gap-5 lg:grid-cols-2">
            {[
              { key: "revcomp", title: "Reverse Complement (5'→3')", value: dna.reverseComplement },
              { key: "rna", title: "RNA Transcript (mRNA)", value: dna.rna },
              { key: "comp", title: "Complement (3'→5')", value: dna.complement },
              { key: "aa", title: "Translation (Frame +1)", value: frame1Protein },
            ].map((out) => (
              <SectionCard
                key={out.key}
                title={out.title}
                actions={
                  <button type="button" className="btn-ghost min-h-[34px] text-xs" onClick={() => copyText(out.key, out.value)}>
                    {copiedKey === out.key ? <><Check className="h-3.5 w-3.5 text-primary" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
                  </button>
                }
              >
                <p className="panel-subtle break-all p-3 font-mono text-xs text-foreground">
                  {out.value || "—"}
                </p>
              </SectionCard>
            ))}
          </div>

          <SectionCard title={`Detected Open Reading Frames (${orfs.length})`} description="Scans all 6 frames (+1/+2/+3 and -1/-2/-3) from ATG to TAA/TAG/TGA.">
            {orfs.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">No ORFs meeting the minimum length threshold.</p>
            ) : (
              <div className="space-y-2">
                {orfs.slice(0, 12).map((o, i) => (
                  <div key={`${o.frame}_${o.startPos}_${i}`} className="panel-subtle flex flex-col gap-1.5 p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="goal-pill">Frame {o.frame} · {o.aaLength} aa ({o.ntLength} nt)</span>
                      <span className="stat-num text-muted-foreground">{o.startPos} → {o.endPos}</span>
                    </div>
                    <p className="break-all font-mono text-[11px] text-foreground">{o.protein}</p>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {tab === "wetlab" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <SectionCard title="Molarity Mass Calculator" description="g = Molarity (mol/L) × Volume (L) × Molecular Weight (g/mol)">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Field label="Target concentration">
                  <input type="number" step="any" className="field-input text-xs" value={molTarget} onChange={(e) => setMolTarget(Number(e.target.value) || 0)} />
                </Field>
                <Field label="Unit">
                  <select className="field-input text-xs" value={molUnit} onChange={(e) => setMolUnit(e.target.value)}>
                    <option value="M">M</option>
                    <option value="mM">mM</option>
                    <option value="uM">µM</option>
                    <option value="nM">nM</option>
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Final volume (mL)">
                  <input type="number" step="any" className="field-input text-xs" value={molVolumeMl} onChange={(e) => setMolVolumeMl(Number(e.target.value) || 0)} />
                </Field>
                <Field label="MW (g/mol)">
                  <input type="number" step="any" className="field-input text-xs" value={molMw} onChange={(e) => setMolMw(Number(e.target.value) || 0)} />
                </Field>
              </div>
              <div className="panel-hero p-4 text-center">
                <p className="label-mono">Mass to Weigh</p>
                <p className="stat-num mt-1 text-3xl font-semibold bt-gradient-text">
                  {massGrams !== null
                    ? massGrams >= 1
                      ? `${massGrams.toFixed(4)} g`
                      : `${(massGrams * 1000).toFixed(3)} mg`
                    : "—"}
                </p>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Dilution Calculator (C₁V₁ = C₂V₂)" description="Supports stock buffers (e.g. 10X → 1X) or molar units.">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Field label="Stock C₁"><input type="number" step="any" className="field-input text-xs" value={c1} onChange={(e) => setC1(Number(e.target.value) || 0)} /></Field>
                <Field label="Unit">
                  <select className="field-input text-xs" value={c1Unit} onChange={(e) => setC1Unit(e.target.value)}>
                    <option value="X">X</option><option value="M">M</option><option value="mM">mM</option><option value="uM">µM</option><option value="nM">nM</option>
                  </select>
                </Field>
                <Field label="Target C₂"><input type="number" step="any" className="field-input text-xs" value={c2} onChange={(e) => setC2(Number(e.target.value) || 0)} /></Field>
                <Field label="Unit">
                  <select className="field-input text-xs" value={c2Unit} onChange={(e) => setC2Unit(e.target.value)}>
                    <option value="X">X</option><option value="M">M</option><option value="mM">mM</option><option value="uM">µM</option><option value="nM">nM</option>
                  </select>
                </Field>
              </div>
              <Field label="Final volume V₂ (mL)">
                <input type="number" step="any" className="field-input text-xs" value={v2Ml} onChange={(e) => setV2Ml(Number(e.target.value) || 0)} />
              </Field>
              <div className="panel-hero p-4 text-center">
                <p className="label-mono">Take Stock V₁ + Diluent</p>
                <p className="stat-num mt-1 text-2xl font-semibold bt-gradient-text">
                  {dilutionV1Ml !== null && dilutionV1Ml <= v2Ml
                    ? `${dilutionV1Ml.toFixed(2)} mL stock + ${(v2Ml - dilutionV1Ml).toFixed(2)} mL buffer`
                    : "Check C₁ ≥ C₂"}
                </p>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Serial Dilution Planner" description="Generate tube-by-tube transfer volumes for CFU plating or standard curves." className="lg:col-span-2">
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <Field label="Dilution factor (per step)"><input type="number" min="2" className="field-input text-xs" value={serialFactor} onChange={(e) => setSerialFactor(Number(e.target.value) || 10)} /></Field>
              <Field label="Number of tubes (max 12)"><input type="number" min="1" max="12" className="field-input text-xs" value={serialSteps} onChange={(e) => setSerialSteps(Number(e.target.value) || 5)} /></Field>
              <Field label="Final volume per tube (µL)"><input type="number" min="10" className="field-input text-xs" value={serialFinalUl} onChange={(e) => setSerialFinalUl(Number(e.target.value) || 1000)} /></Field>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {serialTable.map((step) => (
                <div key={step.tube} className="panel-subtle p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">Tube {step.tube}</span>
                    <span className="goal-pill">{step.label}</span>
                  </div>
                  <p className="stat-num text-muted-foreground">+{step.transferVolumeUl} µL prev</p>
                  <p className="stat-num text-muted-foreground">+{step.diluentVolumeUl} µL diluent</p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {tab === "qpcr" && (
        <SectionCard title="qPCR Comparative Ct (2⁻ΔΔCt) Calculator" description="Estimate relative gene expression fold change between control and treated conditions.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Control — Gene of Interest (Ct)"><input type="number" step="0.01" className="field-input" value={ctrlGoi} onChange={(e) => setCtrlGoi(Number(e.target.value) || 0)} /></Field>
            <Field label="Control — Housekeeping Ref (Ct)"><input type="number" step="0.01" className="field-input" value={ctrlRef} onChange={(e) => setCtrlRef(Number(e.target.value) || 0)} /></Field>
            <Field label="Treated — Gene of Interest (Ct)"><input type="number" step="0.01" className="field-input" value={trtGoi} onChange={(e) => setTrtGoi(Number(e.target.value) || 0)} /></Field>
            <Field label="Treated — Housekeeping Ref (Ct)"><input type="number" step="0.01" className="field-input" value={trtRef} onChange={(e) => setTrtRef(Number(e.target.value) || 0)} /></Field>
          </div>
          {qpcr && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile label="ΔCt (Control)" value={qpcr.deltaCtControl} hint="GOI − Ref" tone="teal" />
              <StatTile label="ΔCt (Treated)" value={qpcr.deltaCtTreated} hint="GOI − Ref" tone="sky" />
              <StatTile label="ΔΔCt" value={qpcr.deltaDeltaCt} hint="ΔCt(Treated) − ΔCt(Control)" tone="indigo" />
              <StatTile
                label="Fold Change (2⁻ΔΔCt)"
                value={`${qpcr.foldChange}×`}
                hint={qpcr.foldChange > 1 ? "Upregulated vs control" : qpcr.foldChange < 1 ? "Downregulated vs control" : "No change"}
                tone="amber"
                accent
              />
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
}
