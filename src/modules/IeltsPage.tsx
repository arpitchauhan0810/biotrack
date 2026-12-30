import React, { useMemo, useState } from "react";
import { SparklineTrend } from "@/components/common/Charts";
import { Plus, Pencil, Trash2, Languages } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { calculateIeltsOverall, VERIFICATION_OPTIONS } from "@/lib/progress";
import type { IeltsKind, IeltsRecord, VerificationStatus } from "@/types/biotrack";
import { formatDate, todayIso } from "@/lib/utils";
import { EmptyState, Field, PageHeader, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";

const EMPTY_IELTS = {
  kind: "mock" as IeltsKind,
  date: todayIso(),
  listening: "" as string | number,
  reading: "" as string | number,
  writing_task1: "" as string | number,
  writing_task2: "" as string | number,
  writing: "" as string | number,
  speaking: "" as string | number,
  target: 7.5,
  vocabulary_notes: "",
  verification: "unverified" as VerificationStatus,
  notes: "",
};

export function IeltsPage() {
  const { data, addRecord, updateRecord, deleteRecord, getSetting, setSetting, notify } = useBioTrack();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IeltsRecord | null>(null);
  const [form, setForm] = useState(EMPTY_IELTS);
  const [deleteTarget, setDeleteTarget] = useState<IeltsRecord | null>(null);

  const testDate = getSetting("ielts_test_date", "");
  const regDate = getSetting("ielts_registration_date", "");
  const targetBand = Number(getSetting("ielts_target", "7.5")) || 7.5;

  const sorted = useMemo(
    () => [...data.IeltsRecord].sort((a, b) => a.date.localeCompare(b.date)),
    [data.IeltsRecord],
  );

  const chartData = useMemo(
    () =>
      sorted.map((r) => ({
        date: formatDate(r.date).replace(/ \d{4}/, ""),
        overall: calculateIeltsOverall(r),
        listening: r.listening ?? null,
        reading: r.reading ?? null,
        writing: r.writing ?? null,
        speaking: r.speaking ?? null,
      })),
    [sorted],
  );

  const overallScores = sorted.map((r) => calculateIeltsOverall(r)).filter((n): n is number => n !== null);
  const best = overallScores.length ? Math.max(...overallScores) : null;
  const latest = overallScores.length ? overallScores[overallScores.length - 1] : null;

  const saveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const w1 = form.writing_task1 === "" ? null : Number(form.writing_task1);
    const w2 = form.writing_task2 === "" ? null : Number(form.writing_task2);
    const computedWriting =
      form.writing !== "" ? Number(form.writing) : w1 !== null && w2 !== null ? Math.round(((w1 + w2 * 2) / 3) * 2) / 2 : null;
    const payload = {
      kind: form.kind,
      date: form.date,
      listening: form.listening === "" ? null : Number(form.listening),
      reading: form.reading === "" ? null : Number(form.reading),
      writing_task1: w1,
      writing_task2: w2,
      writing: computedWriting,
      speaking: form.speaking === "" ? null : Number(form.speaking),
      target: Number(form.target) || 7.5,
      vocabulary_notes: form.vocabulary_notes.trim() || null,
      verification: form.verification,
      notes: form.notes.trim() || null,
    };
    if (editing) {
      await updateRecord("IeltsRecord", editing.id, payload);
      notify("IELTS record updated.");
    } else {
      await addRecord("IeltsRecord", payload);
      notify("IELTS record logged.");
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module J · Target Band 7.0 – 7.5"
        title="IELTS Preparation Centre"
        description="Track Listening, Reading, Writing Task 1 & Task 2 (weighted 1:2), Speaking, vocabulary notes, mock tests, and official exam dates."
        actions={
          <button className="btn-primary" onClick={() => { setEditing(null); setForm({ ...EMPTY_IELTS, target: targetBand }); setModalOpen(true); }}>
            <Plus className="h-4 w-4" /> Log practice / mock
          </button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Target Band" value={getSetting("ielts_target_range", "7.0 – 7.5")} hint="Check programme minimums" accent />
        <StatTile label="Latest Overall" value={latest !== null ? latest.toFixed(1) : "—"} hint="Auto-rounded official band rule" />
        <StatTile label="Best Overall" value={best !== null ? best.toFixed(1) : "—"} hint={`${data.IeltsRecord.length} sessions logged`} />
        <StatTile label="Official Test Date" value={testDate ? formatDate(testDate) : "Not booked"} hint={regDate ? `Registered: ${formatDate(regDate)}` : "Plan in 2027/2028"} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <SectionCard title="Band Score Trend" description="Overall score across practice, mock, and official tests" className="lg:col-span-2">
          {chartData.length === 0 ? (
            <EmptyState icon={Languages} title="No IELTS records yet" description="Log a diagnostic or mock test to start tracking your band trajectory toward 7.5." />
          ) : (
            <SparklineTrend
              points={chartData
                .filter((d): d is { date: string; overall: number; listening: number | null; reading: number | null; writing: number | null; speaking: number | null } => d.overall !== null)
                .map((d) => ({ label: d.date, value: d.overall }))}
              min={4}
              max={9}
              targetLine={targetBand}
              height={190}
            />
          )}
        </SectionCard>

        <SectionCard title="Exam Scheduling" description="Registration and official test booking dates">
          <div className="space-y-4">
            <Field label="Target band">
              <input
                type="number"
                step="0.5"
                min="4"
                max="9"
                className="field-input"
                value={targetBand}
                onChange={(e) => void setSetting("ielts_target", e.target.value)}
              />
            </Field>
            <Field label="Registration date">
              <input
                type="date"
                className="field-input"
                value={regDate}
                onChange={(e) => void setSetting("ielts_registration_date", e.target.value)}
              />
            </Field>
            <Field label="Official test date">
              <input
                type="date"
                className="field-input"
                value={testDate}
                onChange={(e) => void setSetting("ielts_test_date", e.target.value)}
              />
            </Field>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Practice, Mock & Test History">
        {sorted.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No records logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="border-b border-border/80">
                <tr>
                  <th className="table-head-cell">Date / Type</th>
                  <th className="table-head-cell">L</th>
                  <th className="table-head-cell">R</th>
                  <th className="table-head-cell">W (T1 / T2)</th>
                  <th className="table-head-cell">S</th>
                  <th className="table-head-cell">Overall</th>
                  <th className="table-head-cell">Status</th>
                  <th className="table-head-cell text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {[...sorted].reverse().map((r) => {
                  const overall = calculateIeltsOverall(r);
                  return (
                    <tr key={r.id} className="hover:bg-white/[0.02]">
                      <td className="px-3.5 py-3">
                        <p className="font-medium text-foreground">{formatDate(r.date)}</p>
                        <p className="text-xs text-muted-foreground">{r.kind.replace(/_/g, " ")}</p>
                      </td>
                      <td className="stat-num px-3.5 py-3">{r.listening ?? "—"}</td>
                      <td className="stat-num px-3.5 py-3">{r.reading ?? "—"}</td>
                      <td className="stat-num px-3.5 py-3 text-xs">
                        {r.writing ?? "—"}
                        {(r.writing_task1 || r.writing_task2) ? ` (${r.writing_task1 ?? "—"} / ${r.writing_task2 ?? "—"})` : ""}
                      </td>
                      <td className="stat-num px-3.5 py-3">{r.speaking ?? "—"}</td>
                      <td className="stat-num px-3.5 py-3 font-semibold text-primary">{overall !== null ? overall.toFixed(1) : "—"}</td>
                      <td className="px-3.5 py-3"><StatusPill status={r.verification} /></td>
                      <td className="px-3.5 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            className="btn-ghost h-8 w-8 p-0"
                            onClick={() => {
                              setEditing(r);
                              setForm({
                                kind: r.kind,
                                date: r.date,
                                listening: r.listening ?? "",
                                reading: r.reading ?? "",
                                writing_task1: r.writing_task1 ?? "",
                                writing_task2: r.writing_task2 ?? "",
                                writing: r.writing ?? "",
                                speaking: r.speaking ?? "",
                                target: r.target ?? targetBand,
                                vocabulary_notes: r.vocabulary_notes || "",
                                verification: r.verification,
                                notes: r.notes || "",
                              });
                              setModalOpen(true);
                            }}
                            aria-label="Edit IELTS record"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button className="btn-ghost h-8 w-8 p-0 text-rose-300" onClick={() => setDeleteTarget(r)} aria-label="Delete IELTS record">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit IELTS Record" : "Log IELTS Practice / Mock"} maxWidth="max-w-xl">
        <form onSubmit={saveRecord} className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <select className="field-input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as IeltsKind })}>
              <option value="practice">Practice session</option><option value="mock">Full mock test</option><option value="real_test">Official real test</option>
            </select>
          </Field>
          <Field label="Date" required><input type="date" required className="field-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <Field label="Listening (0–9)"><input type="number" step="0.5" min="0" max="9" className="field-input" value={form.listening} onChange={(e) => setForm({ ...form, listening: e.target.value })} /></Field>
          <Field label="Reading (0–9)"><input type="number" step="0.5" min="0" max="9" className="field-input" value={form.reading} onChange={(e) => setForm({ ...form, reading: e.target.value })} /></Field>
          <Field label="Writing Task 1 (0–9)"><input type="number" step="0.5" min="0" max="9" className="field-input" value={form.writing_task1} onChange={(e) => setForm({ ...form, writing_task1: e.target.value })} /></Field>
          <Field label="Writing Task 2 (0–9)"><input type="number" step="0.5" min="0" max="9" className="field-input" value={form.writing_task2} onChange={(e) => setForm({ ...form, writing_task2: e.target.value })} /></Field>
          <Field label="Overall Writing (auto if blank)"><input type="number" step="0.5" min="0" max="9" className="field-input" value={form.writing} onChange={(e) => setForm({ ...form, writing: e.target.value })} /></Field>
          <Field label="Speaking (0–9)"><input type="number" step="0.5" min="0" max="9" className="field-input" value={form.speaking} onChange={(e) => setForm({ ...form, speaking: e.target.value })} /></Field>
          <Field label="Verification" className="sm:col-span-2">
            <select className="field-input" value={form.verification} onChange={(e) => setForm({ ...form, verification: e.target.value as VerificationStatus })}>
              {VERIFICATION_OPTIONS.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          <Field label="Vocabulary & collocations" className="sm:col-span-2"><textarea rows={2} className="field-input" value={form.vocabulary_notes} onChange={(e) => setForm({ ...form, vocabulary_notes: e.target.value })} /></Field>
          <Field label="Error analysis & notes" className="sm:col-span-2"><textarea rows={2} className="field-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save record</button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        itemName={`IELTS record (${deleteTarget?.date || ""})`}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteRecord("IeltsRecord", deleteTarget.id);
            notify("IELTS record deleted.", "info");
          }
        }}
      />
    </div>
  );
}
