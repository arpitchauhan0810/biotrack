import React, { useMemo, useState } from "react";
import { SimpleBarChart } from "@/components/common/Charts";
import { Plus, Pencil, Trash2, Download, Settings2, CheckCircle2, AlertTriangle } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import {
  attendancePercent,
  cgpa,
  earnedCredits,
  gradeFor,
  marksPercent,
  maxScalePoints,
  PRESET_SCALES,
  semesterBreakdown,
  sgpa,
  totalCredits,
} from "@/lib/academics";
import { VERIFICATION_OPTIONS } from "@/lib/progress";
import type { Deadline, DeadlineType, GradingStep, Subject, SubjectKind, SubjectStatus, VerificationStatus } from "@/types/biotrack";
import { exportCsv, formatDate } from "@/lib/utils";
import { accentFor } from "@/lib/colorAccents";
import { EmptyState, Field, PageHeader, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";

const EMPTY_SUBJECT = {
  name: "",
  code: "",
  semester: 1,
  credits: 4,
  kind: "theory_practical" as SubjectKind,
  internal_marks: "" as string | number,
  external_marks: "" as string | number,
  max_internal: 30,
  max_external: 70,
  attendance_attended: "" as string | number,
  attendance_held: "" as string | number,
  exam_date: "",
  improvement_attempt: false,
  previous_grade: "",
  status: "ongoing" as SubjectStatus,
  verification: "unverified" as VerificationStatus,
  notes: "",
};

const EMPTY_DEADLINE = {
  title: "",
  type: "assignment" as DeadlineType,
  subject: "",
  due_date: "",
  status: "open" as "open" | "done",
  priority: "medium" as "high" | "medium" | "low",
  notes: "",
};

export function AcademicsPage() {
  const { data, addRecord, updateRecord, deleteRecord, gradingScale, setSetting, getSetting, notify } = useBioTrack();
  const [selectedSem, setSelectedSem] = useState<number | "all">("all");
  const [subjectModal, setSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectForm, setSubjectForm] = useState(EMPTY_SUBJECT);
  const [deleteTarget, setDeleteTarget] = useState<{ entity: "Subject" | "Deadline"; id: string; name: string } | null>(null);

  const [deadlineModal, setDeadlineModal] = useState(false);
  const [editingDeadline, setEditingDeadline] = useState<Deadline | null>(null);
  const [deadlineForm, setDeadlineForm] = useState(EMPTY_DEADLINE);

  const [scaleModal, setScaleModal] = useState(false);
  const [scaleDraft, setScaleDraft] = useState<GradingStep[]>(gradingScale);

  const filteredSubjects = useMemo(() => {
    const list = selectedSem === "all" ? data.Subject : data.Subject.filter((s) => Number(s.semester) === selectedSem);
    return [...list].sort((a, b) => a.semester - b.semester || (a.code || a.name).localeCompare(b.code || b.name));
  }, [data.Subject, selectedSem]);

  const semStats = useMemo(() => semesterBreakdown(data.Subject, gradingScale), [data.Subject, gradingScale]);
  const overallCgpa = useMemo(() => cgpa(data.Subject, gradingScale), [data.Subject, gradingScale]);
  const activeSgpa = useMemo(
    () => (selectedSem === "all" ? overallCgpa : sgpa(filteredSubjects, gradingScale)),
    [filteredSubjects, gradingScale, overallCgpa, selectedSem],
  );
  const scaleMax = maxScalePoints(gradingScale);
  const regCredits = totalCredits(data.Subject);
  const earnCredits = earnedCredits(data.Subject, gradingScale);
  const backlogs = data.Subject.filter((s) => s.status === "backlog").length;

  const openAddSubject = () => {
    setEditingSubject(null);
    setSubjectForm({ ...EMPTY_SUBJECT, semester: selectedSem === "all" ? Number(getSetting("current_semester", "1")) || 1 : selectedSem });
    setSubjectModal(true);
  };

  const openEditSubject = (s: Subject) => {
    setEditingSubject(s);
    setSubjectForm({
      name: s.name,
      code: s.code || "",
      semester: s.semester,
      credits: s.credits,
      kind: s.kind || "theory_practical",
      internal_marks: s.internal_marks ?? "",
      external_marks: s.external_marks ?? "",
      max_internal: s.max_internal ?? 30,
      max_external: s.max_external ?? 70,
      attendance_attended: s.attendance_attended ?? "",
      attendance_held: s.attendance_held ?? "",
      exam_date: s.exam_date || "",
      improvement_attempt: Boolean(s.improvement_attempt),
      previous_grade: s.previous_grade || "",
      status: s.status,
      verification: s.verification || "unverified",
      notes: s.notes || "",
    });
    setSubjectModal(true);
  };

  const saveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectForm.name.trim()) return;
    const maxInt = Number(subjectForm.max_internal ?? 30);
    const maxExt = Number(subjectForm.max_external ?? 70);
    const intMarks = subjectForm.internal_marks === "" ? null : Number(subjectForm.internal_marks);
    const extMarks = subjectForm.external_marks === "" ? null : Number(subjectForm.external_marks);
    const attended = subjectForm.attendance_attended === "" ? null : Number(subjectForm.attendance_attended);
    const held = subjectForm.attendance_held === "" ? null : Number(subjectForm.attendance_held);

    if (maxInt + maxExt <= 0) {
      notify("Total maximum marks must be greater than 0.", "error");
      return;
    }
    if (intMarks !== null && intMarks > maxInt) {
      notify(`Internal marks (${intMarks}) cannot exceed max internal (${maxInt}).`, "error");
      return;
    }
    if (extMarks !== null && extMarks > maxExt) {
      notify(`External marks (${extMarks}) cannot exceed max external (${maxExt}).`, "error");
      return;
    }
    if (attended !== null && held !== null && attended > held) {
      notify(`Attendance attended (${attended}) cannot exceed classes held (${held}).`, "error");
      return;
    }

    const payload = {
      name: subjectForm.name.trim(),
      code: subjectForm.code.trim() || undefined,
      semester: Number(subjectForm.semester) || 1,
      credits: Number(subjectForm.credits) || 0,
      kind: subjectForm.kind,
      internal_marks: intMarks,
      external_marks: extMarks,
      max_internal: maxInt,
      max_external: maxExt,
      attendance_attended: attended,
      attendance_held: held,
      exam_date: subjectForm.exam_date || null,
      improvement_attempt: subjectForm.improvement_attempt,
      previous_grade: subjectForm.previous_grade.trim() || null,
      status: subjectForm.status,
      verification: subjectForm.verification,
      notes: subjectForm.notes.trim() || null,
    };
    if (editingSubject) {
      await updateRecord("Subject", editingSubject.id, payload);
      notify("Subject updated.");
    } else {
      await addRecord("Subject", payload);
      notify("Subject added.");
    }
    setSubjectModal(false);
  };

  const saveDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deadlineForm.title.trim()) return;
    const payload = {
      title: deadlineForm.title.trim(),
      type: deadlineForm.type,
      subject: deadlineForm.subject.trim() || null,
      due_date: deadlineForm.due_date || null,
      status: deadlineForm.status,
      priority: deadlineForm.priority,
      notes: deadlineForm.notes.trim() || null,
    };
    if (editingDeadline) {
      await updateRecord("Deadline", editingDeadline.id, payload);
      notify("Deadline updated.");
    } else {
      await addRecord("Deadline", payload);
      notify("Deadline added.");
    }
    setDeadlineModal(false);
  };

  const saveScale = async () => {
    const cleaned = scaleDraft
      .filter((s) => s.grade.trim())
      .map((s) => ({ grade: s.grade.trim(), min: Number(s.min) || 0, points: Number(s.points) || 0 }))
      .sort((a, b) => b.min - a.min);
    if (!cleaned.length) {
      notify("Add at least one grading band.", "error");
      return;
    }
    await setSetting("grading_scale", JSON.stringify(cleaned));
    setScaleModal(false);
    notify("Grading scale updated — SGPA/CGPA recalculated.");
  };

  const examEvents = useMemo(
    () =>
      data.Subject.filter((s) => s.exam_date).sort((a, b) => (a.exam_date || "").localeCompare(b.exam_date || "")),
    [data.Subject],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module B · B.Sc. (Hons.) Biotechnology (2026–2029)"
        title="Academic Manager"
        description="Track all 6 semesters, configurable grading scales, SGPA/CGPA, attendance, exams, practical/theory records, and backlogs."
        actions={
          <>
            <button
              className="btn-secondary"
              onClick={() => {
                setScaleDraft(gradingScale);
                setScaleModal(true);
              }}
            >
              <Settings2 className="h-4 w-4" />
              Grading scale
            </button>
            <button
              className="btn-secondary"
              onClick={() => exportCsv("biotrack-subjects.csv", data.Subject)}
            >
              <Download className="h-4 w-4" />
              CSV
            </button>
            <button className="btn-primary" onClick={openAddSubject}>
              <Plus className="h-4 w-4" />
              Add subject
            </button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={selectedSem === "all" ? "Overall CGPA" : `Semester ${selectedSem} SGPA`}
          value={activeSgpa !== null ? `${activeSgpa.toFixed(2)}` : "—"}
          hint={activeSgpa !== null ? `/ ${scaleMax}` : undefined}
          pill={<span className="goal-pill">Goal {getSetting("cgpa_target", "9.0")} CGPA</span>}
          accent={activeSgpa !== null}
        />
        <StatTile
          label="Credits Earned / Reg."
          value={`${earnCredits} / ${regCredits}`}
          hint="Earned only once passing marks exist"
        />
        <StatTile
          label="Tracked Subjects"
          value={data.Subject.length}
          hint="Across 3 years / 6 semesters"
        />
        <StatTile
          label="Backlogs / Alerts"
          value={backlogs}
          hint={backlogs > 0 ? "Prioritise improvement exam" : "Clean academic standing"}
        />
      </div>

      {/* Semester selector + chart */}
      <div className="grid gap-5 lg:grid-cols-3">
        <SectionCard
          title="Semester Transcript Summary"
          description="Credits and calculated SGPA per semester"
          className="lg:col-span-2"
        >
          <SimpleBarChart
            data={semStats.map((s) => ({
              label: s.label,
              value: s.sgpa ?? 0,
              display: s.sgpa !== null ? s.sgpa.toFixed(2) : "—",
            }))}
            maxValue={scaleMax}
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${selectedSem === "all" ? "border-primary/50 bg-primary/15 text-primary" : "border-border bg-secondary/60 text-muted-foreground hover:text-foreground"}`}
              onClick={() => setSelectedSem("all")}
            >
              All Semesters
            </button>
            {semStats.map((s) => (
              <button
                key={s.semester}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${selectedSem === s.semester ? "border-primary/50 bg-primary/15 text-primary" : "border-border bg-secondary/60 text-muted-foreground hover:text-foreground"}`}
                onClick={() => setSelectedSem(s.semester)}
              >
                Sem {s.semester} ({s.count})
              </button>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Examination Calendar"
          description="Subjects with scheduled exam dates"
        >
          {examEvents.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No exam dates entered yet. Edit a subject to add its official exam date once published.
            </p>
          ) : (
            <div className="space-y-2">
              {examEvents.map((s) => (
                <div key={s.id} className="panel-subtle flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{s.name}</p>
                    <p className="text-muted-foreground">Sem {s.semester} · {s.code || "Course"}</p>
                  </div>
                  <span className="stat-num shrink-0 text-primary">{formatDate(s.exam_date)}</span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Subjects Table */}
      <SectionCard
        title={selectedSem === "all" ? "All Subjects" : `Semester ${selectedSem} Subjects`}
        description="Marks and attendance remain blank until official results exist."
      >
        {filteredSubjects.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No subjects for this semester"
            description="Add subjects with credits, practical/theory type, and exam dates."
            action={
              <button className="btn-primary" onClick={openAddSubject}>
                <Plus className="h-4 w-4" /> Add subject
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm">
              <thead className="border-b border-border/80">
                <tr>
                  <th className="table-head-cell">Subject</th>
                  <th className="table-head-cell">Sem / Type</th>
                  <th className="table-head-cell">Cr</th>
                  <th className="table-head-cell">Marks</th>
                  <th className="table-head-cell">Grade</th>
                  <th className="table-head-cell">Attendance</th>
                  <th className="table-head-cell">Status</th>
                  <th className="table-head-cell text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filteredSubjects.map((s) => {
                  const pct = marksPercent(s);
                  const grade = gradeFor(pct, gradingScale);
                  const att = attendancePercent(s);
                  return (
                    <tr key={s.id} className="hover:bg-white/[0.02]">
                      <td className="px-3.5 py-3">
                        <p className="flex items-center gap-2 font-medium text-foreground">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: accentFor(s.name).dot }} />
                          <span>{s.name}</span>
                          {s.improvement_attempt && (
                            <span className="ml-2 rounded border border-amber-400/35 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-amber-300">
                              Improvement
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">{s.code || "No code"}</p>
                      </td>
                      <td className="px-3.5 py-3 text-xs text-muted-foreground">
                        Sem {s.semester} · {(s.kind || "theory_practical").replace(/_/g, " + ")}
                      </td>
                      <td className="stat-num px-3.5 py-3">{s.credits}</td>
                      <td className="stat-num px-3.5 py-3 text-xs">
                        {pct !== null
                          ? `${(Number(s.internal_marks) || 0) + (Number(s.external_marks) || 0)} / ${Number(s.max_internal ?? 30) + Number(s.max_external ?? 70)} (${pct.toFixed(1)}%)`
                          : "—"}
                      </td>
                      <td className="stat-num px-3.5 py-3 text-xs font-medium text-primary">
                        {grade ? `${grade.grade} (${grade.points})` : "—"}
                      </td>
                      <td className="stat-num px-3.5 py-3 text-xs">
                        {att !== null ? (
                          <span className={att < 75 ? "text-rose-300" : "text-foreground"}>
                            {att}% ({s.attendance_attended}/{s.attendance_held})
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="flex flex-wrap items-center gap-1">
                          <StatusPill status={s.status} />
                          <StatusPill status={s.verification} />
                        </div>
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <button className="btn-ghost h-8 w-8 p-0" onClick={() => openEditSubject(s)} aria-label={`Edit ${s.name}`}>
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            className="btn-ghost h-8 w-8 p-0 text-rose-300 hover:text-rose-200"
                            onClick={() => setDeleteTarget({ entity: "Subject", id: s.id, name: s.name })}
                            aria-label={`Delete ${s.name}`}
                          >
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

      {/* Deadlines */}
      <SectionCard
        title="Assignments, Labs & Academic Deadlines"
        description="Track practical records, assignments, exams, and university notices."
        actions={
          <button
            className="btn-secondary text-xs"
            onClick={() => {
              setEditingDeadline(null);
              setDeadlineForm(EMPTY_DEADLINE);
              setDeadlineModal(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" /> Add deadline
          </button>
        }
      >
        {data.Deadline.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No deadlines yet.</p>
        ) : (
          <div className="divide-y divide-border/60">
            {data.Deadline.map((dl) => (
              <div key={dl.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => updateRecord("Deadline", dl.id, { status: dl.status === "done" ? "open" : "done" })}
                    className="mt-0.5 text-muted-foreground hover:text-primary"
                    aria-label="Toggle deadline status"
                  >
                    <CheckCircle2 className={`h-4 w-4 ${dl.status === "done" ? "text-primary" : ""}`} />
                  </button>
                  <div>
                    <p className={`text-sm font-medium ${dl.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}`}>
                      {dl.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dl.subject || "General"} · {dl.due_date ? formatDate(dl.due_date) : "Date not announced"}
                      {dl.notes ? ` · ${dl.notes}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 pl-7 sm:pl-0">
                  <StatusPill status={dl.type} />
                  <StatusPill status={dl.status} />
                  <button
                    className="btn-ghost h-7 w-7 p-0"
                    onClick={() => {
                      setEditingDeadline(dl);
                      setDeadlineForm({
                        title: dl.title,
                        type: dl.type,
                        subject: dl.subject || "",
                        due_date: dl.due_date || "",
                        status: dl.status,
                        priority: dl.priority || "medium",
                        notes: dl.notes || "",
                      });
                      setDeadlineModal(true);
                    }}
                    aria-label={`Edit ${dl.title}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    className="btn-ghost h-7 w-7 p-0 text-rose-300"
                    onClick={() => setDeleteTarget({ entity: "Deadline", id: dl.id, name: dl.title })}
                    aria-label={`Delete ${dl.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Subject Modal */}
      <Modal
        open={subjectModal}
        onClose={() => setSubjectModal(false)}
        title={editingSubject ? "Edit Subject" : "Add Subject"}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={saveSubject} className="grid gap-4 sm:grid-cols-2">
          <Field label="Subject name" required className="sm:col-span-2">
            <input className="field-input" required value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} />
          </Field>
          <Field label="Course code">
            <input className="field-input" placeholder="e.g. BTC-101" value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} />
          </Field>
          <Field label="Course type">
            <select className="field-input" value={subjectForm.kind} onChange={(e) => setSubjectForm({ ...subjectForm, kind: e.target.value as SubjectKind })}>
              <option value="theory">Theory only</option>
              <option value="practical">Practical / Lab only</option>
              <option value="theory_practical">Theory + Practical</option>
            </select>
          </Field>
          <Field label="Semester">
            <select className="field-input" value={subjectForm.semester} onChange={(e) => setSubjectForm({ ...subjectForm, semester: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>Semester {n}</option>)}
            </select>
          </Field>
          <Field label="Credits">
            <input type="number" step="0.5" min="0" className="field-input" value={subjectForm.credits} onChange={(e) => setSubjectForm({ ...subjectForm, credits: Number(e.target.value) })} />
          </Field>
          <Field label="Internal marks scored">
            <input type="number" step="0.5" min="0" className="field-input" placeholder="Leave blank if pending" value={subjectForm.internal_marks} onChange={(e) => setSubjectForm({ ...subjectForm, internal_marks: e.target.value })} />
          </Field>
          <Field label="Max internal marks">
            <input type="number" min="0" className="field-input" value={subjectForm.max_internal} onChange={(e) => setSubjectForm({ ...subjectForm, max_internal: Number(e.target.value) })} />
          </Field>
          <Field label="External marks scored">
            <input type="number" step="0.5" min="0" className="field-input" placeholder="Leave blank if pending" value={subjectForm.external_marks} onChange={(e) => setSubjectForm({ ...subjectForm, external_marks: e.target.value })} />
          </Field>
          <Field label="Max external marks">
            <input type="number" min="0" className="field-input" value={subjectForm.max_external} onChange={(e) => setSubjectForm({ ...subjectForm, max_external: Number(e.target.value) })} />
          </Field>
          <Field label="Classes attended">
            <input type="number" min="0" className="field-input" value={subjectForm.attendance_attended} onChange={(e) => setSubjectForm({ ...subjectForm, attendance_attended: e.target.value })} />
          </Field>
          <Field label="Classes held">
            <input type="number" min="0" className="field-input" value={subjectForm.attendance_held} onChange={(e) => setSubjectForm({ ...subjectForm, attendance_held: e.target.value })} />
          </Field>
          <Field label="Exam date">
            <input type="date" className="field-input" value={subjectForm.exam_date} onChange={(e) => setSubjectForm({ ...subjectForm, exam_date: e.target.value })} />
          </Field>
          <Field label="Status">
            <select className="field-input" value={subjectForm.status} onChange={(e) => setSubjectForm({ ...subjectForm, status: e.target.value as SubjectStatus })}>
              <option value="upcoming">Upcoming</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="backlog">Backlog</option>
            </select>
          </Field>
          <Field label="Verification">
            <select className="field-input" value={subjectForm.verification} onChange={(e) => setSubjectForm({ ...subjectForm, verification: e.target.value as VerificationStatus })}>
              {VERIFICATION_OPTIONS.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          <Field label="Previous grade (if improvement)">
            <input className="field-input" value={subjectForm.previous_grade} onChange={(e) => setSubjectForm({ ...subjectForm, previous_grade: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-xs text-muted-foreground sm:col-span-2">
            <input type="checkbox" checked={subjectForm.improvement_attempt} onChange={(e) => setSubjectForm({ ...subjectForm, improvement_attempt: e.target.checked })} />
            Mark as backlog / improvement examination attempt
          </label>
          <Field label="Notes" className="sm:col-span-2">
            <textarea rows={2} className="field-input" value={subjectForm.notes} onChange={(e) => setSubjectForm({ ...subjectForm, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setSubjectModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary">{editingSubject ? "Save changes" : "Add subject"}</button>
          </div>
        </form>
      </Modal>

      {/* Deadline Modal */}
      <Modal open={deadlineModal} onClose={() => setDeadlineModal(false)} title={editingDeadline ? "Edit Deadline" : "Add Deadline"}>
        <form onSubmit={saveDeadline} className="space-y-4">
          <Field label="Title" required>
            <input className="field-input" required value={deadlineForm.title} onChange={(e) => setDeadlineForm({ ...deadlineForm, title: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type">
              <select className="field-input" value={deadlineForm.type} onChange={(e) => setDeadlineForm({ ...deadlineForm, type: e.target.value as DeadlineType })}>
                <option value="assignment">Assignment</option>
                <option value="lab">Lab record</option>
                <option value="exam">Examination</option>
                <option value="application">Application</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Due date">
              <input type="date" className="field-input" value={deadlineForm.due_date} onChange={(e) => setDeadlineForm({ ...deadlineForm, due_date: e.target.value })} />
            </Field>
          </div>
          <Field label="Subject / context">
            <input className="field-input" value={deadlineForm.subject} onChange={(e) => setDeadlineForm({ ...deadlineForm, subject: e.target.value })} />
          </Field>
          <Field label="Notes">
            <textarea rows={2} className="field-input" value={deadlineForm.notes} onChange={(e) => setDeadlineForm({ ...deadlineForm, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setDeadlineModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </Modal>

      {/* Grading Scale Modal */}
      <Modal
        open={scaleModal}
        onClose={() => setScaleModal(false)}
        title="Configurable Grading Scale"
        description="Customize your university's grade bands and grade points. All SGPA/CGPA calculations update immediately."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {Object.entries(PRESET_SCALES).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                className="btn-secondary text-xs"
                onClick={() => setScaleDraft(preset.scale.map((s) => ({ ...s })))}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {scaleDraft.map((row, i) => (
              <div key={i} className="grid grid-cols-4 gap-2">
                <input
                  className="field-input"
                  placeholder="Grade"
                  value={row.grade}
                  onChange={(e) => {
                    const next = [...scaleDraft];
                    next[i] = { ...next[i], grade: e.target.value };
                    setScaleDraft(next);
                  }}
                />
                <input
                  type="number"
                  className="field-input"
                  placeholder="Min %"
                  value={row.min}
                  onChange={(e) => {
                    const next = [...scaleDraft];
                    next[i] = { ...next[i], min: Number(e.target.value) };
                    setScaleDraft(next);
                  }}
                />
                <input
                  type="number"
                  step="0.1"
                  className="field-input"
                  placeholder="Points"
                  value={row.points}
                  onChange={(e) => {
                    const next = [...scaleDraft];
                    next[i] = { ...next[i], points: Number(e.target.value) };
                    setScaleDraft(next);
                  }}
                />
                <button
                  type="button"
                  className="btn-ghost text-rose-300"
                  onClick={() => setScaleDraft(scaleDraft.filter((_, idx) => idx !== i))}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn-secondary text-xs"
            onClick={() => setScaleDraft([...scaleDraft, { grade: "P", min: 35, points: 4 }])}
          >
            <Plus className="h-3.5 w-3.5" /> Add band
          </button>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setScaleModal(false)}>Cancel</button>
            <button type="button" className="btn-primary" onClick={saveScale}>Save scale</button>
          </div>
        </div>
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
