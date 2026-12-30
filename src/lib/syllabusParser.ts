/**
 * Deterministic, local-first rule-based syllabus & notes parser.
 * Splits pasted text into structured academic milestones/phases with zero API keys or network calls.
 */

export interface ParsedSyllabusItem {
  title: string;
  phase: string;
}

const HEADING_RE = /^(?:#{1,4}\s+|(?:unit|module|chapter|week|phase|part|section)\s*\d+[:.\s–-]+)/i;
const BULLET_RE = /^(?:[-*•●▪]|\d+[.)]|[a-zA-Z][.)])\s+/;

export function parseSyllabusText(raw: string, maxItems = 24): string[] {
  if (!raw || !raw.trim()) return [];
  const lines = raw
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const items: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (text: string) => {
    const cleaned = text.replace(/\s+/g, " ").replace(/[:;,.–-]+$/, "").trim();
    if (cleaned.length < 3 || cleaned.length > 140) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    items.push(cleaned);
  };

  for (const line of lines) {
    if (items.length >= maxItems) break;

    // Handle explicit headings / Units / Modules / Weeks / Chapters
    if (HEADING_RE.test(line)) {
      pushUnique(line.replace(/^#{1,4}\s+/, ""));
      continue;
    }

    // Handle bullet or numbered list items
    if (BULLET_RE.test(line)) {
      pushUnique(line.replace(BULLET_RE, ""));
      continue;
    }

    // Handle dense comma/semicolon topic lines when short lists are pasted on one line
    if ((line.includes(";") || line.split(",").length >= 3) && line.length > 20) {
      const parts = line.split(/[;,]+/).map((p) => p.trim()).filter((p) => p.length >= 3);
      if (parts.length >= 2) {
        for (const p of parts) {
          if (items.length >= maxItems) break;
          pushUnique(p);
        }
        continue;
      }
    }

    // Otherwise treat non-trivial standalone lines as milestones
    pushUnique(line);
  }

  return items;
}

const BYOK_STORAGE_KEY = "biotrack_optional_gemini_key";

export function readOptionalGeminiKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(BYOK_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function saveOptionalGeminiKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = key.trim();
    if (!trimmed) {
      window.localStorage.removeItem(BYOK_STORAGE_KEY);
    } else {
      window.localStorage.setItem(BYOK_STORAGE_KEY, trimmed);
    }
  } catch {
    /* ignore storage quota/privacy restrictions */
  }
}

/**
 * Optional client-side Gemini parsing ONLY when the user explicitly supplies their own API key.
 * Zero hardcoded keys, zero backend proxy. Falls back cleanly to deterministic parser on any error.
 */
export async function parseSyllabusWithOptionalGemini(
  rawText: string,
  apiKey: string,
): Promise<{ milestones: string[]; source: "gemini" | "local" }> {
  const key = apiKey.trim();
  if (!key) {
    return { milestones: parseSyllabusText(rawText), source: "local" };
  }
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Extract up to 16 concise academic study milestones (max 10 words each) from this syllabus/notes. Return ONLY a JSON array of strings with no markdown fences.\n\n${rawText.slice(0, 6000)}`,
                },
              ],
            },
          ],
        }),
      },
    );
    if (!res.ok) {
      return { milestones: parseSyllabusText(rawText), source: "local" };
    }
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleaned = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      const list = parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 2).slice(0, 24);
      if (list.length) return { milestones: list, source: "gemini" };
    }
  } catch {
    /* offline or invalid key — always fall back to local parser */
  }
  return { milestones: parseSyllabusText(rawText), source: "local" };
}
