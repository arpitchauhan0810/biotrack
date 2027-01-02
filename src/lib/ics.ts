import type { BioTrackData } from "@/types/biotrack";
import { downloadTextFile } from "@/lib/utils";

function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function isoToIcsDate(iso: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  return iso.replace(/-/g, "");
}

function nextDayIcs(iso: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10).replace(/-/g, "");
}

export interface IcsEventInput {
  uid: string;
  date: string; // YYYY-MM-DD
  summary: string;
  description?: string;
}

export function collectCalendarEvents(data: BioTrackData): IcsEventInput[] {
  const events: IcsEventInput[] = [];
  data.Deadline.filter((d) => d.status === "open" && d.due_date).forEach((d) => {
    events.push({
      uid: `dl-${d.id}@biotrack`,
      date: d.due_date!,
      summary: `[${d.type.toUpperCase()}] ${d.title}`,
      description: d.notes || d.subject || "",
    });
  });
  data.Subject.filter((s) => s.exam_date && s.status !== "completed").forEach((s) => {
    events.push({
      uid: `exam-${s.id}@biotrack`,
      date: s.exam_date!,
      summary: `[EXAM] ${s.name}${s.code ? ` (${s.code})` : ""}`,
      description: `Semester ${s.semester} examination`,
    });
  });
  data.RoadmapTask.filter((t) => t.status !== "done" && t.due_date).forEach((t) => {
    events.push({
      uid: `rm-${t.id}@biotrack`,
      date: t.due_date!,
      summary: `[TASK] ${t.title}`,
      description: `Track: ${t.track}`,
    });
  });
  data.RoadmapTask.filter((t) => t.revision_date).forEach((t) => {
    events.push({
      uid: `rev-${t.id}@biotrack`,
      date: t.revision_date!,
      summary: `[REVISE] ${t.title}`,
      description: `Scheduled revision reminder`,
    });
  });
  data.University.filter((u) => u.deadline).forEach((u) => {
    events.push({
      uid: `uni-${u.id}@biotrack`,
      date: u.deadline!,
      summary: `[M.Sc. DEADLINE] ${u.name} — ${u.programme}`,
      description: u.url || "",
    });
  });
  data.Scholarship.filter((s) => s.window_close).forEach((s) => {
    events.push({
      uid: `sch-${s.id}@biotrack`,
      date: s.window_close!,
      summary: `[SCHOLARSHIP] ${s.name} closes`,
      description: s.url || "",
    });
  });
  data.ResearchContact.filter((c) => c.follow_up).forEach((c) => {
    events.push({
      uid: `crm-${c.id}@biotrack`,
      date: c.follow_up!,
      summary: `[FOLLOW-UP] ${c.name} (${c.institution || "Lab"})`,
      description: c.email || "",
    });
  });
  return events;
}

export function buildIcsCalendar(events: IcsEventInput[], calName = "BioTrack Academic Ledger"): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BioTrack//Academic & Research Ledger//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcs(calName)}`,
  ];

  for (const ev of events) {
    const start = isoToIcsDate(ev.date);
    const end = nextDayIcs(ev.date);
    if (!start || !end) continue;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escapeIcs(ev.summary)}`,
    );
    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcs(ev.description)}`);
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function exportCalendarIcs(data: BioTrackData): number {
  const events = collectCalendarEvents(data);
  const content = buildIcsCalendar(events);
  downloadTextFile("biotrack-calendar.ics", content, "text/calendar;charset=utf-8");
  return events.length;
}
