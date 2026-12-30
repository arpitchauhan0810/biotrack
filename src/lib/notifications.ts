import type { BioTrackData, RouteId } from "@/types/biotrack";
import { daysUntil, todayIso } from "@/lib/utils";

export interface DueReminder {
  id: string;
  title: string;
  subtitle: string;
  dueDate: string;
  daysLeft: number; // <0 overdue, 0 today, 1 tomorrow
  route: RouteId;
  kind: "deadline" | "exam" | "revision" | "follow_up" | "scholarship" | "university";
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return "unsupported";
  }
  return Notification.requestPermission();
}

export function sendBrowserNotification(title: string, body: string, tag?: string): boolean {
  if (typeof window === "undefined" || typeof Notification === "undefined") return false;
  if (Notification.permission !== "granted") return false;
  try {
    new Notification(title, {
      body,
      tag,
      icon: "./icon.svg",
      badge: "./icon.svg",
    });
    return true;
  } catch {
    return false;
  }
}

export function collectDueReminders(
  data: BioTrackData,
  windowDays = 3,
  referenceDate?: string,
): DueReminder[] {
  const today = referenceDate || todayIso();
  const baseMs = new Date(`${today}T00:00:00`).getTime();

  const calcDiff = (dateStr?: string | null): number | null => {
    if (!dateStr) return null;
    if (!referenceDate) return daysUntil(dateStr);
    const target = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    return Math.round((target.getTime() - baseMs) / (1000 * 60 * 60 * 24));
  };

  const reminders: DueReminder[] = [];

  const maybePush = (
    id: string,
    title: string,
    subtitle: string,
    dueDate: string | null | undefined,
    route: RouteId,
    kind: DueReminder["kind"],
  ) => {
    const diff = calcDiff(dueDate);
    if (diff === null || !dueDate) return;
    if (diff <= windowDays && diff >= -7) {
      reminders.push({ id, title, subtitle, dueDate, daysLeft: diff, route, kind });
    }
  };

  data.Deadline.filter((d) => d.status === "open").forEach((d) => {
    maybePush(`dl_${d.id}`, d.title, d.subject || d.type, d.due_date, "academics", "deadline");
  });

  data.Subject.filter((s) => s.status !== "completed").forEach((s) => {
    maybePush(`ex_${s.id}`, `${s.name} examination`, `Semester ${s.semester}`, s.exam_date, "academics", "exam");
  });

  data.RoadmapTask.filter((t) => t.status !== "done").forEach((t) => {
    maybePush(`rev_${t.id}`, `Revise: ${t.title}`, t.track, t.revision_date, "roadmap", "revision");
  });

  data.ResearchContact.filter((c) => c.status !== "rejected" && c.status !== "offer").forEach((c) => {
    maybePush(`fu_${c.id}`, `Follow up: ${c.name}`, c.institution || "Research CRM", c.follow_up, "research", "follow_up");
  });

  data.Scholarship.filter((s) => s.status === "researching" || s.status === "preparing").forEach((s) => {
    maybePush(`sch_${s.id}`, `${s.name} window closing`, s.country || "Scholarship", s.window_close, "scholarships", "scholarship");
  });

  data.University.filter((u) => u.status === "researching" || u.status === "preparing").forEach((u) => {
    maybePush(`uni_${u.id}`, `${u.name} deadline`, u.programme, u.deadline, "study-abroad", "university");
  });

  return reminders.sort((a, b) => a.daysLeft - b.daysLeft || a.title.localeCompare(b.title));
}
