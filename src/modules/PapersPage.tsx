import React, { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Copy, ExternalLink, Download, Search, BookMarked, RefreshCw } from "lucide-react";
import { useBioTrack } from "@/lib/store";
import type { Paper, PaperStatus } from "@/types/biotrack";
import { downloadTextFile, exportCsv, safeUrl } from "@/lib/utils";
import { EmptyState, Field, PageHeader, SectionCard, StatusPill } from "@/components/common/ui";
import { ConfirmDelete, Modal } from "@/components/common/Modal";

const EMPTY_PAPER = {
  title: "",
  authors: "",
  journal: "",
  year: "" as string | number,
  doi: "",
  url: "",
  area: "",
  abstract: "",
  summary: "",
  methodology: "",
  findings: "",
  gap_notes: "",
  status: "to_read" as PaperStatus,
  tags: "",
  citation: "",
  final_year_ref: false,
};

export function PapersPage() {
  const { data, addRecord, updateRecord, deleteRecord, notify } = useBioTrack();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Paper | null>(null);
  const [form, setForm] = useState(EMPTY_PAPER);
  const [deleteTarget, setDeleteTarget] = useState<Paper | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.Paper.filter((p) => {
      if (statusFilter === "final_year" && !p.final_year_ref) return false;
      if (statusFilter !== "all" && statusFilter !== "final_year" && p.status !== statusFilter) return false;
      if (q && !`${p.title} ${p.authors || ""} ${p.journal || ""} ${p.tags || ""} ${p.area || ""} ${p.doi || ""}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
  }, [data.Paper, search, statusFilter]);

  const lookupDoi = async () => {
    const clean = form.doi.trim().replace(/^https?:\/\/doi\.org\//i, "");
    if (!clean) {
      notify("Enter a DOI first (e.g. 10.1038/s41586-021-03819-2).", "error");
      return;
    }
    setLookingUp(true);
    try {
      const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(clean)}`);
      if (!res.ok) throw new Error(`Crossref returned ${res.status}`);
      const json = await res.json();
      const msg = json.message;
      const authors = Array.isArray(msg.author)
        ? msg.author.slice(0, 6).map((a: { family?: string; given?: string }) => `${a.family || ""} ${a.given?.[0] || ""}`.trim()).join(", ")
        : "";
      const year = msg.issued?.["date-parts"]?.[0]?.[0] || "";
      const journal = Array.isArray(msg["container-title"]) ? msg["container-title"][0] : "";
      const title = Array.isArray(msg.title) ? msg.title[0] : "";
      setForm((prev) => ({
        ...prev,
        doi: clean,
        title: title || prev.title,
        authors: authors || prev.authors,
        journal: journal || prev.journal,
        year: year || prev.year,
        url: `https://doi.org/${clean}`,
        citation: `${authors} (${year}). ${title}. ${journal}. https://doi.org/${clean}`,
      }));
      notify("Metadata loaded from Crossref.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not fetch DOI metadata (offline or invalid DOI).", "error");
    } finally {
      setLookingUp(false);
    }
  };

  const exportBibtex = () => {
    const entries = data.Paper.map((p, idx) => {
      const key = `${(p.authors || "ref").split(/\s+/)[0].replace(/[^a-zA-Z]/g, "")}${p.year || idx}`;
      return `@article{${key},\n  title={${p.title}},\n  author={${p.authors || ""}},\n  journal={${p.journal || ""}},\n  year={${p.year || ""}},\n  doi={${p.doi || ""}}\n}`;
    }).join("\n\n");
    downloadTextFile("biotrack-references.bib", entries, "text/plain;charset=utf-8");
    notify("Exported BibTeX citations.");
  };

  const savePaper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = {
      title: form.title.trim(),
      authors: form.authors.trim() || null,
      journal: form.journal.trim() || null,
      year: form.year === "" ? null : Number(form.year),
      doi: form.doi.trim() || null,
      url: form.url.trim() || (form.doi.trim() ? `https://doi.org/${form.doi.trim().replace(/^https?:\/\/doi\.org\//i, "")}` : null),
      area: form.area.trim() || null,
      abstract: form.abstract.trim() || null,
      summary: form.summary.trim() || null,
      methodology: form.methodology.trim() || null,
      findings: form.findings.trim() || null,
      gap_notes: form.gap_notes.trim() || null,
      status: form.status,
      tags: form.tags.trim() || null,
      citation: form.citation.trim() || null,
      final_year_ref: form.final_year_ref,
    };
    if (editing) {
      await updateRecord("Paper", editing.id, payload);
      notify("Paper updated.");
    } else {
      await addRecord("Paper", payload);
      notify("Paper saved to library.");
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module G · Literature Review"
        title="Research Paper Library"
        description="Save papers by DOI or URL (with optional Crossref metadata lookup), annotate methods and research gaps, and export APA/BibTeX citations."
        actions={
          <>
            <button className="btn-secondary" onClick={exportBibtex}><Download className="h-4 w-4" /> BibTeX</button>
            <button className="btn-secondary" onClick={() => exportCsv("biotrack-papers.csv", data.Paper)}><Download className="h-4 w-4" /> CSV</button>
            <button className="btn-primary" onClick={() => { setEditing(null); setForm(EMPTY_PAPER); setModalOpen(true); }}><Plus className="h-4 w-4" /> Add paper</button>
          </>
        }
      />

      <SectionCard>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input className="field-input pl-9" placeholder="Search title, authors, journal, DOI, or tags..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="field-input sm:w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All papers ({data.Paper.length})</option>
            <option value="to_read">To read</option>
            <option value="reading">Reading</option>
            <option value="read">Read</option>
            <option value="summarised">Summarised</option>
            <option value="final_year">Final-year references</option>
          </select>
        </div>
      </SectionCard>

      {filtered.length === 0 ? (
        <EmptyState icon={BookMarked} title="No papers found" description="Add a paper using its DOI, URL, or manual bibliographic details." />
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => {
            const url = safeUrl(p.url);
            return (
              <article key={p.id} className="panel min-w-0 p-5 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-foreground">{p.title}</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {p.authors || "Unknown authors"} · {p.journal || "Journal TBD"} {p.year ? `(${p.year})` : ""}
                      {p.doi && <span className="ml-2 font-mono text-[11px] text-primary">DOI: {p.doi}</span>}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {p.final_year_ref && <StatusPill status="goal" label="Thesis Ref" />}
                    <StatusPill status={p.status} />
                    <button
                      className="btn-ghost h-8 w-8 p-0"
                      onClick={() => {
                        setEditing(p);
                        setForm({
                          title: p.title,
                          authors: p.authors || "",
                          journal: p.journal || "",
                          year: p.year ?? "",
                          doi: p.doi || "",
                          url: p.url || "",
                          area: p.area || "",
                          abstract: p.abstract || "",
                          summary: p.summary || "",
                          methodology: p.methodology || "",
                          findings: p.findings || "",
                          gap_notes: p.gap_notes || "",
                          status: p.status,
                          tags: p.tags || "",
                          citation: p.citation || "",
                          final_year_ref: Boolean(p.final_year_ref),
                        });
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${p.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button className="btn-ghost h-8 w-8 p-0 text-rose-300" onClick={() => setDeleteTarget(p)} aria-label={`Delete ${p.title}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {(p.summary || p.methodology || p.findings || p.gap_notes) && (
                  <div className="grid gap-3 md:grid-cols-2">
                    {p.summary && <div className="panel-subtle p-3 text-xs"><p className="label-mono mb-1">Summary</p><p className="text-muted-foreground">{p.summary}</p></div>}
                    {p.methodology && <div className="panel-subtle p-3 text-xs"><p className="label-mono mb-1">Methodology</p><p className="text-muted-foreground">{p.methodology}</p></div>}
                    {p.findings && <div className="panel-subtle p-3 text-xs"><p className="label-mono mb-1">Key Findings</p><p className="text-muted-foreground">{p.findings}</p></div>}
                    {p.gap_notes && <div className="panel-subtle p-3 text-xs"><p className="label-mono mb-1">Research Gap</p><p className="text-muted-foreground">{p.gap_notes}</p></div>}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5 text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    {p.area && <span className="rounded border border-border bg-secondary/70 px-2 py-0.5 text-[11px] text-muted-foreground">{p.area}</span>}
                    {p.tags?.split(",").map((tag) => tag.trim()).filter(Boolean).map((tag) => (
                      <span key={tag} className="rounded border border-border/70 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">#{tag}</span>
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    {p.citation && (
                      <button
                        className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary"
                        onClick={async () => {
                          await navigator.clipboard?.writeText(p.citation || "");
                          notify("Citation copied to clipboard.");
                        }}
                      >
                        <Copy className="h-3 w-3" /> Copy citation
                      </button>
                    )}
                    {url && (
                      <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                        Open paper <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Paper" : "Add Research Paper"} maxWidth="max-w-2xl">
        <form onSubmit={savePaper} className="grid gap-4 sm:grid-cols-2">
          <div className="flex gap-2 sm:col-span-2 items-end">
            <Field label="DOI (optional auto-fetch)" className="flex-1"><input className="field-input" placeholder="10.1186/s13059-014-0550-8" value={form.doi} onChange={(e) => setForm({ ...form, doi: e.target.value })} /></Field>
            <button type="button" className="btn-secondary shrink-0" disabled={lookingUp} onClick={() => void lookupDoi()}>
              <RefreshCw className={`h-4 w-4 ${lookingUp ? "animate-spin" : ""}`} /> Lookup
            </button>
          </div>
          <Field label="Title" required className="sm:col-span-2"><input className="field-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Authors"><input className="field-input" value={form.authors} onChange={(e) => setForm({ ...form, authors: e.target.value })} /></Field>
          <Field label="Journal"><input className="field-input" value={form.journal} onChange={(e) => setForm({ ...form, journal: e.target.value })} /></Field>
          <Field label="Year"><input type="number" className="field-input" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} /></Field>
          <Field label="Status">
            <select className="field-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PaperStatus })}>
              <option value="to_read">To read</option><option value="reading">Reading</option><option value="read">Read</option><option value="summarised">Summarised</option>
            </select>
          </Field>
          <Field label="Research area"><input className="field-input" placeholder="Transcriptomics, ML..." value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></Field>
          <Field label="Tags (comma-separated)"><input className="field-input" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></Field>
          <Field label="Paper URL" className="sm:col-span-2"><input className="field-input" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></Field>
          <Field label="Abstract" className="sm:col-span-2"><textarea rows={2} className="field-input" value={form.abstract} onChange={(e) => setForm({ ...form, abstract: e.target.value })} /></Field>
          <Field label="Personal summary"><textarea rows={2} className="field-input" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
          <Field label="Methodology notes"><textarea rows={2} className="field-input" value={form.methodology} onChange={(e) => setForm({ ...form, methodology: e.target.value })} /></Field>
          <Field label="Key findings"><textarea rows={2} className="field-input" value={form.findings} onChange={(e) => setForm({ ...form, findings: e.target.value })} /></Field>
          <Field label="Research gap notes"><textarea rows={2} className="field-input" value={form.gap_notes} onChange={(e) => setForm({ ...form, gap_notes: e.target.value })} /></Field>
          <Field label="Formatted citation" className="sm:col-span-2"><textarea rows={2} className="field-input" value={form.citation} onChange={(e) => setForm({ ...form, citation: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-xs text-muted-foreground sm:col-span-2">
            <input type="checkbox" checked={form.final_year_ref} onChange={(e) => setForm({ ...form, final_year_ref: e.target.checked })} />
            Include as a Final-Year Dissertation reference
          </label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save paper</button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        itemName={deleteTarget?.title || ""}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteRecord("Paper", deleteTarget.id);
            notify("Paper deleted.", "info");
          }
        }}
      />
    </div>
  );
}
