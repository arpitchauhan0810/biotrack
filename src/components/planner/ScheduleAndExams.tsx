import React, { useMemo, useState } from "react";
import { Plus, Trash2, CheckCircle2, Circle, Clock, CalendarDays } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { accentFor } from "@/lib/colorAccents";
import { createId, daysUntil, formatDate } from "@/lib/utils";
import { Field, ProgressBar, SectionCard } from "@/components/common/ui";

export interface ScheduleBlock {
  id: string;
  rotation: "A" | "B";
  day: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
  start: string;
  end: string;
  subject: string;
  kind: "class" | "lab" | "study";
  location?: string;
}

export interface ExamSubtask {
  id: string;
  title: string;
  done: boolean;
}

const DAYS: ScheduleBlock["day"][] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function ScheduleAndExams() {
  const { data, getSetting, setSetting, notify } = useBioTrack();

  // Rotating Week A / Week B block schedule stored cleanly in AppSetting (zero schema break)
  const schedule = useMemo<ScheduleBlock[]>(() => {
    try {
      const parsed = JSON.parse(getSetting("weekly_schedule", "[]"));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [getSetting]);

  const activeRotation = getSetting("active_schedule_week", "A") === "B" ? "B" : "A";
  const [selectedDay, setSelectedDay] = useState<ScheduleBlock["day"]>("Mon");
  const [subject, setSubject] = useState(data.Subject[0]?.name || "");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [blockKind, setBlockKind] = useState<ScheduleBlock["kind"]>("class");
  const [location, setLocation] = useState("");

  // Exam subtask breakdown map keyed by exam ID
  const examSubtasks = useMemo<Record<string, ExamSubtask[]>>(() => {
    try {
      const parsed = JSON.parse(getSetting("exam_subtasks", "{}"));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }, [getSetting]);

  const [newSubtaskByExam, setNewSubtaskByExam] = useState<Record<string, string>>({});

  const examEntries = useMemo(() => {
    const items: Array<{ id: string; title: string; subject: string; date: string | null }> = [];
    data.Subject.filter((s) => s.exam_date && s.status !== "completed").forEach((s) => {
      items.push({ id: `sub_${s.id}`, title: `${s.name} Exam`, subject: s.name, date: s.exam_date || null });
    });
    data.Deadline.filter((d) => d.type === "exam" && d.status === "open").forEach((d) => {
      items.push({ id: `dl_${d.id}`, title: d.title, subject: d.subject || "Exam", date: d.due_date || null });
    });
    return items.sort((a, b) => {
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date.localeCompare(b.date);
    });
  }, [data.Deadline, data.Subject]);

  const dayBlocks = useMemo(
    () =>
      schedule
        .filter((b) => b.rotation === activeRotation && b.day === selectedDay)
        .sort((a, b) => a.start.localeCompare(b.start)),
    [schedule, activeRotation, selectedDay],
  );

  const addBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    const next: ScheduleBlock[] = [
      ...schedule,
      {
        id: createId("blk"),
        rotation: activeRotation,
        day: selectedDay,
        start,
        end,
        subject: subject.trim(),
        kind: blockKind,
        location: location.trim() || undefined,
      },
    ];
    await setSetting("weekly_schedule", JSON.stringify(next));
    setLocation("");
    notify(`Added ${activeRotation}-week ${selectedDay} block.`);
  };

  const removeBlock = async (id: string) => {
    await setSetting("weekly_schedule", JSON.stringify(schedule.filter((b) => b.id !== id)));
  };

  const updateExamTasks = async (examId: string, tasks: ExamSubtask[]) => {
    const next = { ...examSubtasks, [examId]: tasks };
    await setSetting("exam_subtasks", JSON.stringify(next));
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Rotating / Block Weekly Schedule */}
      <SectionCard
        title="Weekly Block Schedule"
        description="Lightweight rotating Week A / B class, lab & study timetable."
        actions={
          <div className="inline-flex rounded-lg border border-border bg-background p-0.5 text-xs">
            {(["A", "B"] as const).map((rot) => (
              <button
                key={rot}
                type="button"
                onClick={() => void setSetting("active_schedule_week", rot)}
                className={`min-h-[34px] rounded-md px-3 font-medium ${
                  activeRotation === rot ? "bg-accent text-foreground" : "text-muted-foreground"
                }`}
              >
                Week {rot}
              </button>
            ))}
          </div>
        }
      >
        <div className="min-w-0 space-y-4">
          <div className="grid min-w-0 grid-cols-7 gap-1">
            {DAYS.map((day) => {
              const count = schedule.filter((b) => b.rotation === activeRotation && b.day === day).length;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`flex min-h-[40px] min-w-0 flex-col items-center justify-center rounded-lg border px-0.5 text-[11px] font-medium sm:flex-row sm:gap-1 sm:px-2 sm:text-xs ${
                    selectedDay === day
                      ? "border-primary/45 bg-accent text-foreground"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  <span className="truncate">{day}</span>
                  {count > 0 && <span className="stat-num text-[9px] leading-none text-primary sm:text-[10px]">{count}</span>}
                </button>
              );
            })}
          </div>

          {dayBlocks.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              No blocks scheduled for Week {activeRotation} · {selectedDay}.
            </p>
          ) : (
            <div className="space-y-2">
              {dayBlocks.map((b) => {
                const ac = accentFor(b.subject);
                return (
                  <div key={b.id} className="panel-subtle flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: ac.dot }} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{b.subject}</p>
                        <p className="flex items-center gap-2 text-[11px] text-muted-foreground stat-num">
                          <Clock className="h-3 w-3" /> {b.start}–{b.end} · <span className="capitalize">{b.kind}</span>
                          {b.location ? ` · ${b.location}` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-icon h-9 w-9 text-rose-400"
                      onClick={() => void removeBlock(b.id)}
                      aria-label={`Remove ${b.subject} block`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <form onSubmit={addBlock} className="hairline grid gap-2 pt-3 sm:grid-cols-2">
            <Field label="Subject / Block" required className="sm:col-span-2">
              <input
                required
                list="bt-sched-subjects"
                className="field-input text-xs"
                placeholder="e.g. Cell Biology Lecture"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
              <datalist id="bt-sched-subjects">
                {data.Subject.map((s) => <option key={s.id} value={s.name} />)}
              </datalist>
            </Field>
            <div className="grid min-w-0 grid-cols-2 gap-2">
              <Field label="Start"><input type="time" className="field-input text-xs" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
              <Field label="End"><input type="time" className="field-input text-xs" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
            </div>
            <div className="grid min-w-0 grid-cols-2 gap-2">
              <Field label="Type">
                <select className="field-input text-xs" value={blockKind} onChange={(e) => setBlockKind(e.target.value as ScheduleBlock["kind"])}>
                  <option value="class">Class</option>
                  <option value="lab">Lab</option>
                  <option value="study">Study</option>
                </select>
              </Field>
              <Field label="Room / Link">
                <input className="field-input text-xs" placeholder="Lab 2" value={location} onChange={(e) => setLocation(e.target.value)} />
              </Field>
            </div>
            <button type="submit" className="btn-secondary min-h-[42px] text-xs sm:col-span-2">
              <Plus className="h-3.5 w-3.5" /> Add block to Week {activeRotation} · {selectedDay}
            </button>
          </form>
        </div>
      </SectionCard>

      {/* Exam Countdown Cards with Checkable Study Subtasks */}
      <SectionCard
        title="Exam Countdowns & Revision Breakdown"
        description="Break each upcoming exam into calm, checkable study subtasks."
      >
        {examEntries.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No upcoming exams tracked yet. Add an exam date in Academics or via Dashboard Quick Add.
          </p>
        ) : (
          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
            {examEntries.map((exam) => {
              const ac = accentFor(exam.subject);
              const left = daysUntil(exam.date);
              const tasks = examSubtasks[exam.id] || [];
              const doneCount = tasks.filter((t) => t.done).length;
              const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
              const draftVal = newSubtaskByExam[exam.id] || "";

              return (
                <div key={exam.id} className="panel-subtle space-y-2.5 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: ac.dot }} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{exam.title}</p>
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <CalendarDays className="h-3 w-3" />
                          {exam.date ? formatDate(exam.date) : "Date TBD"}
                        </p>
                      </div>
                    </div>
                    <span className="goal-pill shrink-0">
                      {left === null ? "Date TBD" : left === 0 ? "Today" : left > 0 ? `${left}d left` : `${Math.abs(left)}d past`}
                    </span>
                  </div>

                  {tasks.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[10px] text-muted-foreground stat-num">
                        <span>Prep progress</span>
                        <span>{doneCount}/{tasks.length} ({pct}%)</span>
                      </div>
                      <ProgressBar value={pct} />
                      <div className="space-y-1 pt-1">
                        {tasks.map((task) => (
                          <div key={task.id} className="flex items-center justify-between gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                void updateExamTasks(
                                  exam.id,
                                  tasks.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)),
                                )
                              }
                              className="flex flex-1 items-center gap-2 text-left"
                            >
                              {task.done ? (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                              ) : (
                                <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                              )}
                              <span className={task.done ? "line-through text-muted-foreground" : "text-foreground"}>
                                {task.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              className="text-rose-400 hover:opacity-80"
                              aria-label={`Remove subtask ${task.title}`}
                              onClick={() => void updateExamTasks(exam.id, tasks.filter((t) => t.id !== task.id))}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <form
                    className="flex gap-1.5 pt-1"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!draftVal.trim()) return;
                      await updateExamTasks(exam.id, [
                        ...tasks,
                        { id: createId("est"), title: draftVal.trim(), done: false },
                      ]);
                      setNewSubtaskByExam((prev) => ({ ...prev, [exam.id]: "" }));
                    }}
                  >
                    <input
                      className="field-input min-h-[36px] py-1 text-xs"
                      placeholder="Add study subtask (e.g. Unit 1–2 past paper)"
                      value={draftVal}
                      onChange={(e) => setNewSubtaskByExam((prev) => ({ ...prev, [exam.id]: e.target.value }))}
                    />
                    <button type="submit" className="btn-secondary min-h-[36px] shrink-0 px-2.5 text-xs" aria-label={`Add subtask for ${exam.title}`}>
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
