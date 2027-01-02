import React, { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, ExternalLink, Download, Calculator } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { VERIFICATION_OPTIONS } from "@/lib/progress";
import type { FundingType, Scholarship, ScholarshipStatus, VerificationStatus } from "@/types/biotrack";
import { exportCsv, formatDate, safeUrl } from "@/lib/utils";
import { Field, PageHeader, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";

const EMPTY_SCHOLARSHIP = {
  name: "",
  provider: "",
  country: "",
  funding_type: "fully_funded" as FundingType,
  eligibility: "Verify on the official page",
  nationality: "International (verify)",
  tuition_coverage: "Verify",
  monthly_allowance: "" as string | number,
  travel_funding: "Verify",
  window_open: "",
  window_close: "",
  documents: "",
  recommendation_letters: "",
  sop_notes: "",
  status: "researching" as ScholarshipStatus,
  verification: "unverified" as VerificationStatus,
  interview_date: "",
  result_date: "",
  url: "",
  notes: "",
};

export function ScholarshipsPage() {
  const { data, addRecord, updateRecord, deleteRecord, getSetting, notify } = useBioTrack();
  const [filterType, setFilterType] = useState<"all" | FundingType>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Scholarship | null>(null);
  const [form, setForm] = useState(EMPTY_SCHOLARSHIP);
  const [deleteTarget, setDeleteTarget] = useState<Scholarship | null>(null);

  // Interactive funding gap calculator
  const [calcMonths, setCalcMonths] = useState(24);
  const [calcAnnualTuition, setCalcAnnualTuition] = useState(12000);
  const [calcMonthlyLiving, setCalcMonthlyLiving] = useState(1000);
  const [calcAwardId, setCalcAwardId] = useState<string>(data.Scholarship[0]?.id || "");

  const filtered = useMemo(
    () => data.Scholarship.filter((s) => filterType === "all" || s.funding_type === filterType),
    [data.Scholarship, filterType],
  );

  const effectiveAwardId = data.Scholarship.some((s) => s.id === calcAwardId)
    ? calcAwardId
    : data.Scholarship[0]?.id || "";
  const selectedAward = data.Scholarship.find((s) => s.id === effectiveAwardId) || null;
  const totalLivingCost = calcMonths * calcMonthlyLiving;
  const totalTuitionCost = (calcMonths / 12) * calcAnnualTuition;
  const totalCost = totalLivingCost + totalTuitionCost;
  const awardMonthly = Number(selectedAward?.monthly_allowance) || 0;
  const awardCoversTuition = selectedAward?.funding_type === "fully_funded" || selectedAward?.funding_type === "tuition_only";
  const coveredAmount = (awardCoversTuition ? totalTuitionCost : 0) + awardMonthly * calcMonths;
  const fundingGap = Math.max(0, totalCost - coveredAmount);

  const saveScholarship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      name: form.name.trim(),
      provider: form.provider.trim() || null,
      country: form.country.trim() || null,
      funding_type: form.funding_type,
      eligibility: form.eligibility.trim() || null,
      nationality: form.nationality.trim() || null,
      tuition_coverage: form.tuition_coverage.trim() || null,
      monthly_allowance: form.monthly_allowance === "" ? null : Number(form.monthly_allowance),
      travel_funding: form.travel_funding.trim() || null,
      window_open: form.window_open || null,
      window_close: form.window_close || null,
      documents: form.documents.trim() || null,
      recommendation_letters: form.recommendation_letters.trim() || null,
      sop_notes: form.sop_notes.trim() || null,
      status: form.status,
      verification: form.verification,
      interview_date: form.interview_date || null,
      result_date: form.result_date || null,
      url: form.url.trim() || null,
      notes: form.notes.trim() || null,
    };
    if (editing) {
      await updateRecord("Scholarship", editing.id, payload);
      notify("Scholarship updated.");
    } else {
      await addRecord("Scholarship", payload);
      notify("Scholarship added.");
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module I · Funding Strategy"
        title="Scholarship Manager"
        description={getSetting("funding_requirement", "Track fully funded, tuition-only, and partial awards. Tuition-fee waiver alone is flagged against your living cost requirement.")}
        actions={
          <>
            <button className="btn-secondary" onClick={() => exportCsv("biotrack-scholarships.csv", data.Scholarship)}><Download className="h-4 w-4" /> CSV</button>
            <button className="btn-primary" onClick={() => { setEditing(null); setForm(EMPTY_SCHOLARSHIP); setModalOpen(true); }}><Plus className="h-4 w-4" /> Add scholarship</button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Fully Funded" value={data.Scholarship.filter((s) => s.funding_type === "fully_funded").length} hint="Covers tuition + living" accent />
        <StatTile label="Tuition Only" value={data.Scholarship.filter((s) => s.funding_type === "tuition_only").length} hint="Needs separate living grant" />
        <StatTile label="Partial Awards" value={data.Scholarship.filter((s) => s.funding_type === "partial").length} hint="Verify exact gap amount" />
        <StatTile label="Active / Awarded" value={data.Scholarship.filter((s) => ["preparing", "submitted", "interview", "awarded"].includes(s.status)).length} hint={`${data.Scholarship.length} total tracked`} />
      </div>

      {/* Funding Calculator */}
      <SectionCard
        title="Funding Coverage Calculator"
        description="Estimate out-of-pocket gap in EUR (or your chosen currency) distinguishing fully funded vs tuition-only vs partial awards."
        actions={<Calculator className="h-4 w-4 text-primary" />}
      >
        <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Award to evaluate">
            <select className="field-input" value={effectiveAwardId} onChange={(e) => setCalcAwardId(e.target.value)}>
              <option value="">Select scholarship…</option>
              {data.Scholarship.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.funding_type.replace(/_/g, " ")})</option>)}
            </select>
          </Field>
          <Field label="Programme duration (months)">
            <input type="number" min="1" className="field-input" value={calcMonths} onChange={(e) => setCalcMonths(Number(e.target.value) || 0)} />
          </Field>
          <Field label="Annual tuition (EUR)">
            <input type="number" min="0" className="field-input" value={calcAnnualTuition} onChange={(e) => setCalcAnnualTuition(Number(e.target.value) || 0)} />
          </Field>
          <Field label="Monthly living cost (EUR)">
            <input type="number" min="0" className="field-input" value={calcMonthlyLiving} onChange={(e) => setCalcMonthlyLiving(Number(e.target.value) || 0)} />
          </Field>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <div className="panel-subtle p-3">
            <p className="label-mono">Total 2-Yr Cost</p>
            <p className="stat-num mt-1 text-lg font-semibold">€{totalCost.toLocaleString()}</p>
          </div>
          <div className="panel-subtle p-3">
            <p className="label-mono">Classification</p>
            <div className="mt-1.5">
              {selectedAward ? <StatusPill status={selectedAward.funding_type} /> : <span className="text-xs text-muted-foreground">—</span>}
            </div>
          </div>
          <div className="panel-subtle p-3">
            <p className="label-mono">Estimated Covered</p>
            <p className="stat-num mt-1 text-lg font-semibold text-primary">€{coveredAmount.toLocaleString()}</p>
            <p className="text-[10px] text-muted-foreground">{awardMonthly ? `€${awardMonthly}/mo allowance` : "Set monthly allowance on card"}</p>
          </div>
          <div className="panel-subtle p-3">
            <p className="label-mono">Estimated Gap</p>
            <p className={`stat-num mt-1 text-lg font-semibold ${fundingGap > 0 ? "text-amber-300" : "text-emerald-300"}`}>
              €{fundingGap.toLocaleString()}
            </p>
            <p className="text-[10px] text-muted-foreground">{fundingGap === 0 ? "Meets full-funding goal" : "Requires extra funding"}</p>
          </div>
        </div>
      </SectionCard>

      <div className="flex flex-wrap gap-2">
        {(["all", "fully_funded", "tuition_only", "partial"] as const).map((t) => (
          <button
            key={t}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${filterType === t ? "border-primary/50 bg-primary/15 text-primary" : "border-border bg-secondary/60 text-muted-foreground hover:text-foreground"}`}
            onClick={() => setFilterType(t)}
          >
            {t === "all" ? "All awards" : t.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {filtered.map((s) => {
          const link = safeUrl(s.url);
          return (
            <article key={s.id} className="panel min-w-0 p-5 space-y-3">
              <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="break-words text-base font-semibold text-foreground">{s.name}</h2>
                  <p className="text-xs text-muted-foreground">{s.provider || "Provider TBD"} · {s.country || "International"}</p>
                </div>
                <div className="flex shrink-0 gap-0.5">
                  <button
                    className="btn-ghost h-8 w-8 p-0"
                    onClick={() => {
                      setEditing(s);
                      setForm({
                        name: s.name,
                        provider: s.provider || "",
                        country: s.country || "",
                        funding_type: s.funding_type,
                        eligibility: s.eligibility || "",
                        nationality: s.nationality || "",
                        tuition_coverage: s.tuition_coverage || "",
                        monthly_allowance: s.monthly_allowance ?? "",
                        travel_funding: s.travel_funding || "",
                        window_open: s.window_open || "",
                        window_close: s.window_close || "",
                        documents: s.documents || "",
                        recommendation_letters: s.recommendation_letters || "",
                        sop_notes: s.sop_notes || "",
                        status: s.status,
                        verification: s.verification,
                        interview_date: s.interview_date || "",
                        result_date: s.result_date || "",
                        url: s.url || "",
                        notes: s.notes || "",
                      });
                      setModalOpen(true);
                    }}
                    aria-label={`Edit ${s.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button className="btn-ghost h-8 w-8 p-0 text-rose-300" onClick={() => setDeleteTarget(s)} aria-label={`Delete ${s.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <StatusPill status={s.funding_type} />
                <StatusPill status={s.status} />
                <StatusPill status={s.verification} />
              </div>

              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <div className="panel-subtle p-2.5"><span className="label-mono block">Tuition / Travel</span><span className="text-muted-foreground">{s.tuition_coverage || "Verify"} · {s.travel_funding || "Verify"}</span></div>
                <div className="panel-subtle p-2.5"><span className="label-mono block">Monthly Allowance</span><span className="stat-num text-foreground">{s.monthly_allowance ? `€${s.monthly_allowance}/mo` : "Not entered"}</span></div>
                <div className="panel-subtle p-2.5 sm:col-span-2"><span className="label-mono block">Eligibility & Nationality</span><span className="text-muted-foreground">{s.eligibility || "Verify"} — {s.nationality || "Verify"}</span></div>
              </div>

              {(s.window_open || s.window_close || s.interview_date || s.result_date) && (
                <p className="text-xs text-muted-foreground stat-num">
                  Window: {formatDate(s.window_open)} → {formatDate(s.window_close)}
                  {s.interview_date ? ` · Interview: ${formatDate(s.interview_date)}` : ""}
                  {s.result_date ? ` · Result: ${formatDate(s.result_date)}` : ""}
                </p>
              )}

              <div className="flex min-w-0 items-center justify-between gap-2 text-xs pt-1">
                <span className="min-w-0 flex-1 truncate text-muted-foreground/85">{s.documents || "Verify documents"}</span>
                {link && (
                  <a href={link} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-primary hover:underline">
                    Official page <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Scholarship" : "Add Scholarship"} maxWidth="max-w-2xl">
        <form onSubmit={saveScholarship} className="grid gap-4 sm:grid-cols-2">
          <Field label="Scholarship name" required className="sm:col-span-2"><input className="field-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Provider"><input className="field-input" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} /></Field>
          <Field label="Country / Region"><input className="field-input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></Field>
          <Field label="Funding classification">
            <select className="field-input" value={form.funding_type} onChange={(e) => setForm({ ...form, funding_type: e.target.value as FundingType })}>
              <option value="fully_funded">Fully funded (tuition + living)</option>
              <option value="tuition_only">Tuition only</option>
              <option value="partial">Partial funding</option>
            </select>
          </Field>
          <Field label="Monthly allowance (EUR)"><input type="number" min="0" className="field-input" value={form.monthly_allowance} onChange={(e) => setForm({ ...form, monthly_allowance: e.target.value })} /></Field>
          <Field label="Status">
            <select className="field-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ScholarshipStatus })}>
              {["researching", "preparing", "submitted", "interview", "awarded", "rejected"].map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </Field>
          <Field label="Verification">
            <select className="field-input" value={form.verification} onChange={(e) => setForm({ ...form, verification: e.target.value as VerificationStatus })}>
              {VERIFICATION_OPTIONS.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          <Field label="Tuition coverage"><input className="field-input" value={form.tuition_coverage} onChange={(e) => setForm({ ...form, tuition_coverage: e.target.value })} /></Field>
          <Field label="Travel funding"><input className="field-input" value={form.travel_funding} onChange={(e) => setForm({ ...form, travel_funding: e.target.value })} /></Field>
          <Field label="Application window opens"><input type="date" className="field-input" value={form.window_open} onChange={(e) => setForm({ ...form, window_open: e.target.value })} /></Field>
          <Field label="Application window closes"><input type="date" className="field-input" value={form.window_close} onChange={(e) => setForm({ ...form, window_close: e.target.value })} /></Field>
          <Field label="Interview date"><input type="date" className="field-input" value={form.interview_date} onChange={(e) => setForm({ ...form, interview_date: e.target.value })} /></Field>
          <Field label="Result date"><input type="date" className="field-input" value={form.result_date} onChange={(e) => setForm({ ...form, result_date: e.target.value })} /></Field>
          <Field label="Official URL" className="sm:col-span-2"><input className="field-input" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></Field>
          <Field label="Eligibility" className="sm:col-span-2"><input className="field-input" value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} /></Field>
          <Field label="Nationality restrictions" className="sm:col-span-2"><input className="field-input" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} /></Field>
          <Field label="Required documents" className="sm:col-span-2"><textarea rows={2} className="field-input" value={form.documents} onChange={(e) => setForm({ ...form, documents: e.target.value })} /></Field>
          <Field label="Recommendation letters"><input className="field-input" value={form.recommendation_letters} onChange={(e) => setForm({ ...form, recommendation_letters: e.target.value })} /></Field>
          <Field label="SOP notes"><input className="field-input" value={form.sop_notes} onChange={(e) => setForm({ ...form, sop_notes: e.target.value })} /></Field>
          <Field label="Notes" className="sm:col-span-2"><textarea rows={2} className="field-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save scholarship</button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        itemName={deleteTarget?.name || ""}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteRecord("Scholarship", deleteTarget.id);
            notify("Scholarship deleted.", "info");
          }
        }}
      />
    </div>
  );
}
