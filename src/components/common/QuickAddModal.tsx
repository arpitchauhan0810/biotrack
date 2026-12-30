import React, { useState } from "react";
import { Modal } from "@/components/common/Modal";
import { Field } from "@/components/common/ui";
import { useBioTrack } from "@/lib/store";
import { currentMonthIso, todayIso } from "@/lib/utils";

type QuickKind = "task" | "milestone" | "exam";

export function QuickAddModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, addRecord, notify } = useBioTrack();
  const [kind, setKind] = useState<QuickKind>("task");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayIso());
  const [subjectOrTrack, setSubjectOrTrack] = useState("bioinformatics");
  const [priority, setPriority] = useState<"high" | "medium" | "low">("high");
  const [hours, setHours] = useState(4);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const month = date && /^\d{4}-\d{2}/.test(date) ? date.slice(0, 7) : currentMonthIso();

    if (kind === "exam") {
      await addRecord("Deadline", {
        title: title.trim(),
        type: "exam",
        subject: subjectOrTrack.trim() || null,
        due_date: date || null,
        status: "open",
        priority,
        notes: null,
      });
      notify("Exam added to countdown.");
    } else {
      await addRecord("RoadmapTask", {
        title: title.trim(),
        month,
        week: null,
        track: kind === "milestone" ? "milestone" : subjectOrTrack.trim() || "general",
        priority,
        status: "todo",
        progress: 0,
        estimated_hours: Number(hours) || 4,
        actual_hours: null,
        due_date: date || null,
        revision_date: null,
        resource_url: null,
        recurring: "none",
        notes: null,
        custom: true,
      });
      notify(kind === "milestone" ? "Milestone added." : "Task added.");
    }

    setTitle("");
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Quick Add" description="Capture a task, milestone, or exam without leaving your dashboard." maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-background p-1">
          {(["task", "milestone", "exam"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`min-h-[38px] rounded-md text-xs font-medium capitalize ${
                kind === k ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <Field label={kind === "exam" ? "Exam title" : kind === "milestone" ? "Milestone title" : "Task title"} required>
          <input
            autoFocus
            required
            className="field-input"
            placeholder={
              kind === "exam"
                ? "e.g. Biochemistry Mid-Sem Exam"
                : kind === "milestone"
                  ? "e.g. Finish RNA-seq pipeline report"
                  : "e.g. Revise transcription notes"
            }
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={kind === "exam" ? "Exam date" : "Due date"}>
            <input type="date" className="field-input" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Priority">
            <select className="field-input" value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label={kind === "exam" ? "Subject" : "Subject / Track"}>
            <input
              list="bt-subject-track-list"
              className="field-input"
              value={subjectOrTrack}
              onChange={(e) => setSubjectOrTrack(e.target.value)}
            />
            <datalist id="bt-subject-track-list">
              {data.Subject.map((s) => <option key={s.id} value={s.name} />)}
              <option value="bioinformatics" />
              <option value="python" />
              <option value="academic" />
              <option value="milestone" />
            </datalist>
          </Field>
          {kind !== "exam" && (
            <Field label="Est. hours">
              <input type="number" min="0.5" step="0.5" className="field-input" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
            </Field>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-secondary min-h-[42px]" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary min-h-[42px]">
            Add {kind}
          </button>
        </div>
      </form>
    </Modal>
  );
}
