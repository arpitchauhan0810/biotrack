/**
 * Free, zero-API-key, CORS-friendly biosciences research & lab discovery adapters.
 * Uses OpenAlex (primary) and Europe PMC (biomedical/life-science supplement).
 */

export type ScienceSource = "openalex" | "europepmc";

export interface ScienceDiscoveryItem {
  id: string;
  source: ScienceSource;
  title: string;
  authors: string;
  correspondingAuthor: string;
  institution: string;
  country: string;
  journal: string;
  year: number | null;
  doi: string | null;
  url: string | null;
  pdfUrl: string | null;
  citations: number;
  abstractSnippet: string;
  concepts: string[];
}

export const EUROPEAN_AND_INDIA_COUNTRIES: Array<{ code: string; label: string }> = [
  { code: "", label: "All countries" },
  { code: "DE", label: "Germany" },
  { code: "SE", label: "Sweden" },
  { code: "FI", label: "Finland" },
  { code: "CH", label: "Switzerland" },
  { code: "NL", label: "Netherlands" },
  { code: "BE", label: "Belgium" },
  { code: "IT", label: "Italy" },
  { code: "FR", label: "France" },
  { code: "GB", label: "United Kingdom" },
  { code: "IN", label: "India" },
  { code: "US", label: "United States" },
];

function rebuildAbstract(invertedIndex?: Record<string, number[]> | null): string {
  if (!invertedIndex || typeof invertedIndex !== "object") return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (pos >= 0 && pos < 160) words[pos] = word;
    }
  }
  const text = words.filter(Boolean).join(" ").trim();
  return text.length > 260 ? `${text.slice(0, 257)}…` : text;
}

export async function searchOpenAlexWorks({
  query,
  countryCode = "",
  fromYear = 2024,
  perPage = 12,
  signal,
}: {
  query: string;
  countryCode?: string;
  fromYear?: number;
  perPage?: number;
  signal?: AbortSignal;
}): Promise<ScienceDiscoveryItem[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  const filters = [`publication_year:>=${fromYear}`, "type:article"];
  if (countryCode) {
    filters.push(`institutions.country_code:${countryCode}`);
  }

  const params = new URLSearchParams({
    search: cleanQuery,
    filter: filters.join(","),
    sort: "cited_by_count:desc",
    "per-page": String(Math.min(25, Math.max(1, perPage))),
  });

  const res = await fetch(`https://api.openalex.org/works?${params.toString()}`, { signal });
  if (!res.ok) {
    throw new Error(`OpenAlex responded with HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    results?: Array<{
      id?: string;
      display_name?: string;
      title?: string;
      publication_year?: number;
      doi?: string;
      cited_by_count?: number;
      primary_location?: {
        source?: { display_name?: string };
        landing_page_url?: string;
        pdf_url?: string;
      };
      open_access?: { oa_url?: string };
      authorships?: Array<{
        author?: { display_name?: string };
        institutions?: Array<{ display_name?: string; country_code?: string }>;
      }>;
      abstract_inverted_index?: Record<string, number[]> | null;
      concepts?: Array<{ display_name?: string }>;
    }>;
  };

  return (json.results || []).map((work, idx) => {
    const authorships = work.authorships || [];
    const authorNames = authorships
      .slice(0, 4)
      .map((a) => a.author?.display_name)
      .filter((n): n is string => Boolean(n));
    const lastAuth = authorships[authorships.length - 1] || authorships[0];
    const firstInst =
      authorships.flatMap((a) => a.institutions || []).find((inst) => !countryCode || inst.country_code === countryCode) ||
      authorships.flatMap((a) => a.institutions || [])[0];
    const rawDoi = work.doi ? work.doi.replace(/^https?:\/\/doi\.org\//i, "") : null;

    return {
      id: work.id || `oa_${idx}`,
      source: "openalex",
      title: work.display_name || work.title || "Untitled article",
      authors: authorNames.length
        ? `${authorNames.join(", ")}${authorships.length > 4 ? ", et al." : ""}`
        : "Authors listed on source",
      correspondingAuthor: lastAuth?.author?.display_name || authorNames[0] || "Principal Investigator",
      institution: firstInst?.display_name || "Institution on source page",
      country: firstInst?.country_code || countryCode || "—",
      journal: work.primary_location?.source?.display_name || "Peer-reviewed journal / preprint",
      year: work.publication_year ?? null,
      doi: rawDoi,
      url: work.primary_location?.landing_page_url || (rawDoi ? `https://doi.org/${rawDoi}` : work.id || null),
      pdfUrl: work.primary_location?.pdf_url || work.open_access?.oa_url || null,
      citations: Number(work.cited_by_count) || 0,
      abstractSnippet: rebuildAbstract(work.abstract_inverted_index),
      concepts: (work.concepts || [])
        .slice(0, 4)
        .map((c) => c.display_name)
        .filter((x): x is string => Boolean(x)),
    };
  });
}

export async function searchEuropePmc({
  query,
  fromYear = 2024,
  pageSize = 12,
  signal,
}: {
  query: string;
  fromYear?: number;
  pageSize?: number;
  signal?: AbortSignal;
}): Promise<ScienceDiscoveryItem[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];
  const fullQuery = `${cleanQuery} AND PUB_YEAR:[${fromYear} TO 2030]`;
  const params = new URLSearchParams({
    query: fullQuery,
    format: "json",
    pageSize: String(Math.min(25, Math.max(1, pageSize))),
    resultType: "core",
    sort: "CITED desc",
  });

  const res = await fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?${params.toString()}`, { signal });
  if (!res.ok) {
    throw new Error(`Europe PMC responded with HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    resultList?: {
      result?: Array<{
        id?: string;
        pmid?: string;
        pmcid?: string;
        title?: string;
        authorString?: string;
        affiliation?: string;
        journalTitle?: string;
        pubYear?: string;
        doi?: string;
        citedByCount?: number;
        abstractText?: string;
      }>;
    };
  };

  return (json.resultList?.result || []).map((rec, idx) => {
    const authorsRaw = (rec.authorString || "").replace(/\.$/, "");
    const parts = authorsRaw.split(",").map((p) => p.trim()).filter(Boolean);
    const lastAuthor = parts[parts.length - 1] || parts[0] || "Principal Investigator";
    const doi = rec.doi || null;
    const rawAbs = (rec.abstractText || "").replace(/<[^>]+>/g, "").trim();
    return {
      id: rec.id || `epmc_${idx}`,
      source: "europepmc",
      title: (rec.title || "Untitled article").replace(/\.$/, ""),
      authors: authorsRaw || "Authors listed on Europe PMC",
      correspondingAuthor: lastAuthor,
      institution: rec.affiliation ? rec.affiliation.slice(0, 120) : "Affiliation on Europe PMC",
      country: "—",
      journal: rec.journalTitle || "PubMed / Europe PMC",
      year: rec.pubYear ? Number(rec.pubYear) || null : null,
      doi,
      url: doi ? `https://doi.org/${doi}` : rec.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${rec.pmid}/` : null,
      pdfUrl: rec.pmcid ? `https://europepmc.org/article/PMC/${rec.pmcid}` : null,
      citations: Number(rec.citedByCount) || 0,
      abstractSnippet: rawAbs.length > 260 ? `${rawAbs.slice(0, 257)}…` : rawAbs,
      concepts: [],
    };
  });
}
