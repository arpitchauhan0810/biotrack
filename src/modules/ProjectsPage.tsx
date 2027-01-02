import React, { useMemo, useState } from "react";
import {
  Plus,
  ArrowLeft,
  ExternalLink,
  RefreshCw,
  Pencil,
  Trash2,
  CheckCircle2,
  Circle,
  GitBranch,
  Star,
  GitFork,
  Printer,
} from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { VERIFICATION_OPTIONS } from "@/lib/progress";
import type { Project, ProjectStatus, ProjectTaskType, PublicationStatus, VerificationStatus } from "@/types/biotrack";
import { parseGitHubRepo, safeUrl } from "@/lib/utils";
import { EmptyState, Field, PageHeader, ProgressBar, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";

const EMPTY_PROJECT = {
  name: "",
  tagline: "",
  status: "planned" as ProjectStatus,
  verification: "unverified" as VerificationStatus,
  description: "",
  repo_url: "",
  languages: "Python",
  dataset_source: "",
  research_question: "",
  results_notes: "",
  readme_notes: "",
  testing_notes: "",
  publication_status: "none" as PublicationStatus,
};

const TASK_TYPES: ProjectTaskType[] = ["milestone", "task", "readme", "testing", "docs"];

export function ProjectsPage() {
  const { data, selectedProjectId, setSelectedProjectId, addRecord, updateRecord, deleteRecord, notify } = useBioTrack();
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [deleteTarget, setDeleteTarget] = useState<{ entity: "Project" | "ProjectTask"; id: string; name: string } | null>(null);

  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskType, setNewTaskType] = useState<ProjectTaskType>("task");
  const [fetchingGh, setFetchingGh] = useState(false);

  const portfolioProjects = useMemo(
    () => data.Project.filter((p) => p.kind === "portfolio"),
    [data.Project],
  );

  const filtered = useMemo(
    () => portfolioProjects.filter((p) => statusFilter === "all" || p.status === statusFilter),
    [portfolioProjects, statusFilter],
  );

  const activeProject = useMemo(
    () => portfolioProjects.find((p) => p.id === selectedProjectId) || null,
    [portfolioProjects, selectedProjectId],
  );

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_PROJECT);
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditing(p);
    setForm({
      name: p.name,
      tagline: p.tagline || "",
      status: p.status,
      verification: p.verification,
      description: p.description || "",
      repo_url: p.repo_url || "",
      languages: p.languages || "",
      dataset_source: p.dataset_source || "",
      research_question: p.research_question || "",
      results_notes: p.results_notes || "",
      readme_notes: p.readme_notes || "",
      testing_notes: p.testing_notes || "",
      publication_status: p.publication_status || "none",
    });
    setModalOpen(true);
  };

  const saveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      name: form.name.trim(),
      tagline: form.tagline.trim() || null,
      kind: "portfolio" as const,
      status: form.status,
      verification: form.verification,
      description: form.description.trim() || null,
      repo_url: form.repo_url.trim() || null,
      languages: form.languages.trim() || null,
      dataset_source: form.dataset_source.trim() || null,
      research_question: form.research_question.trim() || null,
      results_notes: form.results_notes.trim() || null,
      readme_notes: form.readme_notes.trim() || null,
      testing_notes: form.testing_notes.trim() || null,
      publication_status: form.publication_status,
    };
    if (editing) {
      await updateRecord("Project", editing.id, payload);
      notify("Project updated.");
    } else {
      const created = await addRecord("Project", payload);
      notify("Project created.");
      setSelectedProjectId(created.id);
    }
    setModalOpen(false);
  };

  const syncGitHub = async (project: Project) => {
    const parsed = parseGitHubRepo(project.repo_url);
    if (!parsed) {
      notify("Enter a valid GitHub repository URL first (e.g. https://github.com/user/repo).", "error");
      return;
    }
    setFetchingGh(true);
    try {
      const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`);
      if (!res.ok) throw new Error(`GitHub API responded ${res.status}`);
      const json = await res.json();
      await updateRecord("Project", project.id, {
        github_stars: json.stargazers_count ?? 0,
        github_forks: json.forks_count ?? 0,
        github_language: json.language ?? null,
        github_open_issues: json.open_issues_count ?? 0,
        github_updated_at: json.pushed_at ?? new Date().toISOString(),
      });
      notify("GitHub repository statistics refreshed (no token required).");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not reach GitHub API (offline or rate-limited).", "error");
    } finally {
      setFetchingGh(false);
    }
  };

  if (activeProject) {
    const tasks = data.ProjectTask.filter((t) => t.project_id === activeProject.id);
    const done = tasks.filter((t) => t.done).length;
    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    const repoLink = safeUrl(activeProject.repo_url);

    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Module E · Project Workspace"
          title={activeProject.name}
          description={activeProject.tagline || activeProject.description || "Portfolio project workspace"}
          actions={
            <>
              <button className="btn-secondary no-print" onClick={() => setSelectedProjectId(null)}>
                <ArrowLeft className="h-4 w-4" /> All projects
              </button>
              <button className="btn-secondary no-print" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print report
              </button>
              <button className="btn-secondary no-print" onClick={() => openEdit(activeProject)}>
                <Pencil className="h-4 w-4" /> Edit
              </button>
              <button className="btn-secondary no-print" disabled={fetchingGh} onClick={() => void syncGitHub(activeProject)}>
                <RefreshCw className={`h-4 w-4 ${fetchingGh ? "animate-spin" : ""}`} /> Sync GitHub
              </button>
            </>
          }
        />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Task Completion" value={`${pct}%`} hint={`${done} / ${tasks.length} checklist items`} accent />
          <StatTile label="Publication Status" value={(activeProject.publication_status || "none").toUpperCase()} hint="Repository / preprint state" />
          <StatTile label="GitHub Stars" value={activeProject.github_stars ?? "—"} hint={activeProject.github_language || activeProject.languages || "No language set"} icon={Star} />
          <StatTile label="Forks / Issues" value={activeProject.github_forks !== null && activeProject.github_forks !== undefined ? `${activeProject.github_forks} / ${activeProject.github_open_issues ?? 0}` : "—"} hint="Optional live GitHub API sync" icon={GitFork} />
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <SectionCard title="Research Brief & Metadata" className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusPill status={activeProject.status} />
              <StatusPill status={activeProject.verification} />
              {activeProject.languages && <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">{activeProject.languages}</span>}
              {repoLink && (
                <a href={repoLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-primary/35 bg-primary/10 px-2.5 py-0.5 text-[11px] text-primary hover:underline">
                  Repository <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="panel-subtle p-3.5">
                <p className="label-mono">Research Question</p>
                <p className="mt-1.5 text-sm text-foreground">{activeProject.research_question || "Not defined yet."}</p>
              </div>
              <div className="panel-subtle p-3.5">
                <p className="label-mono">Dataset Source</p>
                <p className="mt-1.5 text-sm text-foreground">{activeProject.dataset_source || "Not recorded yet."}</p>
              </div>
            </div>
            <div>
              <p className="label-mono">Description</p>
              <p className="mt-1 text-sm text-muted-foreground">{activeProject.description || "—"}</p>
            </div>
            <div>
              <p className="label-mono">Results, Figures & Findings</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{activeProject.results_notes || "Add analysis metrics, plots, and observations as you progress."}</p>
            </div>
          </SectionCard>

          <SectionCard title="README & Testing Notes">
            <div className="space-y-4">
              <div>
                <p className="label-mono">README Documentation</p>
                <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{activeProject.readme_notes || "Use the checklist below to track README sections, installation steps, and example output."}</p>
              </div>
              <div className="hairline pt-3">
                <p className="label-mono">Testing Notes</p>
                <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{activeProject.testing_notes || "Document unit tests, edge cases, and validation benchmarks."}</p>
              </div>
            </div>
          </SectionCard>
        </div>

        <SectionCard title="Milestones, Tasks, README & Testing Checklist" actions={<div className="w-32"><ProgressBar value={pct} /></div>}>
          <form
            className="no-print mb-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newTaskTitle.trim()) return;
              await addRecord("ProjectTask", {
                project_id: activeProject.id,
                title: newTaskTitle.trim(),
                type: newTaskType,
                done: false,
                due_date: null,
                notes: null,
              });
              setNewTaskTitle("");
              notify("Checklist item added.");
            }}
          >
            <input className="field-input flex-1" placeholder="Add milestone, task, README, docs, or testing item..." value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} />
            <select className="field-input sm:w-36" value={newTaskType} onChange={(e) => setNewTaskType(e.target.value as ProjectTaskType)}>
              {TASK_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <button type="submit" className="btn-primary shrink-0"><Plus className="h-4 w-4" /> Add</button>
          </form>

          <div className="divide-y divide-border/55">
            {tasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No checklist items yet.</p>
            ) : (
              tasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between gap-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => updateRecord("ProjectTask", task.id, { done: !task.done })}
                    className="flex flex-1 items-center gap-2.5 text-left"
                  >
                    {task.done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" /> : <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />}
                    <span className={`text-sm ${task.done ? "line-through text-muted-foreground" : "text-foreground"}`}>{task.title}</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="rounded border border-border bg-secondary/70 px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">{task.type}</span>
                    <button
                      className="btn-ghost no-print h-7 w-7 p-0 text-rose-300"
                      onClick={() => setDeleteTarget({ entity: "ProjectTask", id: task.id, name: task.title })}
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SectionCard>

        <ProjectModal open={modalOpen} onClose={() => setModalOpen(false)} editing={editing} form={form} setForm={setForm} onSubmit={saveProject} />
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module E · 6 Core Bioinformatics Projects"
        title="GitHub Project Portfolio"
        description="Track milestones, datasets, research questions, README/testing checklists, and optional live GitHub statistics without requiring a token."
        actions={
          <>
            <select className="field-input w-auto text-xs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="planned">Planned</option>
              <option value="in_progress">In progress</option>
              <option value="blocked">Blocked</option>
              <option value="completed">Completed</option>
            </select>
            <button className="btn-primary" onClick={openAdd}><Plus className="h-4 w-4" /> New project</button>
          </>
        }
      />

      {filtered.length === 0 ? (
        <EmptyState icon={GitBranch} title="No projects match this filter" description="Create a new bioinformatics or software project to track in your portfolio." action={<button className="btn-primary" onClick={openAdd}><Plus className="h-4 w-4" /> New project</button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const pTasks = data.ProjectTask.filter((t) => t.project_id === p.id);
            const done = pTasks.filter((t) => t.done).length;
            const pct = pTasks.length ? Math.round((done / pTasks.length) * 100) : 0;
            return (
              <article key={p.id} className="panel flex min-w-0 flex-col justify-between gap-4 p-5 transition-colors hover:border-primary/40">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <button className="text-left" onClick={() => setSelectedProjectId(p.id)}>
                      <h2 className="text-base font-semibold text-foreground hover:text-primary">{p.name}</h2>
                    </button>
                    <div className="flex shrink-0 gap-0.5">
                      <button className="btn-ghost h-7 w-7 p-0" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}><Pencil className="h-3.5 w-3.5" /></button>
                      <button className="btn-ghost h-7 w-7 p-0 text-rose-300" onClick={() => setDeleteTarget({ entity: "Project", id: p.id, name: p.name })} aria-label={`Delete ${p.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{p.tagline || p.description}</p>
                  <p className="mt-3 font-mono text-[11px] text-primary/90">{p.languages || "Stack not specified"}</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                      <span>Checklist</span>
                      <span className="stat-num">{done}/{pTasks.length} ({pct}%)</span>
                    </div>
                    <ProgressBar value={pct} />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      <StatusPill status={p.status} />
                      <StatusPill status={p.verification} />
                    </div>
                    <button className="btn-ghost text-xs text-primary" onClick={() => setSelectedProjectId(p.id)}>Open →</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ProjectModal open={modalOpen} onClose={() => setModalOpen(false)} editing={editing} form={form} setForm={setForm} onSubmit={saveProject} />
      <ConfirmDelete
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        itemName={deleteTarget?.name || ""}
        detail={deleteTarget?.entity === "Project" ? "All tasks inside this project will also be removed." : undefined}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteRecord(deleteTarget.entity, deleteTarget.id);
            if (deleteTarget.entity === "Project" && selectedProjectId === deleteTarget.id) setSelectedProjectId(null);
            notify(`${deleteTarget.entity} deleted.`, "info");
          }
        }}
      />
    </div>
  );
}

function ProjectModal({
  open,
  onClose,
  editing,
  form,
  setForm,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  editing: Project | null;
  form: typeof EMPTY_PROJECT;
  setForm: React.Dispatch<React.SetStateAction<typeof EMPTY_PROJECT>>;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={editing ? "Edit Project" : "Create Portfolio Project"} maxWidth="max-w-2xl">
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Project name" required className="sm:col-span-2"><input className="field-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Tagline" className="sm:col-span-2"><input className="field-input" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></Field>
        <Field label="Status">
          <select className="field-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}>
            <option value="planned">Planned</option><option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="completed">Completed</option>
          </select>
        </Field>
        <Field label="Verification">
          <select className="field-input" value={form.verification} onChange={(e) => setForm({ ...form, verification: e.target.value as VerificationStatus })}>
            {VERIFICATION_OPTIONS.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
          </select>
        </Field>
        <Field label="Languages / stack"><input className="field-input" placeholder="Python, Biopython, R..." value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} /></Field>
        <Field label="Publication status">
          <select className="field-input" value={form.publication_status} onChange={(e) => setForm({ ...form, publication_status: e.target.value as PublicationStatus })}>
            <option value="none">None</option><option value="draft">Draft</option><option value="submitted">Submitted</option><option value="published">Published</option>
          </select>
        </Field>
        <Field label="GitHub repository URL" className="sm:col-span-2"><input className="field-input" placeholder="https://github.com/username/repo" value={form.repo_url} onChange={(e) => setForm({ ...form, repo_url: e.target.value })} /></Field>
        <Field label="Dataset source" className="sm:col-span-2"><input className="field-input" value={form.dataset_source} onChange={(e) => setForm({ ...form, dataset_source: e.target.value })} /></Field>
        <Field label="Research question" className="sm:col-span-2"><textarea rows={2} className="field-input" value={form.research_question} onChange={(e) => setForm({ ...form, research_question: e.target.value })} /></Field>
        <Field label="Description" className="sm:col-span-2"><textarea rows={2} className="field-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <Field label="Results & graphs notes" className="sm:col-span-2"><textarea rows={2} className="field-input" value={form.results_notes} onChange={(e) => setForm({ ...form, results_notes: e.target.value })} /></Field>
        <Field label="README notes"><textarea rows={2} className="field-input" value={form.readme_notes} onChange={(e) => setForm({ ...form, readme_notes: e.target.value })} /></Field>
        <Field label="Testing notes"><textarea rows={2} className="field-input" value={form.testing_notes} onChange={(e) => setForm({ ...form, testing_notes: e.target.value })} /></Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary">Save project</button>
        </div>
      </form>
    </Modal>
  );
}
