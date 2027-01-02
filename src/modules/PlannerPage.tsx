import React, { useEffect, useMemo, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Plus, CheckCircle2, Circle, Flame, Trash2, ChevronLeft, ChevronRight, Save, Download } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { buildHabitTogglePatch } from "@/lib/progress";
import { sendBrowserNotification } from "@/lib/notifications";
import { exportCalendarIcs } from "@/lib/ics";
import { ScheduleAndExams } from "@/components/planner/ScheduleAndExams";
import { formatDate, todayIso } from "@/lib/utils";
import { Field, PageHeader, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { ConfirmDelete } from "@/components/common/Modal";

export function PlannerPage() {
  const { data, addRecord, updateRecord, deleteRecord, getSetting, setSetting, activeFocusTask, setActiveFocusTask, notify } = useBioTrack();
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayIso());

  // Pomodoro timer state (honors adaptive questionnaire default focus duration)
  const [modeMinutes, setModeMinutes] = useState(() => {
    const saved = Number(getSetting("preferred_focus_minutes", "25"));
    return saved === 50 || saved === 90 ? saved : 25;
  });
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const saved = Number(getSetting("preferred_focus_minutes", "25"));
    return (saved === 50 || saved === 90 ? saved : 25) * 60;
  });
  const [running, setRunning] = useState(false);
  const [focusLabel, setFocusLabel] = useState(() => activeFocusTask?.title || "Focused study session");
  const [linkedTaskId, setLinkedTaskId] = useState<string>(() => activeFocusTask?.id || "");
  const [manualMinutes, setManualMinutes] = useState(45);
  const completedCycleRef = useRef(false);

  // Weekly Sunday reflection state (stored in AppSetting `weekly_reflections` JSON array)
  const isSunday = new Date().getDay() === 0;
  const [showReflection, setShowReflection] = useState(isSunday);
  const [reflectionText, setReflectionText] = useState("");

  useEffect(() => {
    if (activeFocusTask) {
      setLinkedTaskId(activeFocusTask.id);
      setFocusLabel(activeFocusTask.title);
      setActiveFocusTask(null);
    }
  }, [activeFocusTask, setActiveFocusTask]);

  const openMilestones = useMemo(
    () => data.RoadmapTask.filter((t) => t.status !== "done").slice(0, 40),
    [data.RoadmapTask],
  );

  const reflections = useMemo<Array<{ date: string; text: string }>>(() => {
    try {
      const parsed = JSON.parse(getSetting("weekly_reflections", "[]"));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [getSetting]);

  const [newHabitName, setNewHabitName] = useState("");
  const [newHabitTarget, setNewHabitTarget] = useState(5);
  const [deleteHabit, setDeleteHabit] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (!running) return;
    completedCycleRef.current = false;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (running && secondsLeft === 0 && !completedCycleRef.current) {
      completedCycleRef.current = true;
      setRunning(false);
      setSecondsLeft(modeMinutes * 60);
      void addRecord("StudySession", {
        minutes: modeMinutes,
        focus: focusLabel.trim() || "Focus session",
        kind: modeMinutes >= 50 ? "deep_work" : "pomodoro",
        date: todayIso(),
        notes: linkedTaskId ? `task:${linkedTaskId}` : null,
      });
      if (linkedTaskId) {
        const task = data.RoadmapTask.find((t) => t.id === linkedTaskId);
        if (task) {
          const addedHrs = Number((modeMinutes / 60).toFixed(2));
          void updateRecord("RoadmapTask", task.id, {
            actual_hours: Number(((Number(task.actual_hours) || 0) + addedHrs).toFixed(2)),
            status: task.status === "todo" ? "in_progress" : task.status,
          });
        }
      }
      notify(`Logged ${modeMinutes}m focus session!`);
      if (getSetting("notifications_enabled", "false") === "true") {
        sendBrowserNotification("Focus session complete", `Logged ${modeMinutes}m: ${focusLabel.trim() || "Focus session"}`, "biotrack-pomodoro");
      }
    }
  }, [running, secondsLeft, modeMinutes, focusLabel, linkedTaskId, data.RoadmapTask, addRecord, updateRecord, notify, getSetting]);

  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [calMonth]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, Array<{ label: string; kind: string }>>();
    const push = (date: string | null | undefined, label: string, kind: string) => {
      if (!date) return;
      const list = map.get(date) || [];
      list.push({ label, kind });
      map.set(date, list);
    };
    data.Deadline.forEach((d) => push(d.due_date, d.title, d.type));
    data.Subject.forEach((s) => push(s.exam_date, `${s.name} Exam`, "exam"));
    data.RoadmapTask.forEach((t) => push(t.due_date, t.title, "task"));
    data.RoadmapTask.forEach((t) => push(t.revision_date, `Revise: ${t.title}`, "review"));
    data.University.forEach((u) => push(u.deadline, `${u.name} Deadline`, "application"));
    data.Scholarship.forEach((s) => push(s.window_close, `${s.name} Closes`, "application"));
    data.ResearchContact.forEach((c) => push(c.follow_up, `Follow-up: ${c.name}`, "other"));
    return map;
  }, [data]);

  const selectedEvents = eventsByDate.get(selectedDate) || [];
  const totalMinutes = data.StudySession.reduce((s, x) => s + (Number(x.minutes) || 0), 0);
  const todayMinutes = data.StudySession.filter((s) => s.date === todayIso()).reduce((s, x) => s + (Number(x.minutes) || 0), 0);
  const longestStreak = data.Habit.reduce((m, h) => Math.max(m, h.streak || 0), 0);
  const today = todayIso();

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module K · Execution Rhythm"
        title="Calendar & Productivity"
        description="Monthly event calendar aggregated across all modules, live Pomodoro & Deep Work timer, study session logger, and habit streaks."
        actions={
          <button
            type="button"
            className="btn-secondary text-xs"
            onClick={() => {
              const count = exportCalendarIcs(data);
              notify(count ? `Exported ${count} dated event${count === 1 ? "" : "s"} to biotrack-calendar.ics` : "Exported empty .ics (add dates to exams/deadlines first).");
            }}
          >
            <Download className="h-4 w-4" /> Export .ics
          </button>
        }
      />

      <div className="bt-stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Today Focus" value={`${todayMinutes}m`} hint="Logged focus minutes today" tone="teal" accent />
        <StatTile label="Total Focus Hours" value={`${(totalMinutes / 60).toFixed(1)}h`} hint={`${data.StudySession.length} recorded sessions`} tone="sky" />
        <StatTile label="Longest Streak" value={`${longestStreak}d`} hint="Active daily habit streak" tone="amber" />
        <StatTile label="Upcoming Events" value={eventsByDate.size} hint="Dated deadlines across BioTrack" tone="indigo" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Monthly Calendar */}
        <SectionCard
          title={calMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
          description="Select a date to view aggregated exams, deadlines, revisions & applications."
          className="lg:col-span-2"
          actions={
            <div className="flex items-center gap-1">
              <button className="btn-ghost h-8 w-8 p-0" onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
              <button className="btn-secondary text-xs px-2.5 py-1" onClick={() => { const n = new Date(); setCalMonth(new Date(n.getFullYear(), n.getMonth(), 1)); setSelectedDate(todayIso()); }}>Today</button>
              <button className="btn-ghost h-8 w-8 p-0" onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))} aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
            </div>
          }
        >
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono uppercase text-muted-foreground mb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, i) => {
              if (!cell.iso) return <div key={`blank_${i}`} className="h-12 sm:h-14" />;
              const evs = eventsByDate.get(cell.iso) || [];
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === today;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso!)}
                  className={`flex h-12 min-w-0 flex-col items-start justify-between overflow-hidden rounded-lg border p-1 text-left transition-colors sm:h-14 sm:p-1.5 ${
                    isSelected
                      ? "border-primary bg-primary/15"
                      : isToday
                        ? "border-primary/40 bg-secondary/80"
                        : "border-border/50 bg-background/40 hover:border-border"
                  }`}
                >
                  <span className={`stat-num text-xs ${isToday ? "font-semibold text-primary" : "text-foreground"}`}>{cell.day}</span>
                  {evs.length > 0 && (
                    <span className="max-w-full truncate rounded bg-primary/20 px-1 font-mono text-[9px] text-primary">
                      {evs.length}<span className="hidden sm:inline"> evt</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-4 border-t border-border/60 pt-3">
            <p className="label-mono mb-2">Events on {formatDate(selectedDate)}</p>
            {selectedEvents.length === 0 ? (
              <p className="text-xs text-muted-foreground">No dated deadlines or revisions on this day.</p>
            ) : (
              <div className="space-y-1.5">
                {selectedEvents.map((ev, idx) => (
                  <div key={idx} className="panel-subtle flex min-w-0 items-center justify-between gap-2 px-3 py-2 text-xs">
                    <span className="min-w-0 break-words text-foreground">{ev.label}</span>
                    <StatusPill status={ev.kind} className="shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </SectionCard>

        {/* Pomodoro Timer */}
        <SectionCard title="Pomodoro & Deep Work Timer" description="Auto-logs finished sessions into IndexedDB.">
          <div className="space-y-4">
            <div className="flex justify-center gap-2">
              {[25, 50, 90].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setModeMinutes(m);
                    setSecondsLeft(m * 60);
                  }}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold ${modeMinutes === m ? "border-primary bg-accent text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
                >
                  {m}m
                </button>
              ))}
            </div>

            <div className="panel-hero flex flex-col items-center justify-center py-6">
              {(() => {
                const totalSecs = Math.max(1, modeMinutes * 60);
                const progress = 1 - secondsLeft / totalSecs;
                const r = 64;
                const c = 2 * Math.PI * r;
                const offset = c * (1 - progress);
                return (
                  <div className="relative flex h-[152px] w-[152px] items-center justify-center">
                    <svg width="152" height="152" className="-rotate-90" aria-hidden="true">
                      <defs>
                        <linearGradient id="btPomoRing" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#e5a92a" />
                          <stop offset="55%" stopColor="#d99b1e" />
                          <stop offset="100%" stopColor="#059669" />
                        </linearGradient>
                      </defs>
                      <circle cx="76" cy="76" r={r} fill="none" stroke="var(--hairline-strong)" strokeWidth="7" opacity="0.45" />
                      <circle
                        cx="76"
                        cy="76"
                        r={r}
                        fill="none"
                        stroke="url(#btPomoRing)"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={c}
                        strokeDashoffset={offset}
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="stat-num text-3xl font-semibold tracking-wider text-foreground">{mm}:{ss}</span>
                      <span className="mt-1 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${running ? "bt-pulse-dot" : ""}`}
                          style={{ background: running ? "var(--accent-teal)" : "var(--hairline-strong)" }}
                        />
                        {running ? "Focusing…" : "Ready"}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            <Field label="Link to subject or milestone (optional)">
              <select
                className="field-input text-xs"
                value={linkedTaskId}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setLinkedTaskId(nextVal);
                  if (nextVal.startsWith("sub:")) {
                    const sub = data.Subject.find((s) => s.id === nextVal.slice(4));
                    if (sub) setFocusLabel(sub.name);
                  } else {
                    const found = openMilestones.find((m) => m.id === nextVal);
                    if (found) setFocusLabel(found.title);
                  }
                }}
              >
                <option value="">Free focus (no link)</option>
                {data.Subject.length > 0 && (
                  <optgroup label="Subjects">
                    {data.Subject.map((s) => (
                      <option key={`sub_${s.id}`} value={`sub:${s.id}`}>
                        {s.name}{s.code ? ` (${s.code})` : ""}
                      </option>
                    ))}
                  </optgroup>
                )}
                {openMilestones.length > 0 && (
                  <optgroup label="Open Milestones & Tasks">
                    {openMilestones.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.month})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </Field>

            <Field label="Session focus">
              <input className="field-input" value={focusLabel} onChange={(e) => setFocusLabel(e.target.value)} />
            </Field>

            <div className="flex gap-2">
              <button type="button" className="btn-primary flex-1" onClick={() => setRunning((r) => !r)}>
                {running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Start</>}
              </button>
              <button type="button" className="btn-secondary" onClick={() => { setRunning(false); setSecondsLeft(modeMinutes * 60); }} aria-label="Reset timer">
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="hairline pt-3 space-y-2">
              <p className="label-mono">Log manual study block</p>
              <div className="flex gap-2">
                <input type="number" min="5" max="600" className="field-input w-24" value={manualMinutes} onChange={(e) => setManualMinutes(Number(e.target.value))} />
                <button
                  type="button"
                  className="btn-secondary flex-1 text-xs"
                  onClick={async () => {
                    await addRecord("StudySession", {
                      minutes: Number(manualMinutes) || 30,
                      focus: focusLabel.trim() || "Manual study",
                      kind: "manual",
                      date: selectedDate,
                      notes: null,
                    });
                    notify(`Logged ${manualMinutes}m manual session.`);
                  }}
                >
                  <Save className="h-3.5 w-3.5" /> Log min
                </button>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Habits & Recent Sessions */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          title="Daily Habits & Streaks"
          actions={
            <img src="./images/icons/streak.png" alt="" aria-hidden="true" className="bt-cutout hidden h-9 w-9 sm:block" />
          }
        >
          <form
            className="mb-4 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newHabitName.trim()) return;
              await addRecord("Habit", { name: newHabitName.trim(), streak: 0, target_per_week: Number(newHabitTarget) || 5, total_done: 0, last_done: null, history_dates: [] });
              setNewHabitName("");
              notify("Habit added.");
            }}
          >
            <input className="field-input min-w-0 flex-1" placeholder="New habit (e.g. Solve 2 Rosalind problems)" value={newHabitName} onChange={(e) => setNewHabitName(e.target.value)} />
            <input type="number" min="1" max="7" className="field-input w-16" value={newHabitTarget} onChange={(e) => setNewHabitTarget(Number(e.target.value))} title="Target per week" />
            <button type="submit" className="btn-primary shrink-0"><Plus className="h-4 w-4" /></button>
          </form>
          <div className="space-y-2">
            {data.Habit.map((h) => {
              const doneToday = h.last_done === today;
              return (
                <div key={h.id} className="panel-subtle flex items-center justify-between gap-3 px-3 py-2.5">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    onClick={async () => {
                      const { doneNow, patch } = buildHabitTogglePatch(h, today);
                      await updateRecord("Habit", h.id, patch);
                      if (doneNow) notify(`Checked off: ${h.name}`);
                    }}
                  >
                    {doneToday ? <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" /> : <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{h.name}</p>
                      <p className="text-[11px] text-muted-foreground">Target {h.target_per_week}×/week · {h.total_done} total</p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-xs" style={{ color: "var(--accent-amber)" }}><Flame className="h-3.5 w-3.5" />{h.streak}d</span>
                    <button className="btn-ghost h-7 w-7 p-0" style={{ color: "var(--accent-rose)" }} onClick={() => setDeleteHabit({ id: h.id, name: h.name })} aria-label={`Delete ${h.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title="Recent Focus Sessions">
          {data.StudySession.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Start the Pomodoro timer or log a manual session to build your study history.</p>
          ) : (
            <div className="divide-y divide-border/55 max-h-72 overflow-y-auto">
              {[...data.StudySession].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 15).map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-foreground">{s.focus}</p>
                    <p className="text-muted-foreground">{formatDate(s.date)} · {s.kind.replace(/_/g, " ")}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="stat-num text-primary font-semibold">{s.minutes}m</span>
                    <button style={{ color: "var(--accent-rose)" }} className="hover:opacity-80" onClick={() => void deleteRecord("StudySession", s.id)} aria-label="Delete session"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Rotating Week A/B Schedule & Exam Countdowns with Subtasks */}
      <ScheduleAndExams />

      {/* Gentle Sunday 1-Line Weekly Reflection Prompt */}
      <SectionCard
        title="Weekly Reflection"
        description={
          isSunday
            ? "Sunday check-in: one calm sentence tied to this week's milestones."
            : "Optional 1-line check-in to keep your goals aligned (auto-highlighted on Sundays)."
        }
        actions={
          <button
            type="button"
            className="btn-ghost text-xs"
            onClick={() => setShowReflection((v) => !v)}
          >
            {showReflection ? "Hide" : "Write 1-line reflection"}
          </button>
        }
      >
        {showReflection && (
          <form
            className="mb-3 flex flex-col gap-2 sm:flex-row"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!reflectionText.trim()) return;
              const next = [{ date: todayIso(), text: reflectionText.trim().slice(0, 240) }, ...reflections].slice(0, 24);
              await setSetting("weekly_reflections", JSON.stringify(next));
              setReflectionText("");
              notify("Weekly reflection saved locally.");
            }}
          >
            <input
              className="field-input flex-1 text-xs"
              placeholder="What one milestone moved your goal forward this week?"
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
            />
            <button type="submit" className="btn-primary min-h-[42px] shrink-0 text-xs">
              <Save className="h-3.5 w-3.5" /> Save line
            </button>
          </form>
        )}
        {reflections.length === 0 ? (
          <p className="text-xs text-muted-foreground">No reflections saved yet — completely optional.</p>
        ) : (
          <ul className="space-y-1.5 text-xs">
            {reflections.slice(0, 5).map((r, i) => (
              <li key={`${r.date}_${i}`} className="panel-subtle flex items-start justify-between gap-3 px-3 py-2">
                <span className="text-foreground">{r.text}</span>
                <span className="stat-num shrink-0 text-[10px] text-muted-foreground">{formatDate(r.date)}</span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <ConfirmDelete
        open={Boolean(deleteHabit)}
        onClose={() => setDeleteHabit(null)}
        itemName={deleteHabit?.name || ""}
        onConfirm={async () => {
          if (deleteHabit) {
            await deleteRecord("Habit", deleteHabit.id);
            notify("Habit deleted.", "info");
          }
        }}
      />
    </div>
  );
}
