import React, { Suspense, lazy, useMemo, useState } from "react";
import { StackedBarChart, SparklineTrend } from "@/components/common/Charts";
import { ContributionHeatmap } from "@/components/common/ContributionHeatmap";
import { accentFor, normalizeTaskProgress, statusFromProgress } from "@/lib/colorAccents";

const QuickAddModal = lazy(() =>
  import("@/components/common/QuickAddModal").then((m) => ({ default: m.QuickAddModal })),
);
import {
  GraduationCap,
  GitBranch,
  FlaskConical,
  Award,
  Languages,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  Clock,
  CalendarDays,
  ArrowRight,
  RotateCcw,
  Play,
  Target,
  Plus,
} from "lucide-react";
import { useBioTrack, DEFAULT_DASHBOARD_WIDGETS } from "@/lib/store";
import { ROUTE_MODULE_MAP } from "@/lib/templates";
import { cgpa, earnedCredits, maxScalePoints, totalCredits } from "@/lib/academics";
import { buildHabitTogglePatch, calculateIeltsOverall } from "@/lib/progress";
import { currentMonthIso, daysUntil, formatDate, formatMonth, todayIso } from "@/lib/utils";
import { PageHeader, ProgressBar, ProgressRing, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { Modal, StateLegend } from "@/components/common/Modal";

const MAX_MONTHS_PREVIEW = 12;

export function DashboardPage() {
  const {
    data,
    gradingScale,
    getSetting,
    setRoute,
    dashboardWidgets,
    setDashboardWidgets,
    enabledModules,
    updateRecord,
    setActiveFocusTask,
    notify,
  } = useBioTrack();
  const [customiseOpen, setCustomiseOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const metrics = useMemo(() => {
    const rmTotal = data.RoadmapTask.length;
    const rmDone = data.RoadmapTask.filter((t) => t.status === "done").length;
    const rmPct = rmTotal ? Math.round((rmDone / rmTotal) * 100) : 0;

    const curMonth = currentMonthIso();
    const monthTasks = data.RoadmapTask.filter((t) => t.month === curMonth);
    const monthDone = monthTasks.filter((t) => t.status === "done").length;
    const monthPct = monthTasks.length ? Math.round((monthDone / monthTasks.length) * 100) : 0;

    const currentSem = Number(getSetting("current_semester", "1")) || 1;
    const semSubjects = data.Subject.filter((s) => Number(s.semester) === currentSem);
    const semCompleted = semSubjects.filter((s) => s.status === "completed").length;

    const currentCgpa = cgpa(data.Subject, gradingScale);
    const scaleMax = maxScalePoints(gradingScale);
    const earned = earnedCredits(data.Subject, gradingScale);
    const registered = totalCredits(data.Subject);

    const portfolioProjects = data.Project.filter((p) => p.kind === "portfolio");
    const completedProjects = portfolioProjects.filter((p) => p.status === "completed").length;
    const projectTasksDone = data.ProjectTask.filter((t) => t.done).length;

    const activeInternships = data.Internship.filter((i) =>
      ["applied", "interview", "offer", "completed"].includes(i.status),
    ).length;

    const scholarshipsApplied = data.Scholarship.filter((s) =>
      ["preparing", "submitted", "interview", "awarded"].includes(s.status),
    ).length;

    const fullyFundedCount = data.Scholarship.filter((s) => s.funding_type === "fully_funded").length;

    const ieltsScores = data.IeltsRecord.map((r) => calculateIeltsOverall(r)).filter(
      (n): n is number => n !== null,
    );
    const latestIelts = ieltsScores.length ? ieltsScores[ieltsScores.length - 1] : null;
    const bestIelts = ieltsScores.length ? Math.max(...ieltsScores) : null;

    const studyMinutes = data.StudySession.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
    const skillHours = data.Skill.reduce((sum, s) => sum + (Number(s.hours) || 0), 0);
    const courseHours = data.Course.reduce((sum, c) => sum + (Number(c.hours) || 0), 0);
    const totalHours = Number((studyMinutes / 60 + skillHours + courseHours).toFixed(1));

    const openDeadlines = data.Deadline.filter((d) => d.status === "open").sort((a, b) => {
      if (!a.due_date && !b.due_date) return 0;
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return a.due_date.localeCompare(b.due_date);
    });

    // Monthly roadmap progress (Nov 2026 – May 2027 core + next milestones)
    const months = Array.from(new Set(data.RoadmapTask.map((t) => t.month))).sort();
    const monthlySeries = months.slice(0, MAX_MONTHS_PREVIEW).map((m) => {
      const items = data.RoadmapTask.filter((t) => t.month === m);
      const done = items.filter((t) => t.status === "done").length;
      return {
        month: formatMonth(m).replace(" 20", " '"),
        total: items.length,
        done,
        remaining: items.length - done,
      };
    });

    // Last 7 days study minutes
    const dailySeries = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const mins = data.StudySession.filter((s) => s.date === iso).reduce((sum, s) => sum + s.minutes, 0);
      return {
        day: d.toLocaleDateString("en-IN", { weekday: "short" }),
        hours: Number((mins / 60).toFixed(2)),
      };
    });

    const today = todayIso();
    const habitsDoneToday = data.Habit.filter((h) => h.last_done === today).length;

    const prioRank: Record<string, number> = { high: 0, medium: 1, low: 2 };
    const nextBestTask = [...data.RoadmapTask]
      .filter((t) => t.status !== "done")
      .sort((a, b) => {
        // In-progress first, then current/earliest month, then highest priority
        const activeA = a.status === "in_progress" ? 0 : 1;
        const activeB = b.status === "in_progress" ? 0 : 1;
        if (activeA !== activeB) return activeA - activeB;
        const mCmp = a.month.localeCompare(b.month);
        if (mCmp !== 0) return mCmp;
        return (prioRank[a.priority] ?? 3) - (prioRank[b.priority] ?? 3);
      })[0] || null;

    const nearestExam = useMemoExam(data.Subject, data.Deadline);

    return {
      rmTotal,
      rmDone,
      rmPct,
      curMonth,
      monthTasks,
      monthDone,
      monthPct,
      currentSem,
      semSubjects,
      semCompleted,
      currentCgpa,
      scaleMax,
      earned,
      registered,
      portfolioProjects,
      completedProjects,
      projectTasksDone,
      activeInternships,
      scholarshipsApplied,
      fullyFundedCount,
      latestIelts,
      bestIelts,
      totalHours,
      studyMinutes,
      openDeadlines,
      monthlySeries,
      dailySeries,
      habitsDoneToday,
      nextBestTask,
      nearestExam,
      today,
    };
  }, [data, gradingScale, getSetting]);

  const moveWidget = (index: number, delta: number) => {
    const next = [...dashboardWidgets];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    void setDashboardWidgets(next);
  };

  const toggleWidget = (id: string) => {
    const next = dashboardWidgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w));
    void setDashboardWidgets(next);
  };

  const renderWidget = (id: string) => {
    switch (id) {
      case "kpis": {
        const cgpaTarget = getSetting("cgpa_target", "9.0");
        const examLabel = getSetting("english_exam_label", "IELTS");
        const examTarget = getSetting("ielts_target_range", "7.0 – 7.5");
        return (
          <div key={id} className="bt-stagger grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              label="Roadmap Progress"
              value={`${metrics.rmPct}%`}
              pill={<span className="goal-pill">{metrics.rmDone} / {metrics.rmTotal}</span>}
              icon={CheckCircle2}
              tone="teal"
              ring={metrics.rmPct}
              accent={metrics.rmDone > 0}
              action={
                <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setRoute("roadmap")}>
                  Open →
                </button>
              }
            />
            <StatTile
              label="Cumulative GPA"
              value={metrics.currentCgpa !== null ? `${metrics.currentCgpa.toFixed(2)}` : "—"}
              hint={metrics.currentCgpa !== null ? `/ ${metrics.scaleMax} · ${metrics.earned}/${metrics.registered} cr` : undefined}
              pill={<span className="goal-pill">Goal {cgpaTarget} CGPA</span>}
              icon={GraduationCap}
              tone="indigo"
              accent={metrics.currentCgpa !== null}
              action={
                <button type="button" className="text-xs font-medium hover:underline" style={{ color: "var(--accent-indigo)" }} onClick={() => setRoute("academics")}>
                  {metrics.currentCgpa !== null ? "Transcript →" : "Add score →"}
                </button>
              }
            />
            <StatTile
              label="Logged Study"
              value={`${metrics.totalHours}h`}
              hint={`${data.Skill.length} skills tracked`}
              icon={Clock}
              tone="sky"
              accent={metrics.totalHours > 0}
              action={
                <button type="button" className="text-xs font-medium hover:underline" style={{ color: "var(--accent-sky)" }} onClick={() => setRoute("planner")}>
                  Start focus →
                </button>
              }
            />
            <StatTile
              label={`${examLabel} Band`}
              value={metrics.latestIelts !== null ? metrics.latestIelts.toFixed(1) : "—"}
              pill={<span className="goal-pill">Goal {examTarget}</span>}
              icon={Languages}
              tone="amber"
              accent={metrics.latestIelts !== null}
              action={
                <button type="button" className="text-xs font-medium hover:underline" style={{ color: "var(--accent-amber)" }} onClick={() => setRoute("ielts")}>
                  {metrics.latestIelts !== null ? "History →" : "Add score →"}
                </button>
              }
            />
          </div>
        );
      }

      case "goals": {
        const habitPct = data.Habit.length ? Math.round((metrics.habitsDoneToday / data.Habit.length) * 100) : 0;
        const semPct = metrics.semSubjects.length ? Math.round((metrics.semCompleted / metrics.semSubjects.length) * 100) : 0;
        const goalRows = [
          {
            label: `Monthly roadmap · ${formatMonth(metrics.curMonth)}`,
            meta: `${metrics.monthDone} / ${metrics.monthTasks.length} tasks`,
            pct: metrics.monthPct,
            tone: "teal" as const,
            onClick: () => setRoute("roadmap"),
          },
          {
            label: "Daily research & study habits",
            meta: `${metrics.habitsDoneToday} / ${data.Habit.length} today`,
            pct: habitPct,
            tone: "amber" as const,
            onClick: () => setRoute("planner"),
          },
          {
            label: `Semester ${metrics.currentSem} coursework`,
            meta: `${metrics.semCompleted} / ${metrics.semSubjects.length} subjects · ${metrics.registered} cr`,
            pct: semPct,
            tone: "indigo" as const,
            onClick: () => setRoute("academics"),
          },
        ];
        return (
          <SectionCard
            key={id}
            title="Daily & Weekly Goals"
            description={`Focused rhythm for ${formatMonth(metrics.curMonth)}`}
            actions={
              <div className="flex items-center gap-2">
                <img src="./images/icons/streak.png" alt="" aria-hidden="true" className="bt-cutout hidden h-8 w-8 sm:block" />
                <button className="btn-ghost text-xs" onClick={() => setRoute("planner")}>
                  Open planner <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            }
          >
            {/* Compact scannable editorial progress rows */}
            <div className="divide-y divide-border">
              {goalRows.map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.onClick}
                  className="flex w-full items-center gap-3.5 py-2.5 text-left hover:opacity-90 focus-ring rounded-xl"
                >
                  <ProgressRing value={row.pct} size={40} strokeWidth={3.5} tone={row.tone} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-foreground">{row.label}</span>
                      <span className="stat-num shrink-0 text-xs text-muted-foreground">{row.meta}</span>
                    </div>
                    <ProgressBar value={row.pct} tone={row.tone} className="mt-1.5" />
                  </div>
                </button>
              ))}
            </div>

            {data.Habit.length > 0 && (
              <div className="hairline mt-3 pt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {data.Habit.map((habit) => {
                  const doneToday = habit.last_done === metrics.today;
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={async () => {
                        const { doneNow, patch } = buildHabitTogglePatch(habit, metrics.today);
                        await updateRecord("Habit", habit.id, patch);
                        if (doneNow) notify(`Logged habit: ${habit.name}`);
                      }}
                      className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs focus-ring ${
                        doneToday
                          ? "border-primary/40 bg-accent text-foreground"
                          : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        {doneToday ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                        <span className="truncate">{habit.name}</span>
                      </span>
                      <span className="stat-num shrink-0 text-[10px] text-muted-foreground">{habit.streak}d</span>
                    </button>
                  );
                })}
              </div>
            )}
          </SectionCard>
        );
      }

      case "roadmap_chart":
        return (
          <SectionCard
            key={id}
            title="Monthly Roadmap Progress"
            description="Completed vs remaining tasks across your first 12 tracked months"
            actions={
              <button className="btn-ghost text-xs" onClick={() => setRoute("roadmap")}>
                Full roadmap <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          >
            <StackedBarChart
              data={metrics.monthlySeries.map((m) => ({
                label: m.month,
                done: m.done,
                remaining: m.remaining,
              }))}
              doneLabel="Completed"
              remainingLabel="Remaining"
            />
          </SectionCard>
        );

      case "study_hours":
        return (
          <SectionCard
            key={id}
            title="Learning Hours (Last 7 Days)"
            description="Logged via the Pomodoro & Deep Work timer in Calendar & Focus"
            actions={
              <button className="btn-ghost text-xs" onClick={() => setRoute("planner")}>
                Start timer <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          >
            <SparklineTrend
              points={metrics.dailySeries.map((d) => ({ label: d.day, value: d.hours }))}
              min={0}
              unit="h"
            />
          </SectionCard>
        );

      case "deadlines":
        return (
          <SectionCard
            key={id}
            title="Upcoming Deadlines"
            description="Assignments, lab records, examinations, and application windows"
            actions={
              <button className="btn-ghost text-xs" onClick={() => setRoute("academics")}>
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          >
            {metrics.openDeadlines.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No open deadlines recorded.</p>
            ) : (
              <div className="divide-y divide-border/60">
                {metrics.openDeadlines.slice(0, 6).map((dl) => {
                  const left = daysUntil(dl.due_date);
                  return (
                    <div key={dl.id} className="flex items-start justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{dl.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          <CalendarDays className="mr-1 inline h-3 w-3" />
                          {dl.due_date ? formatDate(dl.due_date) : "Date TBD"}
                          {dl.subject ? ` · ${dl.subject}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {left !== null && (
                          <span className="stat-num text-[11px] text-muted-foreground">
                            {left === 0 ? "Today" : left > 0 ? `${left}d` : `${Math.abs(left)}d overdue`}
                          </span>
                        )}
                        <StatusPill status={dl.type} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        );

      case "portfolio_snapshot":
        return (
          <div key={id} className="bt-stagger grid gap-3.5 md:grid-cols-3">
            <SectionCard
              title="GitHub Portfolio"
              className="bt-tile-lift"
              actions={
                <button className="btn-ghost text-xs" onClick={() => setRoute("projects")}>
                  View <ArrowRight className="h-3.5 w-3.5" />
                </button>
              }
            >
              <div className="flex items-center gap-2.5 text-2xl font-semibold stat-num">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border" style={{ background: "var(--accent-indigo-soft)", borderColor: "rgba(129,140,248,0.28)", color: "var(--accent-indigo)" }}>
                  <GitBranch className="h-4 w-4" />
                </span>
                {metrics.completedProjects} / {metrics.portfolioProjects.length}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {metrics.projectTasksDone} of {data.ProjectTask.length} project tasks complete
              </p>
              <ProgressBar
                className="mt-3"
                tone="indigo"
                value={data.ProjectTask.length ? (metrics.projectTasksDone / data.ProjectTask.length) * 100 : 0}
              />
            </SectionCard>

            <SectionCard
              title="Internships & CRM"
              className="bt-tile-lift"
              actions={
                <button className="btn-ghost text-xs" onClick={() => setRoute("research")}>
                  View <ArrowRight className="h-3.5 w-3.5" />
                </button>
              }
            >
              <div className="flex items-center gap-2.5 text-2xl font-semibold stat-num">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border" style={{ background: "var(--accent-sky-soft)", borderColor: "rgba(56,189,248,0.28)", color: "var(--accent-sky)" }}>
                  <FlaskConical className="h-4 w-4" />
                </span>
                {metrics.activeInternships} / {data.Internship.length}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Summer 2027 &amp; 2028 goals · {data.ResearchContact.length} lab contacts
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {data.Internship.map((item) => (
                  <StatusPill key={item.id} status={item.status} label={`${item.year}: ${item.status.replace(/_/g, " ")}`} />
                ))}
              </div>
            </SectionCard>

            <SectionCard
              title="Scholarships & M.Sc."
              className="bt-tile-lift"
              actions={
                <button className="btn-ghost text-xs" onClick={() => setRoute("scholarships")}>
                  View <ArrowRight className="h-3.5 w-3.5" />
                </button>
              }
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 text-2xl font-semibold stat-num">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border" style={{ background: "var(--accent-amber-soft)", borderColor: "rgba(229,169,42,0.34)", color: "var(--accent-amber)" }}>
                    <Award className="h-4 w-4" />
                  </span>
                  {metrics.scholarshipsApplied} / {data.Scholarship.length}
                </div>
                <img src="./images/icons/trophy.png" alt="" aria-hidden="true" className="bt-cutout h-11 w-11 shrink-0" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {metrics.fullyFundedCount} fully funded tracked · {data.University.length} M.Sc. programmes
              </p>
              <p className="mt-2 text-[11px]" style={{ color: "var(--accent-amber)" }}>
                {data.University.filter((u) => u.verified).length} of {data.University.length} programmes verified
              </p>
            </SectionCard>
          </div>
        );

      case "ielts_snapshot":
        return (
          <SectionCard
            key={id}
            title="IELTS Preparation Snapshot"
            description={`Target band: ${getSetting("ielts_target_range", "7.0 – 7.5")}`}
            actions={
              <button className="btn-ghost text-xs" onClick={() => setRoute("ielts")}>
                Open IELTS centre <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="panel-subtle p-3">
                <p className="label-mono">Latest Overall</p>
                <p className="stat-num mt-1 text-xl font-semibold">
                  {metrics.latestIelts !== null ? metrics.latestIelts.toFixed(1) : "—"}
                </p>
              </div>
              <div className="panel-subtle p-3">
                <p className="label-mono">Best Score</p>
                <p className="stat-num mt-1 text-xl font-semibold text-primary">
                  {metrics.bestIelts !== null ? metrics.bestIelts.toFixed(1) : "—"}
                </p>
              </div>
              <div className="panel-subtle p-3">
                <p className="label-mono">Practice / Mocks</p>
                <p className="stat-num mt-1 text-xl font-semibold">{data.IeltsRecord.length}</p>
              </div>
            </div>
          </SectionCard>
        );

      case "state_legend":
        return (
          <SectionCard
            key={id}
            title="Verification Model"
            description="Lifecycle status is kept separate from verification so nothing appears proven until backed by a document."
          >
            <StateLegend />
          </SectionCard>
        );

      default:
        return null;
    }
  };

  const visibleWidgets = dashboardWidgets.filter((w) => {
    if (!w.visible) return false;
    if (w.id === "ielts_snapshot" && !enabledModules.ielts) return false;
    return true;
  });
  const displayName = getSetting("display_name", "");
  const degreeLine = getSetting("degree", "B.Sc. (Hons.) Biotechnology");
  const goalSnippet = getSetting("career_goal", "Computational Biology & Research");
  const subtitle = `${degreeLine} · ${goalSnippet}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={displayName ? `${displayName}'s Research Ledger` : "Academic & Research Ledger"}
        description={subtitle}
        actions={
          <button type="button" className="btn-secondary" onClick={() => setCustomiseOpen(true)}>
            <SlidersHorizontal className="h-4 w-4" />
            Customise widgets
          </button>
        }
      />

      <div className="space-y-5">
        {/* MyStudyLife-inspired Calm "What's Next" Liquid-Glass Hero Strip */}
        <section
          aria-label="What's next"
          className="panel-hero p-5 space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <img
                src="./images/icons/biotech.png"
                alt=""
                aria-hidden="true"
                className="bt-cutout bt-float hidden h-14 w-14 shrink-0 sm:block"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="label-mono flex items-center gap-1.5" style={{ color: "var(--accent-teal-text)" }}>
                  <span className="bt-float inline-flex"><Target className="h-3.5 w-3.5" /></span>
                  What&apos;s Next
                </p>
                {metrics.nearestExam && (
                  <button
                    type="button"
                    onClick={() => setRoute("planner")}
                    className="goal-pill max-w-full overflow-hidden text-ellipsis hover:opacity-85"
                    title={metrics.nearestExam.title}
                  >
                    <span className="truncate max-w-[200px] sm:max-w-[300px]">{metrics.nearestExam.title}</span>
                    <span className="shrink-0">
                      :{" "}
                      {metrics.nearestExam.daysLeft === null
                        ? "TBD"
                        : metrics.nearestExam.daysLeft === 0
                          ? "Today"
                          : `${metrics.nearestExam.daysLeft}d`}
                    </span>
                  </button>
                )}
              </div>

              {metrics.nextBestTask ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: accentFor(metrics.nextBestTask.track).dot }}
                    />
                    <h2 className="truncate text-base font-semibold text-foreground sm:text-lg">
                      {metrics.nextBestTask.title}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
                    <span
                      className="rounded-full border px-2 py-0.5 font-mono text-[10px]"
                      style={{
                        color: accentFor(metrics.nextBestTask.track).text,
                        backgroundColor: accentFor(metrics.nextBestTask.track).bg,
                        borderColor: accentFor(metrics.nextBestTask.track).border,
                      }}
                    >
                      {metrics.nextBestTask.track}
                    </span>
                    <span className="stat-num">{formatMonth(metrics.nextBestTask.month)} · {normalizeTaskProgress(metrics.nextBestTask)}% complete</span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  All active roadmap milestones are complete. Add a new goal or exam anytime.
                </p>
              )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary min-h-[44px] text-xs"
                onClick={() => setQuickAddOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" /> Quick add
              </button>
              {metrics.nextBestTask && (
                <>
                  <button
                    type="button"
                    className="btn-primary min-h-[44px] text-xs"
                    onClick={() => {
                      setActiveFocusTask({ id: metrics.nextBestTask!.id, title: metrics.nextBestTask!.title });
                      setRoute("planner");
                    }}
                  >
                    <Play className="h-3.5 w-3.5" /> Start focus
                  </button>
                  <button
                    type="button"
                    className="btn-secondary min-h-[44px] text-xs"
                    onClick={async () => {
                      await updateRecord("RoadmapTask", metrics.nextBestTask!.id, { status: "done", progress: 100 });
                      notify(`Completed: ${metrics.nextBestTask!.title}`);
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark done
                  </button>
                </>
              )}
            </div>
          </div>

          {metrics.nextBestTask && (
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
              <div className="flex-1 min-w-[140px]">
                <ProgressBar value={normalizeTaskProgress(metrics.nextBestTask)} />
              </div>
              <div className="flex items-center gap-1">
                {[0, 25, 50, 75, 100].map((pct) => {
                  const cur = normalizeTaskProgress(metrics.nextBestTask!);
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={async () => {
                        await updateRecord("RoadmapTask", metrics.nextBestTask!.id, {
                          progress: pct,
                          status: statusFromProgress(pct),
                        });
                        if (pct === 100) notify(`Completed: ${metrics.nextBestTask!.title}`);
                      }}
                      className={`min-h-[32px] rounded-md border px-2 font-mono text-[10px] ${
                        cur === pct
                          ? "border-primary bg-accent text-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {pct}%
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {visibleWidgets.map((w) => renderWidget(w.id))}

        {/* Lightweight Pure-CSS Contribution Heatmap */}
        <SectionCard
          title="Study & Research Rhythm"
          description="12-week contribution heatmap derived locally from focus sessions, habits, and research logs."
          actions={
            <img src="./images/icons/analytics.png" alt="" aria-hidden="true" className="bt-cutout hidden h-9 w-9 sm:block" />
          }
        >
          <ContributionHeatmap data={data} weeks={12} />
        </SectionCard>

        {/* Colorful Multi-Track Distribution Visual */}
        {data.RoadmapTask.length > 0 && (
          <SectionCard
            title="Curriculum Track Mix"
            description="Color-coded distribution of your active roadmap milestones by domain."
          >
            <TrackMixVisual tasks={data.RoadmapTask} />
          </SectionCard>
        )}
      </div>

      <Modal
        open={customiseOpen}
        onClose={() => setCustomiseOpen(false)}
        title="Customise Dashboard Widgets"
        description="Toggle visibility and reorder sections. Saved automatically to local IndexedDB."
      >
        <div className="space-y-2">
          {dashboardWidgets.map((w, i) => (
            <div key={w.id} className="panel-subtle flex items-center justify-between gap-3 px-3 py-2.5">
              <button
                type="button"
                onClick={() => toggleWidget(w.id)}
                className="flex flex-1 items-center gap-2.5 text-left text-sm"
              >
                {w.visible ? (
                  <Eye className="h-4 w-4 text-primary" />
                ) : (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                )}
                <span className={w.visible ? "text-foreground" : "text-muted-foreground line-through"}>
                  {w.label}
                </span>
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => moveWidget(i, -1)}
                  className="btn-ghost h-7 w-7 p-0 disabled:opacity-30"
                  aria-label={`Move ${w.label} up`}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={i === dashboardWidgets.length - 1}
                  onClick={() => moveWidget(i, 1)}
                  className="btn-ghost h-7 w-7 p-0 disabled:opacity-30"
                  aria-label={`Move ${w.label} down`}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between">
          <button
            type="button"
            className="btn-ghost text-xs"
            onClick={() => void setDashboardWidgets(DEFAULT_DASHBOARD_WIDGETS)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset layout
          </button>
          <button type="button" className="btn-primary" onClick={() => setCustomiseOpen(false)}>
            Done
          </button>
        </div>
      </Modal>

      {quickAddOpen && (
        <Suspense fallback={null}>
          <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

function TrackMixVisual({ tasks }: { tasks: Array<{ track: string; status: string }> }) {
  const counts = new Map<string, { total: number; done: number }>();
  tasks.forEach((t) => {
    const key = t.track || "general";
    const entry = counts.get(key) || { total: 0, done: 0 };
    entry.total += 1;
    if (t.status === "done") entry.done += 1;
    counts.set(key, entry);
  });
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1].total - a[1].total);
  const grandTotal = tasks.length || 1;
  return (
    <div className="space-y-3" data-chart="true">
      <div className="flex h-3 w-full overflow-hidden rounded-full border border-border/60" style={{ background: "var(--glass-well-bg)" }}>
        {sorted.map(([track, info]) => {
          const ac = accentFor(track);
          const pct = (info.total / grandTotal) * 100;
          return (
            <div
              key={track}
              title={`${track}: ${info.done}/${info.total}`}
              className="h-full transition-opacity duration-150 hover:opacity-80"
              style={{ width: `${pct}%`, backgroundColor: ac.dot }}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {sorted.map(([track, info]) => {
          const ac = accentFor(track);
          return (
            <span
              key={track}
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium"
              style={{ background: ac.bg, borderColor: ac.border, color: ac.text }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: ac.dot }} />
              <span className="capitalize">{track.replace(/-/g, " ")}</span>
              <span className="stat-num opacity-80">{info.done}/{info.total}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

function useMemoExam(
  subjects: Array<{ name: string; exam_date?: string | null; status: string }>,
  deadlines: Array<{ title: string; type: string; due_date?: string | null; status: string }>,
) {
  const exams: Array<{ title: string; date: string | null; daysLeft: number | null }> = [];
  subjects.filter((s) => s.exam_date && s.status !== "completed").forEach((s) => {
    exams.push({ title: s.name, date: s.exam_date || null, daysLeft: daysUntil(s.exam_date) });
  });
  deadlines.filter((d) => d.type === "exam" && d.status === "open").forEach((d) => {
    exams.push({ title: d.title, date: d.due_date || null, daysLeft: daysUntil(d.due_date) });
  });
  exams.sort((a, b) => {
    if (a.daysLeft === null && b.daysLeft === null) return 0;
    if (a.daysLeft === null) return 1;
    if (b.daysLeft === null) return -1;
    return a.daysLeft - b.daysLeft;
  });
  return exams[0] || null;
}
