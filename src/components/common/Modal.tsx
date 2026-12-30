import React, { useEffect } from "react";
import { X, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATE_LEGEND } from "@/lib/progress";
import { StatusPill } from "@/components/common/ui";

export function Modal({
  open,
  onClose,
  title,
  description,
  maxWidth = "max-w-xl",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={cn("panel-modal bt-enter flex max-h-[90vh] w-full flex-col overflow-hidden shadow-2xl", maxWidth)}>
        <div className="flex items-start justify-between gap-4 border-b border-border/80 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDelete({
  open,
  onClose,
  onConfirm,
  itemName,
  detail,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  itemName: string;
  detail?: string;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Confirm deletion" maxWidth="max-w-md">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Are you sure you want to delete <span className="font-medium text-foreground">{itemName}</span>?
          {detail ? ` ${detail}` : " This action cannot be undone."}
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={async () => {
              await onConfirm();
              onClose();
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function StateLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {STATE_LEGEND.map((item) => (
        <div key={item.key} className="flex items-center gap-2 text-xs text-muted-foreground">
          <StatusPill status={item.key} />
          <span>{item.hint}</span>
        </div>
      ))}
    </div>
  );
}
