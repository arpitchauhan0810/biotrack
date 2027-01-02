import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Compass,
  ExternalLink,
  Search,
  Loader2,
  BookmarkPlus,
  FlaskConical,
  Flag,
  Globe2,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  BookOpen,
} from "lucide-react";
import { useBioTrack } from "@/lib/store";
import {
  buildCatalogIssueUrl,
  fetchLivingCatalog,
  mapCatalogFundingType,
  type CatalogItem,
  type CatalogPayload,
} from "@/lib/catalog";
import {
  EUROPEAN_AND_INDIA_COUNTRIES,
  searchEuropePmc,
  searchOpenAlexWorks,
  type ScienceDiscoveryItem,
  type ScienceSource,
} from "@/lib/scienceApis";
import { safeUrl } from "@/lib/utils";
import { EmptyState, PageHeader, SectionCard, StatTile, StatusPill } from "@/components/common/ui";

const TOPIC_SUGGESTIONS = [
  "RNA-seq cancer",
  "CRISPR gene editing",
  "single-cell transcriptomics",
  "structural bioinformatics AlphaFold",
  "genomics machine learning",
];

export function DiscoverPage() {
  const { data, addRecord, deleteRecord, getSetting, notify } = useBioTrack();
  const [tab, setTab] = useState<"catalog" | "labs">("catalog");

  // --- Living Opportunities Catalog State ---
  const [catalog, setCatalog] = useState<CatalogPayload | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [kindFilter, setKindFilter] = useState<"all" | "internship" | "program" | "scholarship">("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [catalogSearch, setCatalogSearch] = useState("");

  // --- Live OpenAlex / Europe PMC Research & Lab Finder ---
  const [source, setSource] = useState<ScienceSource>("openalex");
  const [query, setQuery] = useState("RNA-seq cancer");
  const [countryCode, setCountryCode] = useState(() => {
    try {
      const list = JSON.parse(getSetting("target_countries", "[]"));
      if (Array.isArray(list) && list.length) {
        const match = EUROPEAN_AND_INDIA_COUNTRIES.find(
          (c) => c.label.toLowerCase() === String(list[0]).toLowerCase(),
        );
        if (match?.code) return match.code;
      }
    } catch {
      /* fallback */
    }
    return "DE";
  });
  const [fromYear, setFromYear] = useState(2024);
  const [results, setResults] = useState<ScienceDiscoveryItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const searchAbortRef = useRef<AbortController | null>(null);

  const loadCatalog = async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const payload = await fetchLivingCatalog();
      setCatalog(payload);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Could not load catalog.");
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    void loadCatalog();
    return () => searchAbortRef.current?.abort();
  }, []);

  const regions = useMemo(() => {
    if (!catalog) return [];
    return Array.from(new Set(catalog.items.map((i) => i.region))).sort();
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    if (!catalog) return [];
    const q = catalogSearch.trim().toLowerCase();
    return catalog.items.filter((item) => {
      if (kindFilter !== "all" && item.kind !== kindFilter) return false;
      if (regionFilter !== "all" && item.region !== regionFilter) return false;
      if (!q) return true;
      return `${item.title} ${item.organization} ${item.country} ${item.focusAreas.join(" ")}`.toLowerCase().includes(q);
    });
  }, [catalog, kindFilter, regionFilter, catalogSearch]);

  const findTrackedRecord = (item: CatalogItem): { entity: "Internship" | "University" | "Scholarship"; id: string } | null => {
    const titleLc = item.title.toLowerCase();
    const orgLc = item.organization.toLowerCase();
    if (item.kind === "internship") {
      const match = data.Internship.find((i) => i.title.toLowerCase() === titleLc);
      return match ? { entity: "Internship", id: match.id } : null;
    }
    if (item.kind === "program") {
      const match = data.University.find(
        (u) => u.name.toLowerCase() === orgLc && u.programme.toLowerCase() === titleLc,
      );
      return match ? { entity: "University", id: match.id } : null;
    }
    const match = data.Scholarship.find((s) => s.name.toLowerCase() === titleLc);
    return match ? { entity: "Scholarship", id: match.id } : null;
  };

  const toggleTrackCatalogItem = async (item: CatalogItem) => {
    const existing = findTrackedRecord(item);
    if (existing) {
      await deleteRecord(existing.entity, existing.id);
      notify(`Untracked: ${item.title}`, "info");
      return;
    }
    if (item.kind === "internship") {
      await addRecord("Internship", {
        title: item.title,
        year: Number(item.cycleYear.match(/\d{4}/)?.[0]) || 2027,
        organization: item.organization,
        country: item.country,
        status: "researching",
        verification: "unverified",
        objectives: item.focusAreas.join(", "),
        notes: `${item.eligibilityNote} · Official: ${item.officialUrl}`,
      });
      notify(`Added internship to CRM: ${item.organization}`);
      return;
    }
    if (item.kind === "program") {
      await addRecord("University", {
        name: item.organization,
        country: item.country,
        programme: item.title,
        duration: "2 years",
        language: "English",
        tuition: "Verify on official page",
        living_cost: "Verify",
        url: item.officialUrl,
        eligibility: item.eligibilityNote,
        credits_required: "Verify",
        math_requirement: "Verify",
        cs_requirement: "Verify",
        ielts_requirement: "Verify",
        status: "researching",
        verified: false,
        notes: `${item.fundingNote} · Checked ${item.lastCheckedAt}`,
      });
      notify(`Added programme to Study Abroad: ${item.organization}`);
      return;
    }
    await addRecord("Scholarship", {
      name: item.title,
      provider: item.organization,
      country: item.country,
      funding_type: mapCatalogFundingType(item.fundingType),
      eligibility: item.eligibilityNote,
      nationality: "Verify on official page",
      tuition_coverage: item.fundingNote,
      travel_funding: "Verify",
      url: item.officialUrl,
      status: "researching",
      verification: "unverified",
      notes: `Cycle ${item.cycleYear} · ${item.typicalWindow}`,
    });
    notify(`Added scholarship: ${item.title}`);
  };

  const runLiveSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? query).trim();
    if (!q) return;
    if (overrideQuery !== undefined) setQuery(overrideQuery);
    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;
    setSearching(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const items =
        source === "openalex"
          ? await searchOpenAlexWorks({ query: q, countryCode, fromYear, perPage: 12, signal: controller.signal })
          : await searchEuropePmc({ query: q, fromYear, pageSize: 12, signal: controller.signal });
      setResults(items);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setSearchError(err instanceof Error ? err.message : "Live API query failed. Check internet connection.");
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const savePaper = async (item: ScienceDiscoveryItem) => {
    const dup = data.Paper.some(
      (p) => (item.doi && p.doi?.toLowerCase() === item.doi.toLowerCase()) || p.title.toLowerCase() === item.title.toLowerCase(),
    );
    if (dup) {
      notify("Paper already in your Paper Library.", "info");
      return;
    }
    await addRecord("Paper", {
      title: item.title,
      authors: item.authors,
      journal: item.journal,
      year: item.year,
      doi: item.doi,
      url: item.pdfUrl || item.url,
      area: item.concepts[0] || query.trim() || "Biosciences",
      abstract: item.abstractSnippet || null,
      status: "to_read",
      tags: item.concepts.join(", ") || query.trim(),
      final_year_ref: false,
      citation: `${item.authors} (${item.year || "n.d."}). ${item.title}. ${item.journal}.${item.doi ? ` https://doi.org/${item.doi}` : ""}`,
    });
    notify("Saved to Paper Library!");
  };

  const saveLabContact = async (item: ScienceDiscoveryItem) => {
    const dup = data.ResearchContact.some(
      (c) => c.name.toLowerCase() === item.correspondingAuthor.toLowerCase() && (c.institution || "").toLowerCase() === item.institution.toLowerCase(),
    );
    if (dup) {
      notify("PI / Lab already in your Research CRM.", "info");
      return;
    }
    await addRecord("ResearchContact", {
      name: item.correspondingAuthor,
      kind: "professor",
      institution: item.institution,
      country: item.country !== "—" ? item.country : null,
      research_interests: item.concepts.join(", ") || query.trim(),
      lab_url: item.url,
      status: "researching",
      notes: `Discovered via ${item.source === "openalex" ? "OpenAlex" : "Europe PMC"} — recent paper (${item.year || "recent"}): "${item.title}"`,
    });
    notify(`Added ${item.correspondingAuthor} to Research CRM!`);
  };

  const internshipsCount = catalog?.items.filter((i) => i.kind === "internship").length || 0;
  const programsCount = catalog?.items.filter((i) => i.kind === "program").length || 0;
  const scholarshipsCount = catalog?.items.filter((i) => i.kind === "scholarship").length || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Phase 1 · Live Biosciences Engine"
        title="Discover & Opportunities"
        description="Living official catalog of internships, M.Sc. programmes & scholarships (monitored weekly via GitHub Actions) plus live zero-key OpenAlex & Europe PMC lab/paper search."
        actions={
          <div className="inline-flex rounded-xl border border-border bg-secondary p-1 text-xs">
            <button
              type="button"
              onClick={() => setTab("catalog")}
              className={`min-h-[38px] rounded-lg px-3 font-medium ${tab === "catalog" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              Living Catalog
            </button>
            <button
              type="button"
              onClick={() => setTab("labs")}
              className={`min-h-[38px] rounded-lg px-3 font-medium ${tab === "labs" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              Live Lab &amp; Paper Finder
            </button>
          </div>
        }
      />

      {tab === "catalog" ? (
        <div className="space-y-5">
          <div className="bt-stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile label="Summer Internships" value={internshipsCount} hint="Europe & India official calls" icon={FlaskConical} tone="sky" accent />
            <StatTile label="EU M.Sc. Programmes" value={programsCount} hint="Bioinformatics & Systems Bio" icon={Globe2} tone="indigo" />
            <StatTile label="Scholarships" value={scholarshipsCount} hint="Fully funded, tuition & partial" icon={Sparkles} tone="amber" />
            <StatTile label="Cycle & Freshness" value={catalog?.cycleYear || "—"} hint={catalog ? `Checked ${catalog.lastUpdated}` : "Loading…"} icon={Compass} tone="teal" />
          </div>

          {catalog && (
            <div className="panel-hero p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs">
              <div className="flex items-center gap-3">
                <img src="./images/icons/trophy.png" alt="" aria-hidden="true" className="bt-cutout hidden h-10 w-10 shrink-0 sm:block" />
                <p className="text-muted-foreground">
                  <strong className="text-foreground">Source-First Guarantee:</strong> {catalog.disclaimer}
                </p>
              </div>
              <button type="button" className="btn-secondary min-h-[38px] shrink-0 text-xs" onClick={() => void loadCatalog()}>
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>
          )}

          <SectionCard>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(["all", "internship", "program", "scholarship"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKindFilter(k)}
                    className={`min-h-[38px] rounded-xl border px-3 text-xs font-medium capitalize ${
                      kindFilter === k
                        ? "border-primary/50 bg-accent text-foreground"
                        : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {k === "all" ? "All opportunities" : `${k}s`}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select className="field-input min-h-[38px] text-xs sm:w-36" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
                  <option value="all">All regions</option>
                  {regions.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <div className="relative min-w-0">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    className="field-input min-h-[38px] pl-8 text-xs sm:w-52"
                    placeholder="Filter org, country, topic…"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </SectionCard>

          {catalogLoading ? (
            <div className="flex justify-center py-12 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          ) : catalogError ? (
            <EmptyState
              icon={Compass}
              title="Catalog temporarily unavailable"
              description={catalogError}
              action={<button className="btn-secondary" onClick={() => void loadCatalog()}>Retry</button>}
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredCatalog.map((item) => {
                const tracked = Boolean(findTrackedRecord(item));
                const link = safeUrl(item.officialUrl);
                return (
                  <article key={item.id} className="panel bt-tile-lift flex min-w-0 flex-col justify-between gap-3 p-5">
                    <div className="min-w-0 space-y-2.5">
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="break-words text-base font-semibold text-foreground">{item.title}</h2>
                          <p className="text-xs text-muted-foreground">
                            {item.organization} · {item.country}
                          </p>
                        </div>
                        <StatusPill
                          status={item.kind === "scholarship" ? item.fundingType || "partial" : "in_progress"}
                          label={item.kind === "scholarship" ? (item.fundingType || "partial").replace(/_/g, " ") : item.kind}
                          className="shrink-0"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <span className="goal-pill">Cycle {item.cycleYear}</span>
                        <StatusPill status="awaiting_verification" label={`Checked ${item.lastCheckedAt}`} />
                      </div>

                      <div className="space-y-1 text-xs text-muted-foreground">
                        <p><strong className="text-foreground/90">Eligibility:</strong> {item.eligibilityNote}</p>
                        <p><strong className="text-foreground/90">Funding:</strong> {item.fundingNote}</p>
                        <p><strong className="text-foreground/90">Window:</strong> {item.typicalWindow}</p>
                      </div>

                      {item.focusAreas.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.focusAreas.map((area) => (
                            <span key={area} className="rounded-full border border-border bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                              {area}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="hairline flex flex-wrap items-center justify-between gap-2 pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void toggleTrackCatalogItem(item)}
                          title={tracked ? "Click to untrack and remove from your ledger" : "Add to your ledger"}
                          className={tracked ? "btn-secondary min-h-[38px] text-xs" : "btn-primary min-h-[38px] text-xs"}
                        >
                          {tracked ? <><CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Tracked · Untrack</> : <><BookmarkPlus className="h-3.5 w-3.5" /> Track in Ledger</>}
                        </button>
                        {link && (
                          <a href={link} target="_blank" rel="noreferrer" className="btn-ghost min-h-[38px] text-xs">
                            Official site <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                      <a
                        href={buildCatalogIssueUrl(item)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                        title="Report outdated link, deadline, or eligibility change"
                      >
                        <Flag className="h-3 w-3" /> Report change
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <SectionCard
            title="Live OpenAlex & Europe PMC Research Discovery"
            description="100% free, zero-key public science APIs. Discover real active labs, PIs & recent papers (2024+) for Summer 2027/2028 outreach or thesis gaps."
          >
            <form
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
              onSubmit={(e) => {
                e.preventDefault();
                void runLiveSearch();
              }}
            >
              <div className="sm:col-span-2">
                <input
                  className="field-input text-sm"
                  placeholder="Topic (e.g. RNA-seq cancer, CRISPR, AlphaFold)…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select className="field-input text-xs" value={source} onChange={(e) => setSource(e.target.value as ScienceSource)}>
                <option value="openalex">OpenAlex (Country filter)</option>
                <option value="europepmc">Europe PMC / PubMed</option>
              </select>
              <select
                className="field-input text-xs"
                value={countryCode}
                disabled={source !== "openalex"}
                onChange={(e) => setCountryCode(e.target.value)}
              >
                {EUROPEAN_AND_INDIA_COUNTRIES.map((c) => (
                  <option key={c.code || "all"} value={c.code}>{c.label}</option>
                ))}
              </select>
              <button type="submit" className="btn-primary min-h-[42px] text-xs" disabled={searching}>
                {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Search labs &amp; papers
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-muted-foreground">Quick topics:</span>
              {TOPIC_SUGGESTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => void runLiveSearch(t)}
                  className="rounded-full border border-border bg-secondary px-2.5 py-1 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
                >
                  {t}
                </button>
              ))}
              <label className="ml-auto flex items-center gap-1.5 text-[11px] text-muted-foreground">
                Since year
                <input
                  type="number"
                  min={2015}
                  max={2027}
                  className="field-input min-h-[32px] w-20 py-1 text-xs"
                  value={fromYear}
                  onChange={(e) => setFromYear(Number(e.target.value) || 2024)}
                />
              </label>
            </div>
          </SectionCard>

          {searching ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <p className="text-xs">Querying {source === "openalex" ? "OpenAlex" : "Europe PMC"} live…</p>
            </div>
          ) : searchError ? (
            <EmptyState
              icon={Globe2}
              title="Live search failed"
              description={searchError}
              action={<button className="btn-secondary" onClick={() => void runLiveSearch()}>Try again</button>}
            />
          ) : !hasSearched ? (
            <EmptyState
              icon={Compass}
              title="Search real global biosciences labs & papers"
              description="Enter a topic like RNA-seq, CRISPR, or protein structure and optionally filter by country (Germany, Sweden, Switzerland, India, etc.)."
              action={<button className="btn-primary" onClick={() => void runLiveSearch("RNA-seq cancer")}>Search RNA-seq labs</button>}
            />
          ) : results.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching articles found"
              description="Try broader keywords, an earlier year, or switch country to All countries."
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {results.map((item) => {
                const link = safeUrl(item.pdfUrl || item.url);
                return (
                  <article key={item.id} className="panel flex min-w-0 flex-col justify-between gap-3 p-5">
                    <div className="min-w-0 space-y-2">
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <h3 className="break-words text-sm font-semibold leading-snug text-foreground">{item.title}</h3>
                        <span className="goal-pill shrink-0">{item.citations} cites</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.authors} · <strong className="text-foreground/85">{item.journal}</strong> {item.year ? `(${item.year})` : ""}
                      </p>
                      <p className="text-xs" style={{ color: "var(--accent-sky)" }}>
                        Lab / Affiliation: {item.institution} {item.country !== "—" ? `(${item.country})` : ""}
                      </p>
                      {item.abstractSnippet && (
                        <p className="text-xs leading-relaxed text-muted-foreground/90">{item.abstractSnippet}</p>
                      )}
                      {item.concepts.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.concepts.map((c) => (
                            <span key={c} className="rounded-full border border-border bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="hairline flex flex-wrap items-center justify-between gap-2 pt-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className="btn-primary min-h-[38px] text-xs" onClick={() => void savePaper(item)}>
                          <BookOpen className="h-3.5 w-3.5" /> Save Paper
                        </button>
                        <button type="button" className="btn-secondary min-h-[38px] text-xs" onClick={() => void saveLabContact(item)}>
                          <FlaskConical className="h-3.5 w-3.5" /> Track PI
                        </button>
                      </div>
                      {link && (
                        <a href={link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                          {item.pdfUrl ? "Open Access" : "Source"} <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
