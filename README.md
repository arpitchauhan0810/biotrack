# BioTrack · Academic & Research Ledger

[![CI](https://github.com/arpitchauhan0810/biotrack/actions/workflows/ci.yml/badge.svg)](https://github.com/arpitchauhan0810/biotrack/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-14B8A6?style=flat-square)](https://biotrack-seven-chi.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-EAB308?style=flat-square)](LICENSE)

**An open-source, offline-first personal academic tracker, study planner, research workspace, and international master's preparation platform (installable PWA).**

**Live app:** [biotrack-seven-chi.vercel.app](https://biotrack-seven-chi.vercel.app) · **Repository:** [github.com/arpitchauhan0810/biotrack](https://github.com/arpitchauhan0810/biotrack)

Built with **React 19 + TypeScript + Vite + Tailwind CSS + Zod v4 + IndexedDB + Supabase Auth/RLS** (installable PWA). Zero paid APIs, zero `recharts` bloat, and zero `backdrop-filter: blur()` so it runs smoothly at 60fps even on low-end mobile devices.

> **Honest Progress Model:** BioTrack separates *lifecycle status* (`todo` → `in_progress` → `done`, with `0–100%` partial progress steppers) from *verification status* (`unverified` → `awaiting_verification` → `verified`), so marks, certificates, and admission requirements never appear proven until confirmed.

---

## Screenshots

| Sunlit Liquid-Glass Light (Default) | Archival Dark Mode |
| :---: | :---: |
| ![BioTrack Dashboard Light Mode](docs/screenshots/dashboard-light.png) | ![BioTrack Dashboard Dark Mode](docs/screenshots/dashboard-dark.png) |
| **Discover & Living Biosciences Catalog** | **Offline Bio Lab Tools (DNA / FASTA / Solutions / qPCR)** |
| ![BioTrack Discover and Live Catalog](docs/screenshots/discover-catalog.png) | ![BioTrack Bio Lab Tools](docs/screenshots/bio-lab-tools.png) |

---

## Key Highlights

- **Auth, Cloud Sync & Adaptive 3-Step Onboarding (`Phase 2`):**
  - Liquid-glass **Sign Up / Sign In** gate powered by **Supabase Auth** (persistent sessions across visits, optional Google OAuth, plus local guest fallback) with **18 owner-only RLS tables** (`${userId}::${recordId}` multi-tenant primary key isolation) and debounced background auto-sync.
  - **4 one-tap starter presets** (`Bioinformatics / Biotech`, `CS & Engineering`, `Competitive Exam Prep`, `Blank`) + **3-step adaptive questionnaire** (primary mission, target countries, funding rule, already-known skills auto-boosted to `50%`, daily hours, Pomodoro default `25m/50m/90m`) + deterministic **Paste Syllabus** parser (optional BYOK Gemini key in `localStorage` only).
- **Living Biosciences Engine & Utility Belt (`Phase 1`):**
  - **Discover & Opportunities:** 25 curated official internships (EMBL, Amgen Scholars, DAAD WISE, MPI-CBG, ETH, EPFL, IASc/IISc, NCBS, CSIR-IGIB, TIFR), EU M.Sc. programmes & scholarships with `cycleYear`, `lastCheckedAt`, 1-click **`Track in Ledger`**, community **`Report change`** GitHub Issue links, and a **weekly GitHub Actions freshness watcher** ([`catalog-watch.yml`](.github/workflows/catalog-watch.yml)).
  - **Live OpenAlex & Europe PMC Finder:** Zero-key live search for recent (2024+) biosciences papers, active PIs & labs by country → 1-click **`Save Paper`** or **`Track PI`**.
  - **3-Year B.Sc. → European ECTS Gap Mapper:** Auto-categorized credits (`Biology`, `Math & Stats`, `CS & Bioinfo`, `Chem/Biochem`, `Wet-Lab`), editable conversion multiplier, and per-subject override dropdown.
  - **Offline Bio Lab Tools:** DNA / FASTA Analyzer (GC%, A/T/G/C composition bar, Tm, MW, Rev-Comp, RNA, translation, 6-frame ORF finder), Molarity / `C₁V₁=C₂V₂` / Serial Dilution planner, and qPCR **`2⁻ΔΔCt`** fold-change calculator.
  - **1-Click `.ics` Calendar Export:** Sync dated exams, deadlines, revisions & follow-ups into Google, Apple, or Outlook Calendar.
- **MyStudyLife-Inspired Calm UX:**
  - **What's Next** priority top strip showing today's top milestone, nearest exam countdown pill, `0–100%` partial progress stepper, `Start focus`, `Mark done`, and inline **`+ Quick add`** (task/milestone/exam).
  - Deterministic **color-coded subject & track dots** across Dashboard, Roadmap, Academics, Weekly Schedule, and Exam Countdowns.
  - **Rotating Week A / Week B Block Schedule** + **Exam Countdown Cards** with checkable study subtasks.
- **Retention Loop (`3A`):**
  - Pure-CSS **12-week Contribution Heatmap** (zero chart library).
  - **Subject- or Milestone-linked Pomodoro / Deep Work Timer** auto-logging hours and updating task progress.
  - Optional **Sunday 1-line Weekly Reflection** prompt.
- **Blueprint Sharing & Cross-Device Backup (`2A + 4A`):**
  - Read-only **`#/blueprint/<base64url>`** URL-hash sharing with a **`Clone as My Tracker`** button (never overwrites existing local data without explicit confirmation). Personal progress and notes stay **excluded by default** behind opt-in toggles.
  - **`schemaVersion: 2`** JSON Export/Import validated at runtime with **Zod v4** + Base44 import compatibility + CSV exports.
- **Private Document Vault (`5A`):**
  - Binary files stored strictly inside **IndexedDB** (`documentBlobs` — never base64 in `localStorage`).
  - Compact **Storage Usage Meter** with **50 MB soft warning** and **100 MB alert threshold**.
  - **Metadata-only JSON backups by default** so sync files stay fast and lightweight.
- **Visual System & Mobile Performance:**
  - **Sunlit Liquid-Glass Light** default (`#F2F4F8` canvas, frosted translucent cards over moving aurora mesh orbs, teal/cyan/indigo/amber domain accents) + **Archival Dark** toggle (`#080C12` canvas) with specular rims and GPU `transform`/`opacity`-only micro-animations.
  - **Zero `backdrop-filter: blur()`** on scrolling surfaces, zero-dependency SVG/CSS charts (`Charts.tsx`, **`~7 kB`**), circular Pomodoro progress ring, multi-hue 12-week heatmap, `Curriculum Track Mix` bar, `React.lazy` route & modal splitting, `< 768px` ergonomic bottom nav (`>= 44px` tap targets), `prefers-reduced-motion`, and offline-capable PWA service worker (`sw.js` v9, network-first catalog).

---

## Modules Included (A–M)

| Module | What it tracks |
| --- | --- |
| **A. Dashboard (Academic & Research Ledger)** | What's Next strip, Quick Add, KPIs with calm `—` placeholders & Goal pills, scannable Daily/Weekly Goal rows, 12-week heatmap, monthly/7-day SVG/CSS charts, customisable widgets |
| **B. Academic Manager** | 6 semesters, configurable grading scales (Indian 10-pt UGC, 4.0, %, custom), SGPA/CGPA (supports `0`-internal practical-only courses), bounds validation, attendance %, exams, backlogs & improvement |
| **C. Learning Roadmap** | Complete Nov 2026–May 2027 weekly roadmap + Jun 2027–May 2029 milestones (79 items), `0–100%` partial progress steppers, pagination, custom/recurring tasks, revision reminders |
| **D. Skills & Courses** | 14 skill profiles, YouTube playlists, MOOCs, quiz scores, practice exercises, certificates, CSS horizontal meters |
| **E. GitHub Project Portfolio** | 6 bioinformatics projects + custom creation; milestones, README/testing/docs checklists, optional token-free live GitHub API stats, printable project reports |
| **F. Research & Internship CRM** | Summer 2027 & 2028 goals, professor/lab/institution CRM, follow-ups, interviews, stipend, daily research logs, cert/LOR links |
| **G. Research Paper Library** | DOI lookup (Crossref) or URL, methodology/findings/gap notes, APA copy & **BibTeX export**, final-year thesis tagging |
| **H. Study Abroad Manager** | 9 European M.Sc. programmes + custom; 3-yr bachelor's eligibility, credits, math/CS/IELTS requirements, explicit source verification |
| **I. Scholarship Manager** | Erasmus Mundus, DAAD, Swedish Institute, Italian DSU, Finnish/Dutch/KU Leuven awards + **Funding Coverage Calculator** |
| **J. IELTS Preparation Centre** | Listening, Reading, Writing Task 1 & 2 (1:2 weight), Speaking, official rounding, SVG target trend line, test dates |
| **K. Calendar & Focus** | Monthly calendar, Week A/B rotating block schedule, Exam Countdown subtasks, subject/milestone-linked Pomodoro timer, habits/streaks, weekly 1-line reflections |
| **L. Document Vault** | Private IndexedDB Blob storage, 50/100 MB Storage Usage Meter, metadata-only backup mode |
| **M. Final-Year Research Manager** | Proposal, supervisor, objectives, literature review linked to Paper Library, methodology, datasets, chapters, viva prep |
| **Discover & Catalog** | Living biosciences catalog (25 official calls), weekly GitHub Actions watcher, zero-key OpenAlex & Europe PMC lab/paper search |
| **Bio Lab Tools** | Offline DNA/FASTA analyzer, 6-frame ORF finder, molarity/dilution/serial dilution planner, qPCR `2⁻ΔΔCt` calculator |
| **Settings & Backup** | Theme toggle, editable profile, Blueprint sharing (`#/blueprint/...`), Zod `schemaVersion: 2` JSON import/export, CSV exports, blank/template reset, browser notifications, optional Supabase sync |

---

## Quick Start

Requires **Node.js 20+** and `npm`.

```bash
git clone https://github.com/arpitchauhan0810/biotrack.git
cd biotrack
npm install
npm run dev
```

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run typecheck` | Run `tsc -p tsconfig.app.json --noEmit` |
| `npm run test` | Run Vitest unit tests (`src/`) |
| `npm run build` | Type-check and build production bundle to `dist/` |
| `npm run preview` | Preview production build locally |
| `npm run test:e2e` | Run all 12 Playwright E2E tests (incl. 16 routes at `360×800` `4x` CPU throttle & offline SW) |

*(First time running Playwright locally: `npx playwright install chromium`.)*

---

## Deployment (Website + Installable PWA)

- **Live Deployment:** Hosted on Vercel at [https://biotrack-seven-chi.vercel.app](https://biotrack-seven-chi.vercel.app) (auto-deploys from `main`).
- **Self-host on Vercel / Netlify / Cloudflare Pages / GitHub Pages:** Build command `npm run build`, output directory `dist`. Uses `base: "./"` and hash routing (`#/...`).
- **Install as App:** Open the deployed HTTPS URL → **Install** (Chrome/Edge desktop & Android) or **Share → Add to Home Screen** (iPhone Safari).

---

## Optional Supabase Cloud Sync

1. Create a free project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor (18 owner-only RLS tables + private `biotrack-vault` bucket).
3. Copy `.env.example` to `.env.local` and add `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`. Never commit `.env.local`.

---

## License

MIT — free to fork, customise, and showcase.
