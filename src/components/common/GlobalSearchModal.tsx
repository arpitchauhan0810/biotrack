import React, { useMemo, useState } from "react";
import { Search, ArrowRight } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { useBioTrack } from "@/lib/store";
import type { RouteId } from "@/types/biotrack";

interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  module: string;
  route: RouteId;
  projectId?: string;
}

export function GlobalSearchModal() {
  const { data, searchOpen, setSearchOpen, setRoute, setSelectedProjectId } = useBioTrack();
  const [query, setQuery] = useState("");

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchHit[] = [];

    data.Subject.forEach((s) =>
      list.push({ id: s.id, title: `${s.code ? s.code + " · " : ""}${s.name}`, subtitle: `Semester ${s.semester} · ${s.credits} cr`, module: "Academics", route: "academics" }),
    );
    data.RoadmapTask.forEach((t) =>
      list.push({ id: t.id, title: t.title, subtitle: `${t.month} · ${t.track}`, module: "Roadmap", route: "roadmap" }),
    );
    data.Skill.forEach((s) =>
      list.push({ id: s.id, title: s.name, subtitle: `${s.category} · ${s.level}`, module: "Skills", route: "skills" }),
    );
    data.Project.forEach((p) =>
      list.push({
        id: p.id,
        title: p.name,
        subtitle: p.tagline || p.languages || p.kind,
        module: p.kind === "final_year" ? "Final Year" : "Projects",
        route: p.kind === "final_year" ? "final-year" : "projects",
        projectId: p.kind === "portfolio" ? p.id : undefined,
      }),
    );
    data.Internship.forEach((i) =>
      list.push({ id: i.id, title: i.title, subtitle: i.organization || `Summer ${i.year}`, module: "Research & Internships", route: "research" }),
    );
    data.ResearchContact.forEach((c) =>
      list.push({ id: c.id, title: c.name, subtitle: `${c.institution || ""} ${c.country || ""}`.trim(), module: "Research CRM", route: "research" }),
    );
    data.Paper.forEach((p) =>
      list.push({ id: p.id, title: p.title, subtitle: `${p.authors || ""} (${p.year || ""})`, module: "Papers", route: "papers" }),
    );
    data.University.forEach((u) =>
      list.push({ id: u.id, title: `${u.name} — ${u.programme}`, subtitle: u.country, module: "Study Abroad", route: "study-abroad" }),
    );
    data.Scholarship.forEach((s) =>
      list.push({ id: s.id, title: s.name, subtitle: `${s.country || ""} · ${s.funding_type.replace(/_/g, " ")}`, module: "Scholarships", route: "scholarships" }),
    );
    data.Document.forEach((d) =>
      list.push({ id: d.id, title: d.title, subtitle: d.category, module: "Document Vault", route: "documents" }),
    );
    data.Deadline.forEach((d) =>
      list.push({ id: d.id, title: d.title, subtitle: d.due_date || d.type, module: "Planner", route: "planner" }),
    );

    if (!q) return list.slice(0, 12);
    return list
      .filter((item) => `${item.title} ${item.subtitle} ${item.module}`.toLowerCase().includes(q))
      .slice(0, 24);
  }, [data, query]);

  return (
    <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title="Quick search" description="Jump across subjects, roadmap tasks, projects, labs, papers, universities, and documents." maxWidth="max-w-lg">
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            className="field-input pl-9"
            placeholder="Search anything (e.g. DESeq2, Saarland, Python, BTC-101)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="max-h-80 space-y-1 overflow-y-auto">
          {hits.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No matching records found.</p>
          ) : (
            hits.map((hit) => (
              <button
                key={`${hit.module}_${hit.id}`}
                type="button"
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-accent/70 focus-ring"
                onClick={() => {
                  setRoute(hit.route);
                  if (hit.projectId) setSelectedProjectId(hit.projectId);
                  setSearchOpen(false);
                  setQuery("");
                }}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{hit.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {hit.module} · {hit.subtitle || "Record"}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
