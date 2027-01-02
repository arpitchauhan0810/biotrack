import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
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
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (bodyRef.current) bodyRef.current.scrollTop = 0;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  // Render via portal on document.body so modals ALWAYS sit above sticky headers,
  // mobile bottom navigation, and `<main>` transform/z-index stacking contexts.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={cn("panel-modal bt-enter flex max-h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden shadow-2xl sm:max-h-[calc(100dvh-2rem)]", maxWidth)}>
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border/80 px-5 py-3.5 sm:py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon shrink-0"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {children}
        </div>
      </div>
    </div>,
    document.body,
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
