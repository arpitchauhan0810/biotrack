import React, { useEffect, useMemo, useRef, useState } from "react";
import { HorizontalMeterList } from "@/components/common/Charts";
import { Plus, Pencil, Trash2, ExternalLink, RotateCcw } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { VERIFICATION_OPTIONS } from "@/lib/progress";
import type { Course, CourseStatus, Skill, SkillLevel, SkillStatus, VerificationStatus } from "@/types/biotrack";
import { formatDate, safeUrl } from "@/lib/utils";
import { Field, PageHeader, ProgressBar, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";

const EMPTY_SKILL = {
  name: "",
  category: "Bioinformatics",
  status: "not_started" as SkillStatus,
  level: "beginner" as SkillLevel,
  progress: 0,
  hours: 0,
  target_hours: 40,
  practice_exercises: 0,
  quiz_score: "" as string | number,
  revision_date: "",
  verification: "unverified" as VerificationStatus,
  notes: "",
};

const EMPTY_COURSE = {
  title: "",
  provider: "YouTube",
  url: "",
  skill: "",
  status: "planned" as CourseStatus,
  progress: 0,
  hours: 0,
  certificate_url: "",
  completed_on: "",
  verification: "unverified" as VerificationStatus,
  notes: "",
};

const VERIFIED_COURSE_URLS: Record<string, string> = {
  "python — codewithharry course": "https://www.youtube.com/playlist?list=PLu0W_9lII9agwh1XjRt242xIpHhPT2llg",
  "python for genomic data science": "https://www.coursera.org/learn/python-genomics",
  "bioinformatics specialization": "https://www.coursera.org/specializations/bioinformatics",
  "r for data science (playlist)": "https://www.youtube.com/watch?v=_V8eKsto3Ug",
  "mit 7.91j foundations of computational biology": "https://ocw.mit.edu/courses/7-91j-foundations-of-computational-and-systems-biology-spring-2014/",
};

const GENERIC_ROOT_URLS = new Set([
  "https://www.youtube.com",
  "https://www.youtube.com/",
  "https://www.coursera.org",
  "https://www.coursera.org/",
  "https://ocw.mit.edu",
  "https://ocw.mit.edu/",
]);

export function SkillsPage() {
  const { data, addRecord, updateRecord, deleteRecord, notify } = useBioTrack();
  const upgradedUrlsRef = useRef(false);

  // Auto-upgrade legacy empty or root homepage course URLs to verified direct links
  useEffect(() => {
    if (upgradedUrlsRef.current || !data.Course.length) return;
    upgradedUrlsRef.current = true;
    for (const c of data.Course) {
      const target = VERIFIED_COURSE_URLS[c.title.trim().toLowerCase()];
      const current = (c.url || "").trim();
      if (target && (!current || GENERIC_ROOT_URLS.has(current))) {
        void updateRecord("Course", c.id, { url: target });
      }
    }
  }, [data.Course, updateRecord]);

  const unstartedWithProgress = useMemo(
    () => data.Skill.filter((s) => (Number(s.hours) || 0) === 0 && (Number(s.progress) || 0) > 0),
    [data.Skill],
  );
  const [catFilter, setCatFilter] = useState("all");
  const [skillModal, setSkillModal] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [skillForm, setSkillForm] = useState(EMPTY_SKILL);

  const [courseModal, setCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE);

  const [deleteTarget, setDeleteTarget] = useState<{ entity: "Skill" | "Course"; id: string; name: string } | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(data.Skill.map((s) => s.category))).sort(),
    [data.Skill],
  );

  const filteredSkills = useMemo(
    () => data.Skill.filter((s) => catFilter === "all" || s.category === catFilter),
    [data.Skill, catFilter],
  );

  const totalHours = data.Skill.reduce((sum, s) => sum + (Number(s.hours) || 0), 0);
  const targetHours = data.Skill.reduce((sum, s) => sum + (Number(s.target_hours) || 0), 0);
  const completedCourses = data.Course.filter((c) => c.status === "completed").length;

  const saveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillForm.name.trim()) return;
    const payload = {
      name: skillForm.name.trim(),
      category: skillForm.category.trim() || "General",
      status: skillForm.status,
      level: skillForm.level,
      progress: Math.max(0, Math.min(100, Number(skillForm.progress) || 0)),
      hours: Number(skillForm.hours) || 0,
      target_hours: Number(skillForm.target_hours) || 40,
      practice_exercises: Number(skillForm.practice_exercises) || 0,
      quiz_score: skillForm.quiz_score === "" ? null : Number(skillForm.quiz_score),
      revision_date: skillForm.revision_date || null,
      verification: skillForm.verification,
      notes: skillForm.notes.trim() || null,
    };
    if (editingSkill) {
      await updateRecord("Skill", editingSkill.id, payload);
      notify("Skill updated.");
    } else {
      await addRecord("Skill", payload);
      notify("Skill added.");
    }
    setSkillModal(false);
  };

  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.title.trim()) return;
    const payload = {
      title: courseForm.title.trim(),
      provider: courseForm.provider.trim() || "Self-study",
      url: courseForm.url.trim() || null,
      skill: courseForm.skill.trim() || null,
      status: courseForm.status,
      progress: Math.max(0, Math.min(100, Number(courseForm.progress) || 0)),
      hours: Number(courseForm.hours) || 0,
      certificate_url: courseForm.certificate_url.trim() || null,
      completed_on: courseForm.completed_on || null,
      verification: courseForm.verification,
      notes: courseForm.notes.trim() || null,
    };
    if (editingCourse) {
      await updateRecord("Course", editingCourse.id, payload);
      notify("Course updated.");
    } else {
      await addRecord("Course", payload);
      notify("Course / playlist added.");
    }
    setCourseModal(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module D · Technical Competency"
        title="Skills & Course Manager"
        description="Track skill proficiency levels, YouTube playlists, MOOCs, practice exercises, quiz scores, certificates, and revision dates."
        actions={
          <>
            <button className="btn-secondary" onClick={() => { setEditingCourse(null); setCourseForm(EMPTY_COURSE); setCourseModal(true); }}>
              <Plus className="h-4 w-4" /> Add course
            </button>
            <button className="btn-primary" onClick={() => { setEditingSkill(null); setSkillForm(EMPTY_SKILL); setSkillModal(true); }}>
              <Plus className="h-4 w-4" /> Add skill
            </button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Tracked Skills" value={data.Skill.length} hint={`${data.Skill.filter((s) => s.status === "in_progress").length} in progress`} accent />
        <StatTile label="Logged Skill Hours" value={`${totalHours}h`} hint={`Target: ${targetHours}h total`} />
        <StatTile label="Courses & Playlists" value={data.Course.length} hint={`${completedCourses} completed`} />
        <StatTile label="Verified Items" value={data.Skill.filter((s) => s.verification === "verified").length + data.Course.filter((c) => c.verification === "verified").length} hint="Backed by certificates/proof" />
      </div>

      <SectionCard
        title="Skill Progress Overview"
        description="Self-reported completion percentage across your technical stack"
        actions={
          unstartedWithProgress.length > 0 ? (
            <button
              type="button"
              className="btn-secondary min-h-[36px] text-xs"
              onClick={async () => {
                for (const s of unstartedWithProgress) {
                  await updateRecord("Skill", s.id, { progress: 0, status: "not_started", level: "beginner" });
                }
                notify(`Reset ${unstartedWithProgress.length} unstarted skill${unstartedWithProgress.length === 1 ? "" : "s"} to 0%.`);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset {unstartedWithProgress.length} unstarted (0h) to 0%
            </button>
          ) : undefined
        }
      >
        <HorizontalMeterList
          items={data.Skill.map((s) => ({
            label: s.name,
            subtitle: `${s.hours}/${s.target_hours}h`,
            value: Number(s.progress) || 0,
          }))}
          max={100}
          unit="%"
        />
      </SectionCard>

      <SectionCard
        title="Skill Profiles"
        actions={
          <select className="field-input w-auto text-xs" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        }
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredSkills.map((s) => (
            <div key={s.id} className="panel-subtle flex flex-col justify-between gap-3 p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{s.name}</h3>
                    <p className="text-xs text-muted-foreground">{s.category} · {s.level}</p>
                  </div>
                  <div className="flex gap-0.5">
                    <button
                      className="btn-ghost h-7 w-7 p-0"
                      onClick={() => {
                        setEditingSkill(s);
                        setSkillForm({
                          name: s.name,
                          category: s.category,
                          status: s.status,
                          level: s.level,
                          progress: s.progress,
                          hours: s.hours,
                          target_hours: s.target_hours,
                          practice_exercises: s.practice_exercises || 0,
                          quiz_score: s.quiz_score ?? "",
                          revision_date: s.revision_date || "",
                          verification: s.verification,
                          notes: s.notes || "",
                        });
                        setSkillModal(true);
                      }}
                      aria-label={`Edit ${s.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      className="btn-ghost h-7 w-7 p-0 text-rose-300"
                      onClick={() => setDeleteTarget({ entity: "Skill", id: s.id, name: s.name })}
                      aria-label={`Delete ${s.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="stat-num">{s.hours} / {s.target_hours}h</span>
                  <span className="stat-num">{s.progress}%</span>
                </div>
                <ProgressBar value={s.progress} className="mt-1.5" />
                {s.notes && <p className="mt-2.5 text-xs text-muted-foreground">{s.notes}</p>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                <div className="flex flex-wrap gap-1">
                  <StatusPill status={s.status} />
                  <StatusPill status={s.verification} />
                </div>
                <div className="flex gap-2 text-[11px] text-muted-foreground stat-num">
                  {s.quiz_score !== null && s.quiz_score !== undefined && <span>Quiz: {s.quiz_score}%</span>}
                  {s.revision_date && <span>Rev: {formatDate(s.revision_date)}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Courses & YouTube Playlists" description="Structured courses, lectures, and certificate links">
        <div className="divide-y divide-border/55">
          {data.Course.map((c) => {
            const url = safeUrl(c.url);
            const cert = safeUrl(c.certificate_url);
            return (
              <div key={c.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {c.title}
                    {url && (
                      <a href={url} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-0.5 text-xs text-primary hover:underline">
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {c.provider} · Skill: {c.skill || "General"} · <span className="stat-num">{c.hours}h · {c.progress}%</span>
                    {cert && (
                      <a href={cert} target="_blank" rel="noreferrer" className="ml-2 text-emerald-300 hover:underline">
                        Certificate
                      </a>
                    )}
                  </p>
                  {c.notes && <p className="mt-1 text-xs text-muted-foreground/85">{c.notes}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <StatusPill status={c.status} />
                  <StatusPill status={c.verification} />
                  <button
                    className="btn-ghost h-8 w-8 p-0"
                    onClick={() => {
                      setEditingCourse(c);
                      setCourseForm({
                        title: c.title,
                        provider: c.provider,
                        url: c.url || "",
                        skill: c.skill || "",
                        status: c.status,
                        progress: c.progress,
                        hours: c.hours,
                        certificate_url: c.certificate_url || "",
                        completed_on: c.completed_on || "",
                        verification: c.verification,
                        notes: c.notes || "",
                      });
                      setCourseModal(true);
                    }}
                    aria-label={`Edit ${c.title}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    className="btn-ghost h-8 w-8 p-0 text-rose-300"
                    onClick={() => setDeleteTarget({ entity: "Course", id: c.id, name: c.title })}
                    aria-label={`Delete ${c.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* Skill Modal */}
      <Modal open={skillModal} onClose={() => setSkillModal(false)} title={editingSkill ? "Edit Skill" : "Add Skill"} maxWidth="max-w-xl">
        <form onSubmit={saveSkill} className="grid gap-4 sm:grid-cols-2">
          <Field label="Skill name" required><input className="field-input" required value={skillForm.name} onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })} /></Field>
          <Field label="Category"><input className="field-input" value={skillForm.category} onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })} /></Field>
          <Field label="Level">
            <select className="field-input" value={skillForm.level} onChange={(e) => setSkillForm({ ...skillForm, level: e.target.value as SkillLevel })}>
              <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
            </select>
          </Field>
          <Field label="Status">
            <select className="field-input" value={skillForm.status} onChange={(e) => setSkillForm({ ...skillForm, status: e.target.value as SkillStatus })}>
              <option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="completed">Completed</option>
            </select>
          </Field>
          <Field label="Progress (%)"><input type="number" min="0" max="100" className="field-input" value={skillForm.progress} onChange={(e) => setSkillForm({ ...skillForm, progress: Number(e.target.value) })} /></Field>
          <Field label="Hours logged"><input type="number" min="0" step="0.5" className="field-input" value={skillForm.hours} onChange={(e) => setSkillForm({ ...skillForm, hours: Number(e.target.value) })} /></Field>
          <Field label="Target hours"><input type="number" min="1" className="field-input" value={skillForm.target_hours} onChange={(e) => setSkillForm({ ...skillForm, target_hours: Number(e.target.value) })} /></Field>
          <Field label="Practice exercises"><input type="number" min="0" className="field-input" value={skillForm.practice_exercises} onChange={(e) => setSkillForm({ ...skillForm, practice_exercises: Number(e.target.value) })} /></Field>
          <Field label="Quiz score (%)"><input type="number" min="0" max="100" className="field-input" value={skillForm.quiz_score} onChange={(e) => setSkillForm({ ...skillForm, quiz_score: e.target.value })} /></Field>
          <Field label="Next revision date"><input type="date" className="field-input" value={skillForm.revision_date} onChange={(e) => setSkillForm({ ...skillForm, revision_date: e.target.value })} /></Field>
          <Field label="Verification" className="sm:col-span-2">
            <select className="field-input" value={skillForm.verification} onChange={(e) => setSkillForm({ ...skillForm, verification: e.target.value as VerificationStatus })}>
              {VERIFICATION_OPTIONS.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          <Field label="Notes" className="sm:col-span-2"><textarea rows={2} className="field-input" value={skillForm.notes} onChange={(e) => setSkillForm({ ...skillForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setSkillModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save skill</button>
          </div>
        </form>
      </Modal>

      {/* Course Modal */}
      <Modal open={courseModal} onClose={() => setCourseModal(false)} title={editingCourse ? "Edit Course / Playlist" : "Add Course / Playlist"} maxWidth="max-w-xl">
        <form onSubmit={saveCourse} className="grid gap-4 sm:grid-cols-2">
          <Field label="Course title" required className="sm:col-span-2"><input className="field-input" required value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} /></Field>
          <Field label="Provider"><input className="field-input" placeholder="YouTube, Coursera, edX..." value={courseForm.provider} onChange={(e) => setCourseForm({ ...courseForm, provider: e.target.value })} /></Field>
          <Field label="Linked skill"><input className="field-input" placeholder="Python, R..." value={courseForm.skill} onChange={(e) => setCourseForm({ ...courseForm, skill: e.target.value })} /></Field>
          <Field label="Course URL" className="sm:col-span-2"><input className="field-input" placeholder="https://..." value={courseForm.url} onChange={(e) => setCourseForm({ ...courseForm, url: e.target.value })} /></Field>
          <Field label="Status">
            <select className="field-input" value={courseForm.status} onChange={(e) => setCourseForm({ ...courseForm, status: e.target.value as CourseStatus })}>
              <option value="planned">Planned</option><option value="in_progress">In progress</option><option value="completed">Completed</option>
            </select>
          </Field>
          <Field label="Verification">
            <select className="field-input" value={courseForm.verification} onChange={(e) => setCourseForm({ ...courseForm, verification: e.target.value as VerificationStatus })}>
              {VERIFICATION_OPTIONS.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          <Field label="Progress (%)"><input type="number" min="0" max="100" className="field-input" value={courseForm.progress} onChange={(e) => setCourseForm({ ...courseForm, progress: Number(e.target.value) })} /></Field>
          <Field label="Hours"><input type="number" min="0" step="0.5" className="field-input" value={courseForm.hours} onChange={(e) => setCourseForm({ ...courseForm, hours: Number(e.target.value) })} /></Field>
          <Field label="Certificate URL"><input className="field-input" value={courseForm.certificate_url} onChange={(e) => setCourseForm({ ...courseForm, certificate_url: e.target.value })} /></Field>
          <Field label="Completed on"><input type="date" className="field-input" value={courseForm.completed_on} onChange={(e) => setCourseForm({ ...courseForm, completed_on: e.target.value })} /></Field>
          <Field label="Notes" className="sm:col-span-2"><textarea rows={2} className="field-input" value={courseForm.notes} onChange={(e) => setCourseForm({ ...courseForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setCourseModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save course</button>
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
