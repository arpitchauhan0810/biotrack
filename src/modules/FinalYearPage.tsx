import React, { useEffect, useMemo, useState } from "react";
import { Plus, Save, CheckCircle2, Circle, Trash2, ScrollText } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import type { Project, ProjectStatus } from "@/types/biotrack";
import { formatDate } from "@/lib/utils";
import { EmptyState, Field, PageHeader, ProgressBar, SectionCard, StatTile } from "@/components/common/ui";

export function FinalYearPage() {
  const { data, addRecord, updateRecord, deleteRecord, notify } = useBioTrack();
  const thesis = useMemo(() => data.Project.find((p) => p.kind === "final_year") || null, [data.Project]);
  const [newMilestone, setNewMilestone] = useState("");

  const [draft, setDraft] = useState<Partial<Project>>({});

  useEffect(() => {
    setDraft({});
  }, [thesis?.id]);

  const active = useMemo(() => ({ ...(thesis || {}), ...draft }), [thesis, draft]);
  const tasks = thesis ? data.ProjectTask.filter((t) => t.project_id === thesis.id) : [];
  const doneCount = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  const thesisRefs = data.Paper.filter((p) => p.final_year_ref);

  const initThesis = async () => {
    const created = await addRecord("Project", {
      name: "B.Sc. Final-Year Research Dissertation (2028–2029)",
      tagline: "Bioinformatics / Genomics undergraduate thesis",
      kind: "final_year",
      status: "planned",
      verification: "unverified",
      publication_status: "none",
      proposal: "",
      objectives: "",
      literature_review: "",
      methodology: "",
      dataset_source: "",
      results_notes: "",
      chapters: "Chapter 1: Introduction\nChapter 2: Literature Review\nChapter 3: Materials & Methods\nChapter 4: Results\nChapter 5: Discussion & Conclusion",
      supervisor: "",
      supervisor_email: "",
      citations: "",
      presentation_notes: "",
      viva_notes: "",
      viva_date: "2029-04-20",
      submission_deadline: "2029-04-10",
    });
    const defaults = [
      "Finalise supervisor and research topic",
      "Draft research proposal",
      "Complete literature review (15+ papers)",
      "Collect and QC primary dataset",
      "Run core bioinformatics analysis pipeline",
      "Write dissertation Chapters 1–5",
      "Prepare presentation slides & viva Q&A",
    ];
    for (const title of defaults) {
      await addRecord("ProjectTask", { project_id: created.id, title, type: "milestone", done: false });
    }
    notify("Final-year dissertation workspace created!");
  };

  const saveThesis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!thesis || !Object.keys(draft).length) return;
    await updateRecord("Project", thesis.id, draft);
    setDraft({});
    notify("Dissertation saved.");
  };

  if (!thesis) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Module M · Semester 6 Capstone"
          title="Final-Year Research Manager"
          description="Plan your 2028–2029 dissertation proposal, supervisor, datasets, chapters, linked Paper Library citations, presentation, and viva."
        />
        <EmptyState
          icon={ScrollText}
          title="Dissertation workspace not initialised yet"
          description="Create your Final-Year Research workspace with pre-structured chapters and analysis milestones."
          action={<button className="btn-primary" onClick={() => void initThesis()}><Plus className="h-4 w-4" /> Initialise dissertation</button>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module M · Semester 6 Capstone"
        title="Final-Year Research Manager"
        description="Complete dissertation tracker linked directly to your Research Paper Library."
        actions={
          <button className="btn-primary" disabled={!Object.keys(draft).length} onClick={saveThesis}>
            <Save className="h-4 w-4" /> Save changes
          </button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Milestone Progress" value={`${pct}%`} hint={`${doneCount} / ${tasks.length} complete`} accent />
        <StatTile label="Submission Deadline" value={active.submission_deadline ? formatDate(active.submission_deadline) : "TBD"} hint="Editable date" />
        <StatTile label="Viva Date" value={active.viva_date ? formatDate(active.viva_date) : "TBD"} hint="Presentation & defence" />
        <StatTile label="Linked References" value={thesisRefs.length} hint="Tagged in Paper Library" />
      </div>

      <form onSubmit={saveThesis} className="grid gap-5 lg:grid-cols-3">
        <SectionCard title="Proposal & Research Plan" className="lg:col-span-2 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Dissertation title" className="sm:col-span-2"><input className="field-input" value={active.name || ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
            <Field label="Supervisor name"><input className="field-input" value={active.supervisor || ""} onChange={(e) => setDraft({ ...draft, supervisor: e.target.value })} /></Field>
            <Field label="Supervisor email"><input className="field-input" value={active.supervisor_email || ""} onChange={(e) => setDraft({ ...draft, supervisor_email: e.target.value })} /></Field>
            <Field label="Submission deadline"><input type="date" className="field-input" value={active.submission_deadline || ""} onChange={(e) => setDraft({ ...draft, submission_deadline: e.target.value })} /></Field>
            <Field label="Viva date"><input type="date" className="field-input" value={active.viva_date || ""} onChange={(e) => setDraft({ ...draft, viva_date: e.target.value })} /></Field>
            <Field label="Status">
              <select className="field-input" value={active.status || "planned"} onChange={(e) => setDraft({ ...draft, status: e.target.value as ProjectStatus })}>
                <option value="planned">Planned</option><option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="completed">Completed</option>
              </select>
            </Field>
            <Field label="Dataset source"><input className="field-input" value={active.dataset_source || ""} onChange={(e) => setDraft({ ...draft, dataset_source: e.target.value })} /></Field>
          </div>
          <Field label="Research proposal"><textarea rows={3} className="field-input" value={active.proposal || ""} onChange={(e) => setDraft({ ...draft, proposal: e.target.value })} /></Field>
          <Field label="Research objectives"><textarea rows={3} className="field-input" value={active.objectives || ""} onChange={(e) => setDraft({ ...draft, objectives: e.target.value })} /></Field>
          <Field label="Literature review synthesis"><textarea rows={3} className="field-input" value={active.literature_review || ""} onChange={(e) => setDraft({ ...draft, literature_review: e.target.value })} /></Field>
          <Field label="Methodology"><textarea rows={3} className="field-input" value={active.methodology || ""} onChange={(e) => setDraft({ ...draft, methodology: e.target.value })} /></Field>
          <Field label="Results & analysis notes"><textarea rows={3} className="field-input" value={active.results_notes || ""} onChange={(e) => setDraft({ ...draft, results_notes: e.target.value })} /></Field>
          <Field label="Dissertation chapters outline"><textarea rows={4} className="field-input font-mono text-xs" value={active.chapters || ""} onChange={(e) => setDraft({ ...draft, chapters: e.target.value })} /></Field>
          <Field label="Presentation & slide notes"><textarea rows={2} className="field-input" value={active.presentation_notes || ""} onChange={(e) => setDraft({ ...draft, presentation_notes: e.target.value })} /></Field>
          <Field label="Viva preparation & expected questions"><textarea rows={3} className="field-input" value={active.viva_notes || ""} onChange={(e) => setDraft({ ...draft, viva_notes: e.target.value })} /></Field>
        </SectionCard>

        <div className="space-y-5">
          <SectionCard title="Analysis Milestones" actions={<div className="w-20"><ProgressBar value={pct} /></div>}>
            <div className="mb-3 flex gap-2">
              <input className="field-input text-xs" placeholder="Add milestone..." value={newMilestone} onChange={(e) => setNewMilestone(e.target.value)} />
              <button
                type="button"
                className="btn-primary shrink-0 px-2.5"
                onClick={async () => {
                  if (!newMilestone.trim()) return;
                  await addRecord("ProjectTask", { project_id: thesis.id, title: newMilestone.trim(), type: "milestone", done: false });
                  setNewMilestone("");
                }}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              {tasks.map((task) => (
                <div key={task.id} className="panel-subtle flex items-center justify-between gap-2 px-2.5 py-2 text-xs">
                  <button type="button" className="flex flex-1 items-center gap-2 text-left" onClick={() => updateRecord("ProjectTask", task.id, { done: !task.done })}>
                    {task.done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" /> : <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />}
                    <span className={task.done ? "line-through text-muted-foreground" : "text-foreground"}>{task.title}</span>
                  </button>
                  <button type="button" className="text-rose-300" onClick={() => void deleteRecord("ProjectTask", task.id)} aria-label="Delete milestone"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Linked Paper References" description="Mark papers as 'Final-Year Reference' in Paper Library.">
            {thesisRefs.length === 0 ? (
              <p className="text-xs text-muted-foreground">No papers tagged yet.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {thesisRefs.map((p) => (
                  <li key={p.id} className="panel-subtle p-2.5">
                    <p className="font-medium text-foreground">{p.title}</p>
                    <p className="text-muted-foreground">{p.authors} ({p.year})</p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </form>
    </div>
  );
}
