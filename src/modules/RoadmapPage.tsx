import React, { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, ExternalLink, Download, CheckCircle2, Circle, Clock, Repeat, Search } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import type { RoadmapPriority, RoadmapRecurring, RoadmapStatus, RoadmapTask } from "@/types/biotrack";
import { exportCsv, formatDate, formatMonth, safeUrl } from "@/lib/utils";
import { accentFor, normalizeTaskProgress, statusFromProgress } from "@/lib/colorAccents";
import { EmptyState, Field, PageHeader, ProgressBar, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";

const EMPTY_TASK = {
  title: "",
  month: "2026-12",
  week: "" as string | number,
  track: "bioinformatics",
  priority: "medium" as RoadmapPriority,
  status: "todo" as RoadmapStatus,
  estimated_hours: 4,
  actual_hours: "" as string | number,
  resource_url: "",
  due_date: "",
  revision_date: "",
  recurring: "none" as RoadmapRecurring,
  notes: "",
};

const TRACK_OPTIONS = [
  "python",
  "r",
  "statistics",
  "mathematics",
  "linux",
  "tooling",
  "bioinformatics",
  "genomics",
  "transcriptomics",
  "machine-learning",
  "structural",
  "data",
  "analytics",
  "projects",
  "academic",
  "research",
  "career",
  "ielts",
  "review",
  "milestone",
];

export function RoadmapPage() {
  const { data, addRecord, updateRecord, deleteRecord, notify } = useBioTrack();
  const [search, setSearch] = useState("");
  const [monthFilter, setMonthFilter] = useState("all");
  const [trackFilter, setTrackFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"month" | "priority" | "hours">("month");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RoadmapTask | null>(null);
  const [form, setForm] = useState(EMPTY_TASK);
  const [deleteTarget, setDeleteTarget] = useState<RoadmapTask | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(24);

  const months = useMemo(
    () => Array.from(new Set(data.RoadmapTask.map((t) => t.month))).sort(),
    [data.RoadmapTask],
  );

  const tracks = useMemo(
    () => Array.from(new Set([...TRACK_OPTIONS, ...data.RoadmapTask.map((t) => t.track)])).sort(),
    [data.RoadmapTask],
  );

  const stats = useMemo(() => {
    const total = data.RoadmapTask.length;
    const done = data.RoadmapTask.filter((t) => t.status === "done").length;
    const inProg = data.RoadmapTask.filter((t) => t.status === "in_progress").length;
    const estHours = data.RoadmapTask.reduce((s, t) => s + (Number(t.estimated_hours) || 0), 0);
    const actualHours = data.RoadmapTask.reduce((s, t) => s + (Number(t.actual_hours) || 0), 0);
    return { total, done, inProg, pct: total ? Math.round((done / total) * 100) : 0, estHours, actualHours };
  }, [data.RoadmapTask]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const prioRank: Record<string, number> = { high: 0, medium: 1, low: 2 };
    return data.RoadmapTask.filter((t) => {
      if (monthFilter !== "all" && t.month !== monthFilter) return false;
      if (trackFilter !== "all" && t.track !== trackFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (q && !`${t.title} ${t.track} ${t.notes || ""}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === "priority") return (prioRank[a.priority] ?? 3) - (prioRank[b.priority] ?? 3);
      if (sortBy === "hours") return (b.estimated_hours || 0) - (a.estimated_hours || 0);
      return a.month.localeCompare(b.month) || (a.week ?? 99) - (b.week ?? 99);
    });
  }, [data.RoadmapTask, search, monthFilter, trackFilter, statusFilter, sortBy]);

  const visibleTasks = useMemo(() => filtered.slice(0, visibleLimit), [filtered, visibleLimit]);
  const hasMore = filtered.length > visibleTasks.length;

  const grouped = useMemo(() => {
    const map = new Map<string, RoadmapTask[]>();
    visibleTasks.forEach((t) => {
      const list = map.get(t.month) || [];
      list.push(t);
      map.set(t.month, list);
    });
    return Array.from(map.entries());
  }, [visibleTasks]);

  const cycleStatus = async (task: RoadmapTask) => {
    const next: RoadmapStatus =
      task.status === "todo" ? "in_progress" : task.status === "in_progress" ? "done" : "todo";
    const nextProgress = next === "done" ? 100 : next === "in_progress" ? 50 : 0;
    await updateRecord("RoadmapTask", task.id, { status: next, progress: nextProgress });
    if (next === "done") notify(`Completed: ${task.title}`);
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_TASK, month: monthFilter === "all" ? "2026-12" : monthFilter });
    setModalOpen(true);
  };

  const openEdit = (task: RoadmapTask) => {
    setEditing(task);
    setForm({
      title: task.title,
      month: task.month,
      week: task.week ?? "",
      track: task.track,
      priority: task.priority,
      status: task.status,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours ?? "",
      resource_url: task.resource_url || "",
      due_date: task.due_date || "",
      revision_date: task.revision_date || "",
      recurring: task.recurring || "none",
      notes: task.notes || "",
    });
    setModalOpen(true);
  };

  const saveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = {
      title: form.title.trim(),
      month: form.month,
      week: form.week === "" ? null : Number(form.week),
      track: form.track,
      priority: form.priority,
      status: form.status,
      estimated_hours: Number(form.estimated_hours) || 0,
      actual_hours: form.actual_hours === "" ? null : Number(form.actual_hours),
      resource_url: form.resource_url.trim() || null,
      due_date: form.due_date || null,
      revision_date: form.revision_date || null,
      recurring: form.recurring,
      notes: form.notes.trim() || null,
      custom: editing ? editing.custom : true,
    };
    if (editing) {
      await updateRecord("RoadmapTask", editing.id, payload);
      notify("Roadmap task updated.");
    } else {
      await addRecord("RoadmapTask", payload);
      notify("Custom roadmap task added.");
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module C · Nov 2026 – May 2029"
        title="Learning Roadmap"
        description="Preserved November 2026–May 2027 weekly roadmap extended with monthly degree milestones through graduation in May 2029."
        actions={
          <>
            <button className="btn-secondary" onClick={() => exportCsv("biotrack-roadmap.csv", data.RoadmapTask)}>
              <Download className="h-4 w-4" /> CSV
            </button>
            <button className="btn-primary" onClick={openAdd}>
              <Plus className="h-4 w-4" /> Add task
            </button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Completion" value={`${stats.pct}%`} hint={`${stats.done} / ${stats.total} completed`} accent />
        <StatTile label="In Progress" value={stats.inProg} hint="Active weekly items" />
        <StatTile label="Estimated Hours" value={`${stats.estHours}h`} hint="Total planned study load" />
        <StatTile label="Actual Hours" value={`${stats.actualHours}h`} hint="Logged against tasks" />
      </div>

      {/* Filters */}
      <SectionCard>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="field-input pl-9"
              placeholder="Search tasks, tracks, or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="field-input" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
            <option value="all">All months ({months.length})</option>
            {months.map((m) => <option key={m} value={m}>{formatMonth(m)}</option>)}
          </select>
          <select className="field-input" value={trackFilter} onChange={(e) => setTrackFilter(e.target.value)}>
            <option value="all">All tracks</option>
            {tracks.map((tr) => <option key={tr} value={tr}>{tr}</option>)}
          </select>
          <div className="flex gap-2">
            <select className="field-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All states</option>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
            <select className="field-input" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} aria-label="Sort by">
              <option value="month">Date</option>
              <option value="priority">Priority</option>
              <option value="hours">Hours</option>
            </select>
          </div>
        </div>
      </SectionCard>

      {grouped.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No matching roadmap tasks"
          description="Try clearing a filter or create a custom task for this period."
        />
      ) : (
        <div className="space-y-4">
          {grouped.map(([month, tasks]) => {
            const doneCount = tasks.filter((t) => t.status === "done").length;
            const pct = Math.round((doneCount / tasks.length) * 100);
            return (
              <SectionCard
                key={month}
                title={formatMonth(month)}
                description={`${doneCount} of ${tasks.length} complete (${pct}%)`}
                className="bt-cv-section"
                actions={<div className="w-28"><ProgressBar value={pct} /></div>}
              >
                <div className="divide-y divide-border/55">
                  {tasks.map((task) => {
                    const url = safeUrl(task.resource_url);
                    return (
                      <div key={task.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => void cycleStatus(task)}
                            className="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-primary"
                            title="Click to cycle: Todo → In Progress → Done"
                            aria-label={`Cycle status for ${task.title}`}
                          >
                            {task.status === "done" ? (
                              <CheckCircle2 className="h-4.5 w-4.5 text-primary" />
                            ) : task.status === "in_progress" ? (
                              <Clock className="h-4.5 w-4.5 text-sky-400" />
                            ) : (
                              <Circle className="h-4.5 w-4.5" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p className={`flex items-center gap-2 text-sm font-medium ${task.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}`}>
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: accentFor(task.track).dot }}
                              />
                              <span className="truncate">
                                {task.title}
                                {task.week && <span className="ml-2 font-mono text-[10px] text-muted-foreground">W{task.week}</span>}
                                {task.custom && <span className="ml-2 rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-primary">Custom</span>}
                              </span>
                            </p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                              <span
                                className="rounded-full border px-1.5 py-0.2 font-mono text-[10px]"
                                style={{
                                  color: accentFor(task.track).text,
                                  backgroundColor: accentFor(task.track).bg,
                                  borderColor: accentFor(task.track).border,
                                }}
                              >
                                {task.track}
                              </span>
                              <span className="stat-num">{task.actual_hours ?? 0}/{task.estimated_hours}h</span>
                              <span className="inline-flex items-center gap-1">
                                {[0, 25, 50, 75, 100].map((pct) => {
                                  const cur = normalizeTaskProgress(task);
                                  return (
                                    <button
                                      key={pct}
                                      type="button"
                                      onClick={async () => {
                                        await updateRecord("RoadmapTask", task.id, {
                                          progress: pct,
                                          status: statusFromProgress(pct),
                                        });
                                        if (pct === 100) notify(`Completed: ${task.title}`);
                                      }}
                                      aria-label={`Set ${task.title} progress to ${pct}%`}
                                      className={`rounded border px-1 py-0.2 font-mono text-[9px] ${
                                        cur === pct
                                          ? "border-primary bg-accent text-foreground"
                                          : "border-border text-muted-foreground hover:text-foreground"
                                      }`}
                                    >
                                      {pct}%
                                    </button>
                                  );
                                })}
                              </span>
                              {task.recurring && task.recurring !== "none" && (
                                <span className="inline-flex items-center gap-1"><Repeat className="h-3 w-3" />{task.recurring}</span>
                              )}
                              {task.revision_date && <span>Revise {formatDate(task.revision_date)}</span>}
                              {url && (
                                <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                                  Resource <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </p>
                            {task.notes && <p className="mt-1 text-xs text-muted-foreground/85">{task.notes}</p>}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
                          <StatusPill status={task.priority} />
                          <StatusPill status={task.status} />
                          <button className="btn-ghost h-8 w-8 p-0" onClick={() => openEdit(task)} aria-label={`Edit ${task.title}`}>
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button className="btn-ghost h-8 w-8 p-0 text-rose-300" onClick={() => setDeleteTarget(task)} aria-label={`Delete ${task.title}`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </SectionCard>
            );
          })}
          {hasMore && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                className="btn-secondary min-h-[44px]"
                onClick={() => setVisibleLimit((n) => n + 24)}
              >
                Load more ({filtered.length - visibleTasks.length} remaining)
              </button>
              <button
                type="button"
                className="btn-ghost min-h-[44px] text-xs"
                onClick={() => setVisibleLimit(filtered.length)}
              >
                Show all ({filtered.length})
              </button>
            </div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Roadmap Task" : "Add Custom Task"} maxWidth="max-w-2xl">
        <form onSubmit={saveTask} className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" required className="sm:col-span-2">
            <input className="field-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Month (YYYY-MM)" required>
            <input type="month" className="field-input" required value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
          </Field>
          <Field label="Week number (optional)">
            <input type="number" min="1" className="field-input" value={form.week} onChange={(e) => setForm({ ...form, week: e.target.value })} />
          </Field>
          <Field label="Track">
            <select className="field-input" value={form.track} onChange={(e) => setForm({ ...form, track: e.target.value })}>
              {tracks.map((tr) => <option key={tr} value={tr}>{tr}</option>)}
            </select>
          </Field>
          <Field label="Priority">
            <select className="field-input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as RoadmapPriority })}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </Field>
          <Field label="Status">
            <select className="field-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as RoadmapStatus })}>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </Field>
          <Field label="Recurring">
            <select className="field-input" value={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.value as RoadmapRecurring })}>
              <option value="none">One-time</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </Field>
          <Field label="Estimated hours">
            <input type="number" step="0.5" min="0" className="field-input" value={form.estimated_hours} onChange={(e) => setForm({ ...form, estimated_hours: Number(e.target.value) })} />
          </Field>
          <Field label="Actual hours">
            <input type="number" step="0.5" min="0" className="field-input" value={form.actual_hours} onChange={(e) => setForm({ ...form, actual_hours: e.target.value })} />
          </Field>
          <Field label="Due date">
            <input type="date" className="field-input" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </Field>
          <Field label="Revision reminder date">
            <input type="date" className="field-input" value={form.revision_date} onChange={(e) => setForm({ ...form, revision_date: e.target.value })} />
          </Field>
          <Field label="Resource URL" className="sm:col-span-2">
            <input className="field-input" placeholder="https://..." value={form.resource_url} onChange={(e) => setForm({ ...form, resource_url: e.target.value })} />
          </Field>
          <Field label="Notes" className="sm:col-span-2">
            <textarea rows={2} className="field-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save task</button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        itemName={deleteTarget?.title || ""}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteRecord("RoadmapTask", deleteTarget.id);
            notify("Roadmap task deleted.", "info");
          }
        }}
      />
    </div>
  );
}
