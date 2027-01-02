import React, { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, ExternalLink, Download, ShieldCheck, ShieldAlert } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import type { University, UniversityStatus } from "@/types/biotrack";
import { exportCsv, formatDate, safeUrl } from "@/lib/utils";
import { Field, PageHeader, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";
import { EctsGapPanel } from "@/components/study-abroad/EctsGapPanel";

const EMPTY_UNI = {
  name: "",
  country: "Germany",
  programme: "M.Sc. Bioinformatics",
  duration: "2 years",
  language: "English",
  tuition: "Verify on the official programme page",
  living_cost: "Verify",
  deadline: "",
  url: "",
  eligibility: "Three-year bachelor's — verify credit equivalence on the official page",
  credits_required: "Verify",
  math_requirement: "Verify",
  cs_requirement: "Verify",
  ielts_requirement: "Verify",
  status: "researching" as UniversityStatus,
  verified: false,
  notes: "",
};

export function StudyAbroadPage() {
  const { data, addRecord, updateRecord, deleteRecord, notify } = useBioTrack();
  const [countryFilter, setCountryFilter] = useState("all");
  const [verifiedFilter, setVerifiedFilter] = useState<"all" | "verified" | "unverified">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<University | null>(null);
  const [form, setForm] = useState(EMPTY_UNI);
  const [deleteTarget, setDeleteTarget] = useState<University | null>(null);

  const countries = useMemo(
    () => Array.from(new Set(data.University.map((u) => u.country))).sort(),
    [data.University],
  );

  const filtered = useMemo(
    () =>
      data.University.filter((u) => {
        if (countryFilter !== "all" && u.country !== countryFilter) return false;
        if (verifiedFilter === "verified" && !u.verified) return false;
        if (verifiedFilter === "unverified" && u.verified) return false;
        return true;
      }),
    [data.University, countryFilter, verifiedFilter],
  );

  const saveUni = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.programme.trim()) return;
    const payload = {
      name: form.name.trim(),
      country: form.country.trim(),
      programme: form.programme.trim(),
      duration: form.duration.trim() || null,
      language: form.language.trim() || null,
      tuition: form.tuition.trim() || null,
      living_cost: form.living_cost.trim() || null,
      deadline: form.deadline || null,
      url: form.url.trim() || null,
      eligibility: form.eligibility.trim() || null,
      credits_required: form.credits_required.trim() || null,
      math_requirement: form.math_requirement.trim() || null,
      cs_requirement: form.cs_requirement.trim() || null,
      ielts_requirement: form.ielts_requirement.trim() || null,
      status: form.status,
      verified: form.verified,
      notes: form.notes.trim() || null,
    };
    if (editing) {
      await updateRecord("University", editing.id, payload);
      notify("Programme updated.");
    } else {
      await addRecord("University", payload);
      notify("Programme added.");
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module H · International Master's (2028–2029 Cycle)"
        title="Study Abroad Manager"
        description="No admission requirements are invented. Every seeded programme starts unverified until you confirm it directly on the official university page."
        actions={
          <>
            <button className="btn-secondary" onClick={() => exportCsv("biotrack-universities.csv", data.University)}><Download className="h-4 w-4" /> CSV</button>
            <button className="btn-primary" onClick={() => { setEditing(null); setForm(EMPTY_UNI); setModalOpen(true); }}><Plus className="h-4 w-4" /> Add programme</button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Programmes" value={data.University.length} hint={`${countries.length} countries`} accent />
        <StatTile label="Source Verified" value={data.University.filter((u) => u.verified).length} hint="Confirmed on official pages" />
        <StatTile label="Needs Verification" value={data.University.filter((u) => !u.verified).length} hint="Check 3-yr bachelor's & ECTS rules" />
        <StatTile label="Submitted / Admitted" value={data.University.filter((u) => ["submitted", "interview", "admitted"].includes(u.status)).length} hint="Active applications" />
      </div>

      <EctsGapPanel />

      <SectionCard>
        <div className="flex flex-wrap gap-3">
          <select className="field-input w-auto" value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)}>
            <option value="all">All countries</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="field-input w-auto" value={verifiedFilter} onChange={(e) => setVerifiedFilter(e.target.value as typeof verifiedFilter)}>
            <option value="all">All verification states</option>
            <option value="verified">Source verified</option>
            <option value="unverified">Pending verification</option>
          </select>
        </div>
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        {filtered.map((u) => {
          const link = safeUrl(u.url);
          return (
            <article key={u.id} className="panel min-w-0 p-5 space-y-3">
              <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="break-words text-base font-semibold text-foreground">{u.name}</h2>
                  <p className="text-xs text-muted-foreground">{u.programme} · {u.country} · {u.duration || "—"} · {u.language || "—"}</p>
                </div>
                <div className="flex shrink-0 gap-0.5">
                  <button
                    className={`btn-ghost h-8 w-8 p-0 ${u.verified ? "text-emerald-300" : "text-amber-300"}`}
                    onClick={() => updateRecord("University", u.id, { verified: !u.verified })}
                    title={u.verified ? "Verified on official source" : "Click to mark source verified"}
                    aria-label={`Toggle verification for ${u.name}`}
                  >
                    {u.verified ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
                  </button>
                  <button
                    className="btn-ghost h-8 w-8 p-0"
                    onClick={() => {
                      setEditing(u);
                      setForm({
                        name: u.name,
                        country: u.country,
                        programme: u.programme,
                        duration: u.duration || "",
                        language: u.language || "",
                        tuition: u.tuition || "",
                        living_cost: u.living_cost || "",
                        deadline: u.deadline || "",
                        url: u.url || "",
                        eligibility: u.eligibility || "",
                        credits_required: u.credits_required || "",
                        math_requirement: u.math_requirement || "",
                        cs_requirement: u.cs_requirement || "",
                        ielts_requirement: u.ielts_requirement || "",
                        status: u.status,
                        verified: u.verified,
                        notes: u.notes || "",
                      });
                      setModalOpen(true);
                    }}
                    aria-label={`Edit ${u.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button className="btn-ghost h-8 w-8 p-0 text-rose-300" onClick={() => setDeleteTarget(u)} aria-label={`Delete ${u.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <StatusPill status={u.status} />
                <StatusPill status={u.verified ? "verified" : "awaiting_verification"} label={u.verified ? "Source verified" : "Verify official page"} />
                {u.deadline && <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">DL: {formatDate(u.deadline)}</span>}
              </div>

              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <div className="panel-subtle p-2.5"><span className="label-mono block">Tuition / Living</span><span className="text-muted-foreground">{u.tuition || "Verify"} · {u.living_cost || "Verify"}</span></div>
                <div className="panel-subtle p-2.5"><span className="label-mono block">3-Yr Eligibility</span><span className="text-muted-foreground">{u.eligibility || "Verify"}</span></div>
                <div className="panel-subtle p-2.5"><span className="label-mono block">Credits / Math / CS</span><span className="text-muted-foreground">{u.credits_required || "Verify"} / {u.math_requirement || "Verify"} / {u.cs_requirement || "Verify"}</span></div>
                <div className="panel-subtle p-2.5"><span className="label-mono block">IELTS Requirement</span><span className="text-muted-foreground">{u.ielts_requirement || "Verify"}</span></div>
              </div>

              <div className="flex min-w-0 items-center justify-between gap-2 pt-1 text-xs">
                <p className="min-w-0 flex-1 truncate text-muted-foreground/85">{u.notes || "—"}</p>
                {link && (
                  <a href={link} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-primary hover:underline">
                    Official site <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Master's Programme" : "Add Master's Programme"} maxWidth="max-w-2xl">
        <form onSubmit={saveUni} className="grid gap-4 sm:grid-cols-2">
          <Field label="University name" required><input className="field-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Country" required><input className="field-input" required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></Field>
          <Field label="Programme name" required className="sm:col-span-2"><input className="field-input" required value={form.programme} onChange={(e) => setForm({ ...form, programme: e.target.value })} /></Field>
          <Field label="Duration"><input className="field-input" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></Field>
          <Field label="Language"><input className="field-input" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} /></Field>
          <Field label="Tuition"><input className="field-input" value={form.tuition} onChange={(e) => setForm({ ...form, tuition: e.target.value })} /></Field>
          <Field label="Living expenses"><input className="field-input" value={form.living_cost} onChange={(e) => setForm({ ...form, living_cost: e.target.value })} /></Field>
          <Field label="Application deadline"><input type="date" className="field-input" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></Field>
          <Field label="Application status">
            <select className="field-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as UniversityStatus })}>
              {["researching", "preparing", "submitted", "interview", "admitted", "rejected"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Official programme URL" className="sm:col-span-2"><input className="field-input" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></Field>
          <Field label="3-year bachelor's eligibility" className="sm:col-span-2"><input className="field-input" value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} /></Field>
          <Field label="Academic credit requirements"><input className="field-input" value={form.credits_required} onChange={(e) => setForm({ ...form, credits_required: e.target.value })} /></Field>
          <Field label="Math requirements"><input className="field-input" value={form.math_requirement} onChange={(e) => setForm({ ...form, math_requirement: e.target.value })} /></Field>
          <Field label="CS requirements"><input className="field-input" value={form.cs_requirement} onChange={(e) => setForm({ ...form, cs_requirement: e.target.value })} /></Field>
          <Field label="IELTS requirements"><input className="field-input" value={form.ielts_requirement} onChange={(e) => setForm({ ...form, ielts_requirement: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-xs text-muted-foreground sm:col-span-2">
            <input type="checkbox" checked={form.verified} onChange={(e) => setForm({ ...form, verified: e.target.checked })} />
            I have personally verified these requirements on the official university page
          </label>
          <Field label="Personal notes" className="sm:col-span-2"><textarea rows={2} className="field-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save programme</button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        itemName={deleteTarget?.name || ""}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteRecord("University", deleteTarget.id);
            notify("University programme deleted.", "info");
          }
        }}
      />
    </div>
  );
}
