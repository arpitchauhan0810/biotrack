import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Upload, Download, Trash2, FolderLock, ShieldCheck, ExternalLink, AlertTriangle } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { getDocumentBlob, saveDocumentBlob } from "@/lib/db";
import type { DocumentCategory, VaultDocument, VerificationStatus } from "@/types/biotrack";
import { VERIFICATION_OPTIONS } from "@/lib/progress";
import { formatBytes, formatDate, safeUrl } from "@/lib/utils";
import { EmptyState, Field, PageHeader, ProgressBar, SectionCard, StatTile, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";

const CATEGORIES: DocumentCategory[] = [
  "marksheet",
  "transcript",
  "bonafide",
  "certificate",
  "cv",
  "sop",
  "recommendation",
  "ielts",
  "passport",
  "report",
  "application",
  "other",
];

export function VaultPage() {
  const { data, addRecord, deleteRecord, notify } = useBioTrack();
  const [catFilter, setCatFilter] = useState<"all" | DocumentCategory>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("marksheet");
  const [issuedOn, setIssuedOn] = useState("");
  const [fileUri, setFileUri] = useState("");
  const [notes, setNotes] = useState("");
  const [verification, setVerification] = useState<VerificationStatus>("verified");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VaultDocument | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(
    () => data.Document.filter((d) => catFilter === "all" || d.category === catFilter),
    [data.Document, catFilter],
  );

  const totalBytes = data.Document.reduce((sum, d) => sum + (Number(d.file_size) || 0), 0);
  const [quotaBytes, setQuotaBytes] = useState<number | null>(null);
  useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      navigator.storage.estimate().then((est) => {
        if (est.quota) setQuotaBytes(est.quota);
      }).catch(() => {});
    }
  }, [data.Document.length]);

  const SOFT_WARN_BYTES = 50 * 1024 * 1024; // 50 MB
  const HARD_WARN_BYTES = 100 * 1024 * 1024; // 100 MB
  const meterCap = quotaBytes ? Math.min(HARD_WARN_BYTES, quotaBytes) : HARD_WARN_BYTES;
  const meterPct = Math.min(100, (totalBytes / Math.max(1, meterCap)) * 100);
  const warnLevel = totalBytes >= HARD_WARN_BYTES ? "high" : totalBytes >= SOFT_WARN_BYTES ? "soft" : "ok";

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const doc = await addRecord("Document", {
      title: title.trim(),
      category,
      file_name: selectedFile?.name || null,
      file_size: selectedFile?.size || null,
      mime_type: selectedFile?.type || null,
      has_blob: Boolean(selectedFile),
      file_uri: fileUri.trim() || null,
      issued_on: issuedOn || null,
      notes: notes.trim() || null,
      verification,
    });
    if (selectedFile) {
      await saveDocumentBlob(doc.id, selectedFile);
    }
    setTitle("");
    setIssuedOn("");
    setFileUri("");
    setNotes("");
    setSelectedFile(null);
    setModalOpen(false);
    notify(selectedFile ? "Document stored privately in local IndexedDB." : "Document metadata saved.");
  };

  const downloadBlob = async (doc: VaultDocument) => {
    const entry = await getDocumentBlob(doc.id);
    if (!entry) {
      notify("No local binary file stored for this entry.", "error");
      return;
    }
    const url = URL.createObjectURL(entry.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = entry.fileName || doc.file_name || doc.title;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module L · Private Local Storage"
        title="Document Vault"
        description="Files are stored strictly in private browser IndexedDB Blob storage (never in localStorage and never uploaded to third parties)."
        actions={
          <button className="btn-primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add document
          </button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Stored Records" value={data.Document.length} hint="Marksheets, CV, SOP, LORs, IELTS…" accent />
        <StatTile
          label="Local Vault Size"
          value={formatBytes(totalBytes)}
          pill={<span className="goal-pill">{warnLevel === "ok" ? "50 MB soft limit" : warnLevel === "soft" ? "Approaching 100 MB" : "Over 100 MB"}</span>}
        />
        <StatTile label="Backup Mode" value="Metadata-only" hint="Blobs excluded from JSON export" icon={ShieldCheck} />
      </div>

      {/* Compact Storage Usage Meter with 50 MB / 100 MB guardrails */}
      <SectionCard
        title="Storage Usage"
        description="Binary files stay strictly inside IndexedDB (never base64 inside localStorage). JSON backups export metadata only so sync files stay fast."
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="stat-num text-foreground">
              {formatBytes(totalBytes)} used of {formatBytes(meterCap)} safe budget
            </span>
            <span className="stat-num text-muted-foreground">{meterPct.toFixed(1)}%</span>
          </div>
          <ProgressBar value={meterPct} />
          {warnLevel !== "ok" && (
            <p className="flex items-center gap-1.5 text-xs text-amber-500">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {warnLevel === "high"
                ? "Vault exceeds 100 MB — consider archiving large PDFs/scans externally for smooth low-end mobile performance."
                : "Vault passed 50 MB soft warning threshold. Keep files compressed where possible."}
            </p>
          )}
        </div>
      </SectionCard>

      <div className="flex flex-wrap gap-2">
        <button
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${catFilter === "all" ? "border-primary/50 bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}
          onClick={() => setCatFilter("all")}
        >
          All ({data.Document.length})
        </button>
        {CATEGORIES.map((cat) => {
          const count = data.Document.filter((d) => d.category === cat).length;
          if (!count && catFilter !== cat) return null;
          return (
            <button
              key={cat}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize ${catFilter === cat ? "border-primary/50 bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}
              onClick={() => setCatFilter(cat)}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderLock}
          title="Your Document Vault is empty"
          description="Upload marksheets, transcripts, bonafide certificates, CV, SOP, LORs, IELTS scorecard, or passport copies privately."
          action={<button className="btn-primary" onClick={() => setModalOpen(true)}><Upload className="h-4 w-4" /> Upload first document</button>}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((doc) => {
            const link = safeUrl(doc.file_uri);
            return (
              <SectionCard key={doc.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-foreground">{doc.title}</h3>
                    <p className="text-xs text-muted-foreground capitalize">
                      {doc.category} {doc.issued_on ? `· ${formatDate(doc.issued_on)}` : ""}
                    </p>
                  </div>
                  <StatusPill status={doc.verification || "unverified"} />
                </div>
                {doc.file_name && (
                  <p className="font-mono text-[11px] text-primary/90 truncate">
                    {doc.file_name} ({formatBytes(doc.file_size)})
                  </p>
                )}
                {doc.notes && <p className="text-xs text-muted-foreground">{doc.notes}</p>}
                <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                  <div className="flex gap-2">
                    {doc.has_blob && (
                      <button className="btn-secondary text-xs px-2.5 py-1" onClick={() => void downloadBlob(doc)}>
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                    )}
                    {link && (
                      <a href={link} target="_blank" rel="noreferrer" className="btn-ghost text-xs px-2 py-1 text-primary">
                        <ExternalLink className="h-3.5 w-3.5" /> Open link
                      </a>
                    )}
                  </div>
                  <button className="btn-ghost h-8 w-8 p-0 text-rose-300" onClick={() => setDeleteTarget(doc)} aria-label={`Delete ${doc.title}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Document to Vault">
        <form onSubmit={handleUpload} className="space-y-4">
          <Field label="Document title" required>
            <input className="field-input" required placeholder="e.g. Semester 1 Marksheet" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category">
              <select className="field-input capitalize" value={category} onChange={(e) => setCategory(e.target.value as DocumentCategory)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Issued on">
              <input type="date" className="field-input" value={issuedOn} onChange={(e) => setIssuedOn(e.target.value)} />
            </Field>
          </div>
          <Field label="Attach private local file (PDF, PNG, JPG, DOCX…)">
            <input
              ref={fileInputRef}
              type="file"
              className="field-input text-xs file:mr-3 file:rounded file:border-0 file:bg-primary/15 file:px-2.5 file:py-1 file:text-xs file:text-primary"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            />
          </Field>
          <Field label="Or external private cloud URL (Drive / OneDrive)">
            <input className="field-input" placeholder="https://..." value={fileUri} onChange={(e) => setFileUri(e.target.value)} />
          </Field>
          <Field label="Verification status">
            <select className="field-input" value={verification} onChange={(e) => setVerification(e.target.value as VerificationStatus)}>
              {VERIFICATION_OPTIONS.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          <Field label="Notes">
            <textarea rows={2} className="field-input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save to Vault</button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        itemName={deleteTarget?.title || ""}
        detail="This will also permanently remove the stored local file."
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteRecord("Document", deleteTarget.id);
            notify("Document removed from Vault.", "info");
          }
        }}
      />
    </div>
  );
}
