import { z } from "zod";
import type { FundingType } from "@/types/biotrack";

export const CatalogItemSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["internship", "program", "scholarship"]),
  domain: z.string().min(1).default("biosciences"),
  title: z.string().min(1),
  organization: z.string().min(1),
  country: z.string().min(1),
  region: z.string().min(1),
  fundingType: z.enum(["fully_funded", "tuition_only", "partial"]).optional(),
  focusAreas: z.array(z.string()).default([]),
  cycleYear: z.string().min(1),
  eligibilityNote: z.string().min(1),
  fundingNote: z.string().min(1),
  typicalWindow: z.string().min(1),
  officialUrl: z.string().url(),
  verificationStatus: z.enum(["official_link", "verified", "changed", "needs_review"]).default("official_link"),
  lastCheckedAt: z.string().min(1),
});

export const CatalogPayloadSchema = z.object({
  schemaVersion: z.number().int().positive(),
  catalogName: z.string().min(1),
  cycleYear: z.string().min(1),
  lastUpdated: z.string().min(1),
  disclaimer: z.string().min(1),
  items: z.array(CatalogItemSchema),
});

export type CatalogItem = z.infer<typeof CatalogItemSchema>;
export type CatalogPayload = z.infer<typeof CatalogPayloadSchema>;

export function parseCatalogPayload(raw: unknown): CatalogPayload {
  return CatalogPayloadSchema.parse(raw);
}

export async function fetchLivingCatalog(signal?: AbortSignal): Promise<CatalogPayload> {
  const res = await fetch("./data/catalog.json", { signal, cache: "no-cache" });
  if (!res.ok) {
    throw new Error(`Could not load catalog (${res.status})`);
  }
  const json: unknown = await res.json();
  return parseCatalogPayload(json);
}

export function buildCatalogIssueUrl(item: CatalogItem, repo = "arpitchauhan0810/biotrack"): string {
  const title = encodeURIComponent(`[Catalog Update] ${item.title} (${item.organization})`);
  const body = encodeURIComponent(
    [
      `### Opportunity`,
      `- **ID:** \`${item.id}\``,
      `- **Title:** ${item.title}`,
      `- **Organization:** ${item.organization}`,
      `- **Current URL:** ${item.officialUrl}`,
      `- **Current Cycle:** ${item.cycleYear}`,
      ``,
      `### What changed? (paste official source link)`,
      `- Updated official URL / deadline / eligibility:`,
      `- Source link:`,
    ].join("\n"),
  );
  return `https://github.com/${repo}/issues/new?title=${title}&body=${body}&labels=catalog-update`;
}

export function mapCatalogFundingType(val?: string): FundingType {
  if (val === "fully_funded" || val === "tuition_only" || val === "partial") return val;
  return "partial";
}
