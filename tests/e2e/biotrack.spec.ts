import { test, expect, type Page } from "@playwright/test";

async function skipOnboarding(page: Page) {
  const skip = page.getByRole("button", { name: /Skip — explore sample/i });
  await expect(skip).toBeVisible({ timeout: 10000 });
  await skip.click();
  await expect(skip).toBeHidden();
}

test.describe("BioTrack E2E — Hybrid Onboarding, Blueprints, Retention, Vault & 360x800 4x CPU", () => {
  test("hybrid onboarding with 4 presets, 3-field quick form & deterministic syllabus parser", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Set up your personal tracker" })).toBeVisible();

    // 4 one-tap presets visible
    await expect(page.getByRole("button", { name: /Bioinformatics \/ Biotech/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /CS & Engineering/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Competitive Exam Prep/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Blank/i })).toBeVisible();

    await page.getByRole("button", { name: /CS & Engineering/i }).click();
    await page.getByLabel(/Course \/ Stream/i).fill("B.Tech AI & Systems");
    await page.getByLabel(/Target Goal/i).fill("Research internship & MS in ML");

    // Open Customize Milestones drawer & parse syllabus deterministically (zero API)
    await page.getByRole("button", { name: /Customize Milestones & Paste Syllabus/i }).click();
    await page.getByLabel(/Your name/i).fill("Riya");
    await page.getByLabel(/Paste Syllabus \/ Notes/i).fill("Unit 1: Algorithms\n- Build ML API\n- Publish capstone paper");
    await page.getByRole("button", { name: "Auto-split milestones" }).click();
    await expect(page.getByText("Unit 1: Algorithms", { exact: true })).toBeVisible();

    // Disable Paper Library & verify it stays hidden
    await page.getByRole("button", { name: /Paper Library/i }).click();
    await page.getByRole("button", { name: "Create My Tracker" }).click();

    await expect(page.getByRole("heading", { name: "Riya's Research Ledger" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Paper Library" })).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole("heading", { name: "Riya's Research Ledger" })).toBeVisible();
  });

  test("read-only #/blueprint URL-hash link never overwrites existing user data", async ({ page }) => {
    await page.goto("/");
    await skipOnboarding(page);
    await page.getByRole("button", { name: "Settings & Backup" }).click();
    await page.getByRole("button", { name: "Copy link" }).click();
    const sharedUrl = await page.getByLabel("Shareable preset URL").inputValue();
    expect(sharedUrl).toContain("#/blueprint/");

    const uniInput = page.getByLabel(/University \/ College/i);
    await uniInput.fill("Existing Protected University");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Profile settings saved.")).toBeVisible();

    // Open read-only blueprint URL — MUST show preview with Clone button without touching local data
    await page.goto(sharedUrl);
    await expect(page.getByText(/Read-Only Blueprint/i)).toBeVisible();
    await expect(page.getByRole("button", { name: "Clone as My Tracker" })).toBeVisible();
    await page.getByRole("button", { name: "Keep My Current Tracker" }).click();

    await page.getByRole("button", { name: "Settings & Backup" }).click();
    await expect(page.getByLabel(/University \/ College/i)).toHaveValue("Existing Protected University");
  });

  test("renders redesigned Ledger, Paper Light toggle, Next Best Action, heatmap & zero console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/");
    await skipOnboarding(page);
    await expect(page.getByRole("heading", { name: "Academic & Research Ledger" })).toBeVisible();
    await expect(page.locator("main").getByText("B.Sc. (Hons.) Biotechnology")).toBeVisible();
    await expect(page.getByRole("region", { name: "What's next" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Quick add" })).toBeVisible();
    await expect(page.getByText("0 / 79")).toBeVisible();
    await expect(page.getByText("Goal 9.0 CGPA")).toBeVisible();
    await expect(page.getByText("14 skills tracked")).toBeVisible();
    await expect(page.getByRole("img", { name: /Study activity heatmap/i })).toBeVisible();

    // Default theme is Light; toggle to Archival Dark and back cleanly
    await expect(page.locator("html")).toHaveClass(/light/);
    await page.getByRole("button", { name: /Switch to archival dark theme/i }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: /Switch to paper light theme/i }).click();
    await expect(page.locator("html")).toHaveClass(/light/);

    const chartCount = await page.locator('[data-chart="true"]').count();
    expect(chartCount).toBeGreaterThanOrEqual(3);
    expect(errors).toEqual([]);
  });

  test("What's Next Quick Add, partial progress 50%, rotating schedule & exam subtasks persist", async ({ page }) => {
    await page.goto("/");
    await skipOnboarding(page);

    // Partial progress stepper (50%) on What's Next strip
    const whatsNext = page.getByRole("region", { name: "What's next" });
    await whatsNext.getByRole("button", { name: "50%" }).click();
    await expect(whatsNext.getByText("50% complete")).toBeVisible();

    // Quick-add an exam without leaving Dashboard
    await page.getByRole("button", { name: "Quick add" }).click();
    const qa = page.getByRole("dialog", { name: "Quick Add" });
    await qa.getByRole("button", { name: "exam", exact: true }).click();
    await qa.getByLabel(/Exam title/i).fill("Cell Biology Midterm");
    await qa.getByRole("button", { name: "Add exam" }).click();
    await expect(whatsNext.getByRole("button", { name: /Cell Biology Midterm.*Today/i })).toBeVisible();

    // Jump to Planner via Start focus — milestone link pre-filled + schedule & exam subtasks
    await page.getByRole("button", { name: "Start focus", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Calendar & Productivity" })).toBeVisible();
    await expect(page.getByLabel(/Link to subject or milestone/i)).not.toHaveValue("");

    // Add rotating Week A block
    await page.getByPlaceholder(/Cell Biology Lecture/i).fill("Genetics Lab");
    await page.getByRole("button", { name: /Add block to Week A/i }).click();
    await expect(page.getByText("Genetics Lab", { exact: true })).toBeVisible();

    // Add checkable subtask inside Exam Countdown card
    await page.getByRole("button", { name: /Add subtask for Cell Biology Midterm/i }).waitFor();
    const subInput = page.getByPlaceholder(/Add study subtask/i).first();
    await subInput.fill("Revise Unit 1–2 diagrams");
    await page.getByRole("button", { name: /Add subtask for /i }).first().click();
    await expect(page.getByText("Revise Unit 1–2 diagrams")).toBeVisible();

    // Weekly 1-line reflection
    await page.getByRole("button", { name: "Write 1-line reflection" }).click();
    await page.getByPlaceholder(/What one milestone moved your goal forward/i).fill("Finished Python FASTA parser fundamentals.");
    await page.getByRole("button", { name: "Save line" }).click();
    await expect(page.getByText("Finished Python FASTA parser fundamentals.")).toBeVisible();

    await page.reload();
    await expect(page.getByText("Genetics Lab", { exact: true })).toBeVisible();
    await expect(page.getByText("Revise Unit 1–2 diagrams")).toBeVisible();
    await expect(page.getByText("Finished Python FASTA parser fundamentals.")).toBeVisible();
  });

  test("persists Academics practical-only subject (max_internal=0) and CGPA across reload", async ({ page }) => {
    await page.goto("/#/academics");
    await skipOnboarding(page);
    await page.getByRole("button", { name: "Academics" }).click();
    await expect(page.getByRole("heading", { name: "Academic Manager" })).toBeVisible();

    await page.getByRole("button", { name: "Add subject" }).click();
    const dialog = page.getByRole("dialog", { name: "Add Subject" });
    await dialog.getByLabel(/Subject name/i).fill("Bioinformatics Lab");
    await dialog.getByLabel(/Course code/i).fill("BTC-105P");
    await dialog.getByLabel(/Course type/i).selectOption("practical");
    await dialog.getByLabel(/Credits/i).fill("2");
    await dialog.getByLabel(/Max internal marks/i).fill("0");
    await dialog.getByLabel(/Internal marks scored/i).fill("0");
    await dialog.getByLabel(/Max external marks/i).fill("100");
    await dialog.getByLabel(/External marks scored/i).fill("92");
    await dialog.getByRole("button", { name: "Add subject" }).click();

    await expect(page.getByText("Bioinformatics Lab")).toBeVisible();
    await expect(page.locator("div.stat-num", { hasText: /^10\.00$/ })).toBeVisible();
    await expect(page.getByText("/ 10", { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByText("Bioinformatics Lab")).toBeVisible();
    await expect(page.getByText("92 / 100 (92.0%)")).toBeVisible();
  });

  test("paginates Roadmap list cleanly and persists status updates across reload", async ({ page }) => {
    await page.goto("/#/roadmap");
    await skipOnboarding(page);
    await page.getByRole("button", { name: "Learning Roadmap" }).click();
    await expect(page.getByRole("heading", { name: "Learning Roadmap" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Load more \(55 remaining\)/i })).toBeVisible();

    const toggleBtn = page.getByRole("button", { name: /Cycle status for Python fundamentals/i });
    await toggleBtn.click();
    await toggleBtn.click();
    await expect(page.getByText("1 / 79 completed")).toBeVisible();

    await page.reload();
    await expect(page.getByText("1 / 79 completed")).toBeVisible();
  });

  test("Document Vault shows storage meter, metadata-only backup mode & persists binary PDF", async ({ page }) => {
    await page.goto("/#/documents");
    await skipOnboarding(page);
    await page.getByRole("button", { name: "Document Vault" }).click();
    await expect(page.getByRole("heading", { name: "Document Vault", exact: true })).toBeVisible();
    await expect(page.getByText("Metadata-only")).toBeVisible();
    await expect(page.getByText(/Storage Usage/i)).toBeVisible();

    await page.getByRole("button", { name: "Add document" }).click();
    const dialog = page.getByRole("dialog", { name: "Add Document to Vault" });
    await dialog.getByLabel(/Document title/i).fill("Semester 1 Transcript");
    await dialog.locator('input[type="file"]').setInputFiles({
      name: "sem1-transcript.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%BioTrack E2E Test Document\n"),
    });
    await dialog.getByRole("button", { name: "Save to Vault" }).click();

    await expect(page.getByText("Semester 1 Transcript")).toBeVisible();
    await expect(page.getByText("sem1-transcript.pdf")).toBeVisible();

    await page.reload();
    await expect(page.getByText("Semester 1 Transcript")).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("sem1-transcript.pdf");
  });

  test("validates JSON backups with Zod + schemaVersion, rejects invalid files, restores valid exports", async ({ page }) => {
    await page.goto("/#/settings");
    await skipOnboarding(page);
    await page.getByRole("button", { name: "Settings & Backup" }).click();
    await expect(page.getByRole("heading", { name: "Settings, Backup & Cloud Sync" })).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export JSON backup" }).click();
    const dl = await downloadPromise;
    expect(dl.suggestedFilename()).toMatch(/^biotrack-backup-.*\.json$/);
    const stream = await dl.createReadStream();
    let exportedJson = "";
    for await (const chunk of stream) exportedJson += chunk.toString();
    const parsedExport = JSON.parse(exportedJson);
    expect(parsedExport.schemaVersion).toBe(2);

    const fileInput = page.locator('input[type="file"][accept*="json"]');
    await fileInput.setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ Subject: [{ name: "" }] })),
    });
    await expect(page.getByText(/Backup rejected/i)).toBeVisible();

    await fileInput.setInputFiles({
      name: "partial.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({
          schemaVersion: 2,
          Subject: [
            { name: "Genomics", semester: 3, credits: 4, status: "ongoing" },
            { name: "" },
          ],
          AppSetting: [{ id: "legacy_1", key: "university", value: "Test Bio University" }],
        }),
      ),
    });
    const modal = page.getByRole("dialog", { name: "Inspect Validated Backup Before Import" });
    await expect(modal).toBeVisible();
    await expect(modal.getByText("2 valid")).toBeVisible();
    await expect(modal.getByText(/v2/)).toBeVisible();
    await expect(modal.getByText("1 invalid skipped")).toBeVisible();
    await modal.getByRole("button", { name: "Merge newer records" }).click();
    await expect(modal).toBeHidden();
    await expect(page.getByLabel(/University \/ College/i)).toHaveValue("Test Bio University");

    await page.reload();
    await expect(page.getByLabel(/University \/ College/i)).toHaveValue("Test Bio University");
  });

  test("works offline after initial load with ignoreVary SW v7 asset caching", async ({ page, context }) => {
    await page.goto("/");
    await skipOnboarding(page);
    await expect(page.getByRole("heading", { name: "Academic & Research Ledger" })).toBeVisible();

    await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return;
      const reg = await navigator.serviceWorker.ready;
      const urls = performance
        .getEntriesByType("resource")
        .map((e) => e.name)
        .filter((n) => n.includes("/assets/"));
      if (reg.active) {
        reg.active.postMessage({ type: "CACHE_URLS", urls });
      }
      await new Promise((r) => setTimeout(r, 700));
    });

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Academic & Research Ledger" })).toBeVisible();
    await expect(page.getByText("Offline mode")).toBeVisible();
    await context.setOffline(false);
  });

  test("360x800 mobile with 4x CPU throttling: bottom nav >= 44px, zero overflow, zero blur on scrolling panels", async ({ page, context }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

    await page.goto("/");
    await skipOnboarding(page);
    await expect(page.getByRole("heading", { name: "Academic & Research Ledger" })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);

    const blurCount = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll("header, main .panel, nav"));
      return els.filter((el) => (getComputedStyle(el).backdropFilter || "").includes("blur")).length;
    });
    expect(blurCount).toBe(0);

    const bottomNav = page.getByRole("navigation", { name: "Mobile quick navigation" });
    await expect(bottomNav).toBeVisible();
    const tabButtons = bottomNav.locator("button");
    const count = await tabButtons.count();
    expect(count).toBe(5);
    for (let i = 0; i < count; i++) {
      const box = await tabButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }

    await bottomNav.getByRole("button", { name: "Roadmap" }).click();
    await expect(page.getByRole("heading", { name: "Learning Roadmap" })).toBeVisible();

    await bottomNav.getByRole("button", { name: "More" }).click();
    await page.getByRole("button", { name: "Scholarships" }).click();
    await expect(page.getByRole("heading", { name: "Scholarship Manager" })).toBeVisible();

    const allRoutes = [
      "dashboard", "academics", "roadmap", "skills", "planner",
      "projects", "discover", "tools", "research", "papers", "final-year",
      "study-abroad", "scholarships", "ielts", "documents", "settings",
    ];
    for (const r of allRoutes) {
      await page.goto(`/#/${r}`);
      await expect(page.locator("main")).toBeVisible();
      const metrics = await page.evaluate(() => {
        const vw = window.innerWidth;
        const headerW = Math.round(document.querySelector("header")?.getBoundingClientRect().width || 0);
        const main = document.querySelector("main");
        return {
          vw,
          docSW: document.documentElement.scrollWidth,
          mainSW: main ? main.scrollWidth : 0,
          mainCW: main ? main.clientWidth : 0,
          headerW,
        };
      });
      expect(metrics.docSW, `docSW on ${r}`).toBeLessThanOrEqual(metrics.vw + 1);
      expect(metrics.mainSW, `mainSW on ${r}`).toBeLessThanOrEqual(metrics.mainCW + 1);
      expect(metrics.headerW, `headerW on ${r}`).toBe(metrics.vw);
    }
  });

  test("Phase 1: Living Catalog loads, Bio Lab Tools analyzes FASTA/qPCR, ECTS panel renders, ICS button works", async ({ page }) => {
    await page.goto("/#/discover");
    await skipOnboarding(page);
    await page.goto("/#/discover");
    await expect(page.getByRole("heading", { name: "Discover & Opportunities" })).toBeVisible();
    await expect(page.getByText("Amgen Scholars Europe Program")).toBeVisible();

    // Track and untrack an internship right from the same catalog card
    const emblCard = page.locator("article").filter({ hasText: "EMBL Undergraduate / Summer Opportunities" });
    await emblCard.getByRole("button", { name: "Track in Ledger" }).click();
    await expect(emblCard.getByRole("button", { name: /Tracked · Untrack/i })).toBeVisible();
    await emblCard.getByRole("button", { name: /Tracked · Untrack/i }).click();
    await expect(emblCard.getByRole("button", { name: "Track in Ledger" })).toBeVisible();

    // Verify Add Subject modal portals cleanly above sticky header & mobile bottom nav
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/#/academics");
    await page.getByRole("button", { name: /Add subject/i }).click();
    const dlg = page.getByRole("dialog", { name: "Add Subject" });
    await expect(dlg).toBeVisible();
    await expect(dlg.getByLabel(/Subject name/i)).toBeInViewport();
    const zIndex = await dlg.evaluate((el) => getComputedStyle(el).zIndex);
    expect(Number(zIndex)).toBeGreaterThanOrEqual(100);
    await dlg.getByRole("button", { name: "Close dialog" }).click();
    await page.setViewportSize({ width: 1280, height: 720 });

    await page.goto("/#/tools");
    await expect(page.getByRole("heading", { name: "Bio Lab Tools" })).toBeVisible();
    await expect(page.getByText("GC Content")).toBeVisible();
    await page.getByRole("button", { name: /qPCR/i }).click();
    await expect(page.getByText("Fold Change (2⁻ΔΔCt)")).toBeVisible();

    await page.goto("/#/study-abroad");
    await expect(page.getByText("3-Year B.Sc. → European ECTS & Prerequisite Gap Mapper")).toBeVisible();

    await page.goto("/#/planner");
    await expect(page.getByRole("button", { name: /Export \.ics/i })).toBeVisible();
  });

  test("Adaptive 3-step questionnaire customizes focus timer, skills & country filter", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Set up your personal tracker" })).toBeVisible();
    await page.getByRole("button", { name: /Next: Goals & Countries/i }).click();
    await page.getByLabel(/Your name/i).fill("Aarav");
    await page.getByRole("button", { name: /Next: Skills & Rhythm/i }).click();
    await page.getByRole("button", { name: /^Python$/i }).click();
    await page.getByRole("button", { name: "50m", exact: true }).click();
    await page.getByRole("button", { name: "Create My Tracker" }).click();

    await expect(page.getByRole("heading", { name: "Aarav's Research Ledger" })).toBeVisible();
    await page.goto("/#/planner");
    await expect(page.getByText("50:00")).toBeVisible();
    await page.goto("/#/skills");
    await expect(page.getByText("50%", { exact: false }).first()).toBeVisible();
  });
});
