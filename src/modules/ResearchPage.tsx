import React, { useState } from "react";
import { Plus, Pencil, Trash2, ExternalLink, Download, Mail, FileText } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { VERIFICATION_OPTIONS } from "@/lib/progress";
import type {
  Internship,
  InternshipStatus,
  ResearchContact,
  ResearchContactKind,
  ResearchContactStatus,
  VerificationStatus,
} from "@/types/biotrack";
import { exportCsv, formatDate, safeUrl, todayIso } from "@/lib/utils";
import { Field, PageHeader, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";

const EMPTY_INTERNSHIP = {
  title: "",
  year: 2027,
  organization: "",
  country: "",
  status: "not_started" as InternshipStatus,
  verification: "unverified" as VerificationStatus,
  supervisor: "",
  start_date: "",
  end_date: "",
  stipend: "",
  duration: "",
  objectives: "",
  certificate_url: "",
  recommendation_url: "",
  notes: "",
};

const EMPTY_CONTACT = {
  name: "",
  kind: "professor" as ResearchContactKind,
  institution: "",
  country: "",
  research_interests: "",
  lab_url: "",
  email: "",
  deadline: "",
  status: "researching" as ResearchContactStatus,
  follow_up: "",
  interview_date: "",
  stipend: "",
  duration: "",
  objectives: "",
  cv_url: "",
  cover_letter_url: "",
  notes: "",
};

export function ResearchPage() {
  const { data, addRecord, updateRecord, deleteRecord, notify } = useBioTrack();
  const [internshipModal, setInternshipModal] = useState(false);
  const [editingInt, setEditingInt] = useState<Internship | null>(null);
  const [intForm, setIntForm] = useState(EMPTY_INTERNSHIP);

  const [contactModal, setContactModal] = useState(false);
  const [editingContact, setEditingContact] = useState<ResearchContact | null>(null);
  const [contactForm, setContactForm] = useState(EMPTY_CONTACT);

  const [logInternshipId, setLogInternshipId] = useState<string | null>(null);
  const [logDate, setLogDate] = useState(todayIso());
  const [logHours, setLogHours] = useState(4);
  const [logEntry, setLogEntry] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<{ entity: "Internship" | "ResearchContact" | "ResearchLog"; id: string; name: string } | null>(null);

  const saveInternship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intForm.title.trim()) return;
    const payload = {
      title: intForm.title.trim(),
      year: Number(intForm.year) || 2027,
      organization: intForm.organization.trim() || null,
      country: intForm.country.trim() || null,
      status: intForm.status,
      verification: intForm.verification,
      supervisor: intForm.supervisor.trim() || null,
      start_date: intForm.start_date || null,
      end_date: intForm.end_date || null,
      stipend: intForm.stipend.trim() || null,
      duration: intForm.duration.trim() || null,
      objectives: intForm.objectives.trim() || null,
      certificate_url: intForm.certificate_url.trim() || null,
      recommendation_url: intForm.recommendation_url.trim() || null,
      notes: intForm.notes.trim() || null,
    };
    if (editingInt) {
      await updateRecord("Internship", editingInt.id, payload);
      notify("Internship updated.");
    } else {
      await addRecord("Internship", payload);
      notify("Internship goal added.");
    }
    setInternshipModal(false);
  };

  const saveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim()) return;
    const payload = {
      name: contactForm.name.trim(),
      kind: contactForm.kind,
      institution: contactForm.institution.trim() || null,
      country: contactForm.country.trim() || null,
      research_interests: contactForm.research_interests.trim() || null,
      lab_url: contactForm.lab_url.trim() || null,
      email: contactForm.email.trim() || null,
      deadline: contactForm.deadline || null,
      status: contactForm.status,
      follow_up: contactForm.follow_up || null,
      interview_date: contactForm.interview_date || null,
      stipend: contactForm.stipend.trim() || null,
      duration: contactForm.duration.trim() || null,
      objectives: contactForm.objectives.trim() || null,
      cv_url: contactForm.cv_url.trim() || null,
      cover_letter_url: contactForm.cover_letter_url.trim() || null,
      notes: contactForm.notes.trim() || null,
    };
    if (editingContact) {
      await updateRecord("ResearchContact", editingContact.id, payload);
      notify("Research contact updated.");
    } else {
      await addRecord("ResearchContact", payload);
      notify("Research contact added.");
    }
    setContactModal(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module F · Summer 2027 & Summer 2028"
        title="Research & Internship CRM"
        description="Manage target labs, professors, institutions, outreach deadlines, interviews, daily research logs, completion certificates, and LORs."
        actions={
          <>
            <button className="btn-secondary" onClick={() => exportCsv("biotrack-research-crm.csv", data.ResearchContact)}>
              <Download className="h-4 w-4" /> Export CRM
            </button>
            <button className="btn-secondary" onClick={() => { setEditingInt(null); setIntForm(EMPTY_INTERNSHIP); setInternshipModal(true); }}>
              <Plus className="h-4 w-4" /> Add internship
            </button>
            <button className="btn-primary" onClick={() => { setEditingContact(null); setContactForm(EMPTY_CONTACT); setContactModal(true); }}>
              <Plus className="h-4 w-4" /> Add lab / PI
            </button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Internship Goals" value={data.Internship.length} hint="Summer 2027 & 2028 preserved" accent />
        <StatTile label="Lab / PI Contacts" value={data.ResearchContact.length} hint={`${data.ResearchContact.filter((c) => c.status === "contacted" || c.status === "replied").length} active outreach`} />
        <StatTile label="Interviews / Offers" value={data.ResearchContact.filter((c) => c.status === "interview" || c.status === "offer").length} hint="Across CRM pipeline" />
        <StatTile label="Research Log Hours" value={`${data.ResearchLog.reduce((s, l) => s + (Number(l.hours) || 0), 0)}h`} hint={`${data.ResearchLog.length} daily entries`} />
      </div>

      {/* Internships */}
      <div className="grid gap-4 lg:grid-cols-2">
        {data.Internship.map((item) => {
          const logs = data.ResearchLog.filter((l) => l.internship_id === item.id).sort((a, b) => b.date.localeCompare(a.date));
          const cert = safeUrl(item.certificate_url);
          const lor = safeUrl(item.recommendation_url);
          return (
            <SectionCard
              key={item.id}
              title={`Summer ${item.year} Internship`}
              description={item.organization ? `${item.organization}${item.country ? ` · ${item.country}` : ""}` : "Target organisation not confirmed yet"}
              actions={
                <div className="flex gap-1">
                  <button className="btn-ghost h-8 w-8 p-0" onClick={() => {
                    setEditingInt(item);
                    setIntForm({
                      title: item.title,
                      year: item.year,
                      organization: item.organization || "",
                      country: item.country || "",
                      status: item.status,
                      verification: item.verification,
                      supervisor: item.supervisor || "",
                      start_date: item.start_date || "",
                      end_date: item.end_date || "",
                      stipend: item.stipend || "",
                      duration: item.duration || "",
                      objectives: item.objectives || "",
                      certificate_url: item.certificate_url || "",
                      recommendation_url: item.recommendation_url || "",
                      notes: item.notes || "",
                    });
                    setInternshipModal(true);
                  }} aria-label={`Edit ${item.title}`}><Pencil className="h-3.5 w-3.5" /></button>
                  <button className="btn-ghost h-8 w-8 p-0 text-rose-300" onClick={() => setDeleteTarget({ entity: "Internship", id: item.id, name: item.title })} aria-label={`Delete ${item.title}`}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              }
            >
              <div className="space-y-3">
                <p className="text-sm font-medium text-foreground">{item.title}</p>
                <div className="flex flex-wrap gap-1.5">
                  <StatusPill status={item.status} />
                  <StatusPill status={item.verification} />
                  {item.stipend && <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">{item.stipend}</span>}
                </div>
                {item.objectives && <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Objectives:</span> {item.objectives}</p>}
                {item.supervisor && <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Supervisor:</span> {item.supervisor}</p>}
                {item.notes && <p className="text-xs text-muted-foreground/90">{item.notes}</p>}
                <div className="flex flex-wrap gap-3 text-xs">
                  {cert && <a href={cert} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-300 hover:underline"><FileText className="h-3 w-3" />Certificate</a>}
                  {lor && <a href={lor} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-300 hover:underline"><FileText className="h-3 w-3" />Recommendation Letter</a>}
                </div>

                <div className="hairline pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="label-mono">Daily Research Logs ({logs.length})</span>
                    <button className="btn-ghost text-xs text-primary" onClick={() => { setLogInternshipId(item.id); setLogDate(todayIso()); setLogHours(4); setLogEntry(""); }}>
                      <Plus className="h-3 w-3" /> Log day
                    </button>
                  </div>
                  {logs.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No daily research logs yet.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {logs.map((l) => (
                        <div key={l.id} className="panel-subtle flex items-start justify-between gap-2 px-2.5 py-2 text-xs">
                          <div>
                            <p className="stat-num text-[10px] text-primary">{formatDate(l.date)} · {l.hours}h</p>
                            <p className="text-muted-foreground">{l.entry}</p>
                          </div>
                          <button className="text-rose-300 hover:text-rose-200" onClick={() => setDeleteTarget({ entity: "ResearchLog", id: l.id, name: `Log ${l.date}` })} aria-label="Delete log">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </SectionCard>
          );
        })}
      </div>

      {/* Contacts CRM */}
      <SectionCard title="Institutions, Laboratories & Professor CRM" description="Track cold emails, follow-up dates, interviews, stipends, and attachments.">
        {data.ResearchContact.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No labs or professors added yet. Start building your Summer 2027 outreach shortlist.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm">
              <thead className="border-b border-border/80">
                <tr>
                  <th className="table-head-cell">Contact / Lab</th>
                  <th className="table-head-cell">Institution</th>
                  <th className="table-head-cell">Interests</th>
                  <th className="table-head-cell">Follow-up / Deadline</th>
                  <th className="table-head-cell">Status</th>
                  <th className="table-head-cell text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {data.ResearchContact.map((c) => {
                  const lab = safeUrl(c.lab_url);
                  return (
                    <tr key={c.id} className="hover:bg-white/[0.02]">
                      <td className="px-3.5 py-3">
                        <p className="font-medium text-foreground">{c.name}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-2">
                          <span>{c.kind}</span>
                          {c.email && <a href={`mailto:${c.email}`} className="inline-flex items-center gap-0.5 text-primary hover:underline"><Mail className="h-3 w-3" />Email</a>}
                          {lab && <a href={lab} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-primary hover:underline"><ExternalLink className="h-3 w-3" />Lab</a>}
                        </p>
                      </td>
                      <td className="px-3.5 py-3 text-xs text-muted-foreground">{c.institution || "—"}{c.country ? `, ${c.country}` : ""}</td>
                      <td className="px-3.5 py-3 text-xs text-muted-foreground max-w-[220px] truncate">{c.research_interests || "—"}</td>
                      <td className="px-3.5 py-3 text-xs text-muted-foreground stat-num">
                        {c.follow_up ? `FU: ${formatDate(c.follow_up)}` : ""}
                        {c.deadline ? ` · DL: ${formatDate(c.deadline)}` : ""}
                        {!c.follow_up && !c.deadline ? "—" : ""}
                      </td>
                      <td className="px-3.5 py-3"><StatusPill status={c.status} /></td>
                      <td className="px-3.5 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <button className="btn-ghost h-8 w-8 p-0" onClick={() => {
                            setEditingContact(c);
                            setContactForm({
                              name: c.name,
                              kind: c.kind,
                              institution: c.institution || "",
                              country: c.country || "",
                              research_interests: c.research_interests || "",
                              lab_url: c.lab_url || "",
                              email: c.email || "",
                              deadline: c.deadline || "",
                              status: c.status,
                              follow_up: c.follow_up || "",
                              interview_date: c.interview_date || "",
                              stipend: c.stipend || "",
                              duration: c.duration || "",
                              objectives: c.objectives || "",
                              cv_url: c.cv_url || "",
                              cover_letter_url: c.cover_letter_url || "",
                              notes: c.notes || "",
                            });
                            setContactModal(true);
                          }} aria-label={`Edit ${c.name}`}><Pencil className="h-3.5 w-3.5" /></button>
                          <button className="btn-ghost h-8 w-8 p-0 text-rose-300" onClick={() => setDeleteTarget({ entity: "ResearchContact", id: c.id, name: c.name })} aria-label={`Delete ${c.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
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

      {/* Modals */}
      <Modal open={internshipModal} onClose={() => setInternshipModal(false)} title={editingInt ? "Edit Internship" : "Add Internship"} maxWidth="max-w-2xl">
        <form onSubmit={saveInternship} className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" required className="sm:col-span-2"><input className="field-input" required value={intForm.title} onChange={(e) => setIntForm({ ...intForm, title: e.target.value })} /></Field>
          <Field label="Year"><input type="number" className="field-input" value={intForm.year} onChange={(e) => setIntForm({ ...intForm, year: Number(e.target.value) })} /></Field>
          <Field label="Status">
            <select className="field-input" value={intForm.status} onChange={(e) => setIntForm({ ...intForm, status: e.target.value as InternshipStatus })}>
              {["not_started", "goal", "researching", "applied", "interview", "offer", "completed"].map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          <Field label="Organisation / Lab"><input className="field-input" value={intForm.organization} onChange={(e) => setIntForm({ ...intForm, organization: e.target.value })} /></Field>
          <Field label="Country"><input className="field-input" value={intForm.country} onChange={(e) => setIntForm({ ...intForm, country: e.target.value })} /></Field>
          <Field label="Supervisor"><input className="field-input" value={intForm.supervisor} onChange={(e) => setIntForm({ ...intForm, supervisor: e.target.value })} /></Field>
          <Field label="Stipend"><input className="field-input" value={intForm.stipend} onChange={(e) => setIntForm({ ...intForm, stipend: e.target.value })} /></Field>
          <Field label="Start date"><input type="date" className="field-input" value={intForm.start_date} onChange={(e) => setIntForm({ ...intForm, start_date: e.target.value })} /></Field>
          <Field label="End date"><input type="date" className="field-input" value={intForm.end_date} onChange={(e) => setIntForm({ ...intForm, end_date: e.target.value })} /></Field>
          <Field label="Completion certificate URL"><input className="field-input" value={intForm.certificate_url} onChange={(e) => setIntForm({ ...intForm, certificate_url: e.target.value })} /></Field>
          <Field label="Recommendation letter URL"><input className="field-input" value={intForm.recommendation_url} onChange={(e) => setIntForm({ ...intForm, recommendation_url: e.target.value })} /></Field>
          <Field label="Verification">
            <select className="field-input" value={intForm.verification} onChange={(e) => setIntForm({ ...intForm, verification: e.target.value as VerificationStatus })}>
              {VERIFICATION_OPTIONS.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          <Field label="Duration"><input className="field-input" placeholder="e.g. 8 weeks" value={intForm.duration} onChange={(e) => setIntForm({ ...intForm, duration: e.target.value })} /></Field>
          <Field label="Objectives" className="sm:col-span-2"><textarea rows={2} className="field-input" value={intForm.objectives} onChange={(e) => setIntForm({ ...intForm, objectives: e.target.value })} /></Field>
          <Field label="Notes" className="sm:col-span-2"><textarea rows={2} className="field-input" value={intForm.notes} onChange={(e) => setIntForm({ ...intForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setInternshipModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={contactModal} onClose={() => setContactModal(false)} title={editingContact ? "Edit Research Contact" : "Add Lab / Professor / Institution"} maxWidth="max-w-2xl">
        <form onSubmit={saveContact} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required><input className="field-input" required value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} /></Field>
          <Field label="Kind">
            <select className="field-input" value={contactForm.kind} onChange={(e) => setContactForm({ ...contactForm, kind: e.target.value as ResearchContactKind })}>
              <option value="professor">Professor / PI</option><option value="lab">Research lab</option><option value="institution">Institution</option>
            </select>
          </Field>
          <Field label="Institution"><input className="field-input" value={contactForm.institution} onChange={(e) => setContactForm({ ...contactForm, institution: e.target.value })} /></Field>
          <Field label="Country"><input className="field-input" value={contactForm.country} onChange={(e) => setContactForm({ ...contactForm, country: e.target.value })} /></Field>
          <Field label="Email"><input type="email" className="field-input" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} /></Field>
          <Field label="Lab website URL"><input className="field-input" value={contactForm.lab_url} onChange={(e) => setContactForm({ ...contactForm, lab_url: e.target.value })} /></Field>
          <Field label="Status">
            <select className="field-input" value={contactForm.status} onChange={(e) => setContactForm({ ...contactForm, status: e.target.value as ResearchContactStatus })}>
              {["researching", "contacted", "replied", "interview", "offer", "rejected"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Application deadline"><input type="date" className="field-input" value={contactForm.deadline} onChange={(e) => setContactForm({ ...contactForm, deadline: e.target.value })} /></Field>
          <Field label="Follow-up date"><input type="date" className="field-input" value={contactForm.follow_up} onChange={(e) => setContactForm({ ...contactForm, follow_up: e.target.value })} /></Field>
          <Field label="Interview date"><input type="date" className="field-input" value={contactForm.interview_date} onChange={(e) => setContactForm({ ...contactForm, interview_date: e.target.value })} /></Field>
          <Field label="CV attachment URL"><input className="field-input" value={contactForm.cv_url} onChange={(e) => setContactForm({ ...contactForm, cv_url: e.target.value })} /></Field>
          <Field label="Cover letter URL"><input className="field-input" value={contactForm.cover_letter_url} onChange={(e) => setContactForm({ ...contactForm, cover_letter_url: e.target.value })} /></Field>
          <Field label="Research interests" className="sm:col-span-2"><input className="field-input" value={contactForm.research_interests} onChange={(e) => setContactForm({ ...contactForm, research_interests: e.target.value })} /></Field>
          <Field label="Notes" className="sm:col-span-2"><textarea rows={2} className="field-input" value={contactForm.notes} onChange={(e) => setContactForm({ ...contactForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setContactModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save contact</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(logInternshipId)} onClose={() => setLogInternshipId(null)} title="Add Daily Research Log" maxWidth="max-w-md">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!logInternshipId || !logEntry.trim()) return;
            await addRecord("ResearchLog", {
              internship_id: logInternshipId,
              date: logDate,
              hours: Number(logHours) || 0,
              entry: logEntry.trim(),
            });
            setLogInternshipId(null);
            notify("Research log saved.");
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><input type="date" className="field-input" value={logDate} onChange={(e) => setLogDate(e.target.value)} /></Field>
            <Field label="Hours"><input type="number" step="0.5" min="0" className="field-input" value={logHours} onChange={(e) => setLogHours(Number(e.target.value))} /></Field>
          </div>
          <Field label="Daily research entry" required><textarea rows={4} required className="field-input" placeholder="Experiments, scripts run, observations, next steps..." value={logEntry} onChange={(e) => setLogEntry(e.target.value)} /></Field>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setLogInternshipId(null)}>Cancel</button>
            <button type="submit" className="btn-primary">Save log</button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        itemName={deleteTarget?.name || ""}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteRecord(deleteTarget.entity, deleteTarget.id);
            notify(`${deleteTarget.entity} deleted.`, "info");
          }
        }}
      />
    </div>
  );
}
