import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const CATALOG_PATH = path.join(ROOT, "public", "data", "catalog.json");
const HASH_PATH = path.join(ROOT, "scripts", "catalog-hashes.json");

function normalizeText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60000);
}

async function fetchWithTimeout(url, ms = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "BioTrack-Catalog-Watcher/1.0 (+https://github.com/arpitchauhan0810/biotrack)",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const raw = await fs.readFile(CATALOG_PATH, "utf8");
  const catalog = JSON.parse(raw);

  if (!Array.isArray(catalog.items) || !catalog.items.length) {
    throw new Error("catalog.json must contain a non-empty items array.");
  }

  let prevHashes = {};
  try {
    prevHashes = JSON.parse(await fs.readFile(HASH_PATH, "utf8"));
  } catch {
    prevHashes = {};
  }

  const nextHashes = {};
  const broken = [];
  const changed = [];
  const ok = [];
  const blocked = [];

  for (const item of catalog.items) {
    const url = item.officialUrl;
    if (!url || !/^https?:\/\//.test(url)) {
      broken.push({ id: item.id, url, reason: "Invalid URL" });
      continue;
    }
    try {
      const res = await fetchWithTimeout(url);
      if (res.status === 403 || res.status === 429 || res.status === 406) {
        // Many university portals block automated CI bot User-Agents; record warning without failing blindly.
        blocked.push({ id: item.id, title: item.title, url, status: res.status });
        nextHashes[item.id] = prevHashes[item.id] || null;
        continue;
      }
      if (!res.ok) {
        broken.push({ id: item.id, title: item.title, url, status: res.status });
        nextHashes[item.id] = prevHashes[item.id] || null;
        continue;
      }
      const text = normalizeText(await res.text());
      const hash = crypto.createHash("sha256").update(text).digest("hex").slice(0, 16);
      nextHashes[item.id] = hash;
      if (prevHashes[item.id] && prevHashes[item.id] !== hash) {
        changed.push({ id: item.id, title: item.title, url, oldHash: prevHashes[item.id], newHash: hash });
      } else {
        ok.push({ id: item.id, title: item.title, status: res.status });
      }
    } catch (err) {
      blocked.push({ id: item.id, title: item.title, url, reason: err?.message || "Network timeout" });
      nextHashes[item.id] = prevHashes[item.id] || null;
    }
  }

  await fs.writeFile(HASH_PATH, JSON.stringify(nextHashes, null, 2) + "\n", "utf8");

  const lines = [
    `## BioTrack Living Catalog Freshness Report (${new Date().toISOString().slice(0, 10)})`,
    `- **OK / Unchanged:** ${ok.length}`,
    `- **Content Changed (review source):** ${changed.length}`,
    `- **Bot-Blocked / Timeout (manual spot-check):** ${blocked.length}`,
    `- **Broken (404 / 5xx):** ${broken.length}`,
  ];

  if (changed.length) {
    lines.push("", "### Changed Official Pages (Verify deadlines/eligibility manually)");
    for (const c of changed) lines.push(`- \`${c.id}\` — ${c.title}: ${c.url}`);
  }
  if (broken.length) {
    lines.push("", "### Broken Links");
    for (const b of broken) lines.push(`- \`${b.id}\` — ${b.title || ""} (${b.status || b.reason}): ${b.url}`);
  }
  if (blocked.length) {
    lines.push("", "### Bot-Blocked / Timed Out");
    for (const w of blocked) lines.push(`- \`${w.id}\` — ${w.title} (${w.status || w.reason}): ${w.url}`);
  }

  const report = lines.join("\n");
  console.log(report);

  if (process.env.GITHUB_STEP_SUMMARY) {
    await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, report + "\n", "utf8");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
