# bilalahamad.com — 9.5+ Development Roadmap

Status legend: ⬜ Pending | 🔄 In Progress | ✅ Complete | 🚫 Dropped/Obsolete
**Last reconciled:** 2026-06-08 (full codebase audit — statuses below are evidence-verified, not assumed)

---

## Current State

Phase 1 (ATS & crawlability) is **fully shipped**. A 2026-06-08 audit found the prior
plan badly understated reality — metadata, sitemap, robots, Person schema, and per-route
OG/Twitter were all already in place. The same session closed the remaining SEO/security
gaps (canonicals, blog structured data, a tabnabbing hole). The real outstanding work is now
**credibility content** (a real resume, case studies, firmware blog posts) and a couple of
small **UX decisions** — not infrastructure.

---

## ✅ Completed

### Phase 1 — ATS & Crawlability (verified 2026-06-08)
- ✅ **1A** — Experience page is SSR/static HTML. `experience/page.tsx` is a Server Component; `ExperienceTimeline`/`ExperienceRightColumn` render `experienceData` server-side; build marks `/experience` as static. All companies + bullets in raw HTML.
- ✅ **1B** — JSON-LD Person schema on homepage (`app/page.tsx`) — name, jobTitle[], alumniOf (14 orgs), sameAs, hasOccupation, knowsAbout.
- ✅ **1C** — JSON-LD BreadcrumbList on **all** inner pages. Was partial (6/7); the `/blog/[slug]` gap was closed 2026-06-08 (Home › Blog › {title}).
- ✅ **1D** — Unique title/description + full Open Graph + Twitter on every route; `metadataBase` = bilalahamad.com; all `og:url` on `.com`. `og-image.png` exists (the old "missing" note is obsolete).
- ✅ **1E** — Dynamic `sitemap.ts` covers 7 static routes + all blog posts (14 URLs).
- ✅ **1F** — `robots.ts` allows all, references the sitemap.

### SEO / AI-readability hardening (2026-06-25, issue #178)
- ✅ **Structured-data module** — extracted all JSON-LD into a single, unit-tested source of truth (`src/lib/structured-data.ts`) + a reusable `<JsonLd>` server component (`src/components/seo/JsonLd.tsx`). All 7 breadcrumbs now build from one `breadcrumbList()` helper (identical output, deduped).
- ✅ **WebSite schema** — added a `WebSite` entity on the homepage, `@id`-linked to the existing `Person` node (`#person`) so engines/LLMs merge the identity graph.
- ✅ **Blog schema** — `/blog` now emits a `Blog` entity listing every post as a `BlogPosting` (rich results + AI summarization).
- ✅ **Credentials schema** — `/certifications` emits a `ProfilePage` → `ItemList` of `EducationalOccupationalCredential` (category-labelled).
- ✅ **Projects schema** — `/projects` emits a `CollectionPage` → `ItemList` of `SoftwareSourceCode` (repo, languages, keywords per project).
- ✅ **robots.txt** — explicit, named allow-rules for major AI/LLM crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-Web, anthropic-ai, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended, CCBot, cohere-ai) + canonical `host`.
- ✅ **sitemap.xml** — content-driven `lastModified` on the home + blog-index routes (newest post date; no hardcoded build date).
- ✅ **llms.txt** — new dynamic `/llms.txt` route (https://llmstxt.org convention) generated from the same portfolio + blog single-source-of-truth, giving AI agents a curated, machine-readable site map.
- ✅ **Tests** — new suites for `structured-data`, `llms-txt`, `sitemap`, `robots`, `manifest`, and the `llms.txt` route (the latter four were previously untested).

### SEO / security hardening (2026-06-08)
- ✅ **3D** — `alternates.canonical` added to all 7 static routes **and** a self-referencing `/blog/${slug}` canonical on blog posts (points at bilalahamad.com so the source outranks any LinkedIn cross-post). Verified in prerendered HTML.
- ✅ **Article schema** — `BlogPosting` JSON-LD (headline, datePublished, author/publisher Person, image, mainEntityOfPage) added to `/blog/[slug]` — previously had zero structured data.
- ✅ **4E** — Added `rel="noopener noreferrer"` to the certifications "Verify Certificate" link (the only `target="_blank"` lacking a `rel` — reverse-tabnabbing fix).
- ✅ **3B (partial)** — Added the missing `adhan-caster-extension-story` OG thumbnail mapping (it was falling back to the generic image).
- ✅ **Repo hygiene** — `.gitignore` now covers `.claude/worktrees/`, `.lostpixel/`, `.playwright-mcp/`, `.antigravityignore`, and the 6.4 MB `bilal-logo-master.png` master art.

### Mobile / UX (2026-06-08)
- ✅ **4D** — *375 px mobile audit (Playwright, production build).* All 7 routes **+ a blog post = 0 px horizontal overflow**, zero unclipped offenders; the dense 7-pill `NavbarV2` fits (357 px row in a 375 px viewport). Decorative blur blobs extend off-canvas but are ancestor-clipped (no document scroll). Console clean except the expected `/_vercel/insights` + `/speed-insights` 404s (Vercel-edge-only; resolve in prod). No `overflow-x: clip` guard needed.
- ✅ **4B** — Hero CTA kept as "Full Career Roadmap" → `/experience` (decided 2026-06-08; the bento career grid is the stronger recruiter CTA). No code change.

### Home Page Elevation to World-Class Standards (2026-09)
- ✅ **2C** — Added Testimonials / Peer Endorsements section to the homepage (`TestimonialsSection.tsx`) surfacing verified LinkedIn recommendations with authentic authority styling and verified badges.
- ✅ **Systems Validation Workbench** — Added interactive `SystemsConsole` embedded in the hero, letting visitors simulate real-world validation across Cruise AV HIL, Rivian OTA, Google Robotics, and Samsara Edge AI.
- ✅ **Career Impact Matrix** — Shipped responsive desktop + mobile career trajectory (`CareerImpactMatrix.tsx`) highlighting 6 flagship roles with quantitative metrics ($3.0M saved, 70% cycle cuts, 80% manual time reduced), solving the desktop timeline gap where ResumeReel was hidden.
- ✅ **Command Palette (`⌘K`)** — Shipped global accessible command menu (`CommandMenu.tsx`) with search, resume download, role jumps, and theme toggle.
- ✅ **Instant LCP & Micro-Craft** — De-blocked initial landing (retired blocking EntryGate splash cover) and integrated Linear-style cursor-tracking spotlight glow (`SpotlightCard.tsx`).

### AI Lab Metrics & Multi-Agent Token Synchronization (2026-09)
- ✅ **Multi-Agent Token Measurement** — Automated measurement and attribution of token usage from both Claude Code transcripts and Antigravity SQLite conversation databases (`measure-antigravity.py`). Site-wide tokens processed reached **1.39B+** (1,390,877,790).
- ✅ **AI Lab Metrics Refresh** — Recomputed and reconciled derived stats across all 5 systems (`warn`, `adhan`, `profile`, `tmo`, `adhan-ce`): **1,483 total commits**, **1,834 tests** across **116 suites**, and 64% weighted dev cycle reduction. Pushed canonical updates to GitHub sidecars (`warn`, `adhan-api`) and synchronized `ai-metrics.json` and `src/lib/ai-metrics-fallback.ts`.

### Image sharpness & rendering audit (2026-12)
- ✅ **Audit tooling** — `scripts/optimize-images.py` (per-file focus / tonal range / noise metrics, photo-vs-graphic classification, verified enhancement with `_originals/` backups) and `scripts/audit-rendered-images.mjs` (Playwright: every painted `<img>` × 8 viewport/DPR profiles → upscaled / stretched / unreserved / under-fetched).
- ✅ **Photos** — of 9 photographs only 2 measured soft: `awards/award_stage.jpg` (deconvolution) and `certificates/istqb.jpg` (deconvolution + tonal balance). 0% halo pixels, SSIM ≥ 0.97. The other 7 were already sharp and are untouched.
- ✅ **Delivery** — `DETAIL_IMAGE_QUALITY` (90) for photos / certificates / badges, corrected `sizes` (cover-cropped thumbnails, 3x phones), blog MDX figures and the awards lightbox moved onto `next/image`, hero logo ratios fixed. Rendered audit: under-fetched 19 → 0, unreserved 2 → 0, raw `<img>` 2 → 0, zero layout-box changes across 2,128 placements.
- ✅ **Issuer marks** — `logos/linkedin.png` and `logos/istqb.png` were 1920×701 browser screenshots painting as a 24×9px smear on 11 certificate rows. LinkedIn Learning now draws the site's lucide LinkedIn glyph (`issuerGlyph`), ISTQB® uses its own CTFL badge; both screenshot files are deleted and a unit test checks every logo file is actually logo-shaped.
- ⬜ **Needs source files** (cannot be fixed in code — see "needs owner content" below).

### Search Console "Not found (404)" fix (2026-12-30)
- ✅ **Cause** — the 2026-12-23 image audit renamed `io/google-2022.png` → `.jpg` and deleted `logos/istqb.png` / `logos/linkedin.png` with no redirect. Google had discovered those paths from the inline RSC payload and `next/image` sources, re-crawled them, and reported a new 404 on 2026-12-30.
- ✅ **Fix** — `src/lib/retired-urls.ts` lists every URL the site has ever served and no longer does (full git history, back to the `resume-site/` layout). 25 moved URLs 308 to their successor through `next.config.ts`; 3 with no successor stay 404 on purpose. `public/logos/linkedin.svg` is the inline LinkedIn glyph as a file, so the old logo URL has a real successor.
- ✅ **Guard** — `retired-urls.test.ts` scans git history and fails on any removal from `public/`, `src/app/` or `content/blog/` that is in neither list (CI unit job now checks out full history); `tests/e2e/retired-urls.spec.ts` checks each source 308s straight to a 200.
- ✅ **Correction (2027-01-01)** — the issue's detail page in Search Console shows the one reported URL was `https://bilalahamad.com/status`, not the 12/23 images (they are still covered and were discoverable the same way). `/status` came from a table cell in `gemma-ollama-raspberry-pi-adhan.mdx` ("Rigid endpoints (`/status`)"): the RSC payload carried it as the bare string `"/status"`, which Googlebot crawled. The WARN post had two more in waiting (`/data.json`, `/ca/data.json`). All three reworded; `tests/e2e/crawlable-paths.spec.ts` now fails on any path string in a page payload that doesn't resolve. `/status` stays a 404 (it never existed), so **Validate fix** would fail: leave it, and the entry ages out once Google stops finding the string.

### Visual elevation — "Technical Editorial" (2026-12)
- ✅ **Typography** — the loaded web fonts are now actually applied (Tailwind v4 never read the font mapping in `tailwind.config.js`; visitors were seeing their OS font). Newsreader for display/H1/H2 at weight 500 with its optical-size axis, Inter for body and UI, JetBrains Mono for labels. Balanced heading wraps, `t-eyebrow`, 172 KB of preloaded fonts.
- ✅ **Colour** — one accent (`--accent-ink`, `accent-em`) replaces nine gradient-text recipes and the per-card hue rotation. Status colours stay where they carry meaning.
- ✅ **Surface & motion** — per-theme elevation tokens, one raised card surface, `card-hover` / `media-frame` / `ui-transition`, one scroll reveal (`AnimatedSection`). Verified under `prefers-reduced-motion`.
- ✅ **Layout** — hero sets in 3 lines with the CTAs above the fold; project-card footers align; blog articles capped at ~68 characters with an 18px body and three distinct heading levels.
- ⬜ **Not done** — `transition-all` remains in files outside this pass (certifications components, navbar, command menu, resume, booking embed).

---

## ⬜ Outstanding — codebase-doable (I can implement autonomously)

*(All immediate codebase-doable homepage items completed)*

## ⬜ Outstanding — needs owner content or a decision

- ⬜ **Image sources too small or wrong** (from the 2026-12 rendered-image audit; `node scripts/audit-rendered-images.mjs` lists them):
  - `logos/cisco.png` (16px), `samsara.png` (32px), `amazon.png` (48px), `motorola.png` (64px) — need SVG or ≥128px.
  - Coursera certificates `google_ai_professional_certificate_thumb`, `google_prompting_essentials_thumb`, `google_project_management_certificate_thumb` (900×471) and `google_cloud_generative_ai_leader_thumb` (880×680) — re-export at ≥1600px wide.
  - `certificates/scrum_advanced_ratio_fit.jpg` (718×513 → ≥1000px), `awards/award_stage.jpg` (1024px → ≥1408px for 2x tablets), `images/blog/adhan/architecture.png` (1024px → ≥1792px).

- ⬜ **3C** — **Resume PDF is a 614-byte placeholder stub** ("Placeholder - replace with your resume") and is linked nowhere. Two halves: (a) supply a real PDF matching the 10 `portfolio.ts` roles *(owner)*; (b) add a visible "Download Resume" link *(codebase)*. Single biggest recruiter-facing gap.
- ⬜ **2A** — *Decided 2026-06-08:* **dedicated `/case-studies` route** (new `content/case-studies/` MDX pipeline + `src/app/case-studies/[slug]` with Challenge/Approach/Outcome sections). Infra can be scaffolded now; the studies themselves (2B) need owner narratives.
- ⬜ **2B** — 2 sanitized employer case studies ("Tier-1 automotive OEM", "global IoT platform company") from firmware-validation/HIL experience. None exist today (and no client-name leakage either). *Needs owner narratives/metrics.* Depends on 2A.
- ⬜ **2D** — 3 firmware-credibility blog posts genuinely missing: "Testing at Scale in Automotive", "HIL vs SIL", "What 18 Years in QA Taught Me About AI". *Needs owner technical specifics* (use the `/post` skill). (The 4th, "Zero-Budget Data Pipeline", is already covered by `california-warn-story.mdx`.)

---

## Backlog (lower priority, codebase-doable)

- ⬜ Surface the 2 existing LinkedIn recommendations on the homepage now — quick credibility win, no new data (overlaps 2C).
- ⬜ Migrate blog OG thumbnails from the hardcoded `slugToThumb` maps to a `thumbnail:` MDX frontmatter field (the two maps have already drifted; removes future drift as `/post` adds posts).
- ⬜ Remove orphan `public/blog-thumbs/warn-july-2026-layoffs.png` (no slug maps to it).
- ⬜ Verify per-post OG thumbnails are physically 1200×630 (declared dimension); mismatches can break LinkedIn/Twitter previews. Note `adhan-ce-demo.gif` is a GIF used as an OG image.
- ⬜ Normalize the ~25 `rel="noreferrer"` external links to `rel="noopener noreferrer"` (cosmetic — `noreferrer` already implies `noopener`).
- ⬜ Accessibility pass toward the 9.5+ goal: glass-UI color contrast, `next/image` alt text, keyboard focus order, sub-11px `NavbarV2` text at 375px (WCGA 2.1 AA).
- ⬜ **3A (user-only)** — Submit `sitemap.xml` in Google Search Console (code side done; external UI action).

---

## 🚫 Dropped / Obsolete (verified against the as-built site)

- 🚫 **4A** — "Replace scrolling keyword ticker with static metrics bar." There is **no ticker** anywhere and the exact metrics string was never built; the hero already ships pill-style stat cards (`coreCards`). Premise gone.
- 🚫 **4C (as specified)** — "Animated green dot near nav + hover tooltip." Shipped *differently* as a homepage "Available for Opportunities" pulse-dot badge with matching "Open to…" copy. The near-nav/tooltip specifics are low-value; mark done-differently unless a global nav signal is explicitly wanted.
- 🚫 **5B** — Ambient music/audio. Autoplay audio on an ATS/recruiter portfolio is an anti-feature (UX + accessibility). Drop.
- ⏸️ **5A** — AI chatbot via Anthropic API. Genuinely new build (no `@anthropic-ai` dep, no `/api/chat`) needing streaming + rate-limiting + cost controls. Deferred — low ROI vs the 3C resume gap.

---

## Session Log
| Date | Phase | Summary | Commit |
|------|-------|---------|--------|
| 2026-04-23 | 1A | Experience page → SSR. Server Components; all companies + bullets in raw HTML. | e227ab8 |
| 2026-04-23 | 1B | JSON-LD Person schema on homepage (name, jobTitle, alumniOf, sameAs, knowsAbout). | c2aa92f |
| 2026-04-23 | 1C | JSON-LD BreadcrumbList on inner pages (via layout/page). | 9f9adea |
| 2026-04-23 | 1D | Metadata audit: metadataBase, .com og:url, titles/descriptions, full OG+Twitter. | 7b51510 |
| 2026-04-23 | 1E | Dynamic sitemap.ts (static routes + all MDX posts). | e014841 |
| 2026-04-23 | 1F | robots.ts (allow all, sitemap referenced). | 15bb8fd |
| 2026-06-08 | audit | Full codebase audit reconciled PLAN vs reality (4 domains, 21 items + critic). | — |
| 2026-06-08 | 3D/1C/SEO | Canonicals on all routes + self-canonical on posts; BreadcrumbList + BlogPosting JSON-LD on /blog/[slug]; cert-link rel fix (4E); adhan OG thumb; .gitignore hygiene. | _this branch_ |
| 2026-06-08 | 4D/4B/2A | 375px Playwright mobile audit — 0px overflow on all routes + a post (4D ✅). Decisions: keep hero CTA→/experience (4B ✅); case studies via dedicated /case-studies route (2A). | _this branch_ |
| 2026-06-25 | SEO/#178 | Structured-data module + `<JsonLd>`; WebSite/Blog/credentials/projects JSON-LD; AI-crawler robots + host; content-driven sitemap lastModified; dynamic /llms.txt; tests for structured-data, llms-txt, sitemap, robots, manifest, llms.txt route. | _this branch_ |
| 2026-09-15 | data/projects | Updated Adhan Caster (adhan-ce) store listings to v2.0.5 across Chrome, Firefox, and Edge; synchronized ai-metrics-fallback. | _this branch_ |
| 2026-09-21 | data/projects | Updated Adhan Caster (adhan-ce) store listings to v2.1.0 across Chrome, Firefox, and Edge; synchronized ai-metrics-fallback. | _this branch_ |
| 2026-09-22 | data/projects | Updated Adhan Caster (adhan-ce) Firefox store listing to v2.1.1 (AMO approved 2026-09-21); verified Chrome (v2.1.0) and Edge (v2.1.0). | _this branch_ |
| 2026-09-22 | data/projects | Updated Adhan Caster (adhan-ce) to v2.1.1 across all 4 browser stores (Chrome, Firefox, Edge, Opera Add-ons); updated tests to 253. | _this branch_ |
| 2026-10-17 | data/projects | Updated Adhan Caster (adhan-ce) to v2.1.4 across all 4 browser stores (Chrome, Firefox, Edge, Opera Add-ons); synchronized ai-metrics-fallback. | _this branch_ |
| 2026-12-23 | data/content | Renamed the browser extension (adhan-ce) from "Adhan Caster" to "Adhan Focus" (project card, alt text, blog post title/aria-label, e2e tests); Stealth Mode end date Oct 2026 → Nov 2026; regenerated resume PDF + snapshot. Firefox `listingName` kept as "Adhan Caster: Prayer Times" to match the live AMO listing; blog slug and store URLs unchanged. | _this branch_ |
| 2026-12-30 | SEO/GSC | Fixed the Search Console 404: one list of retired URLs (25 permanent redirects, 3 deliberate 404s) read by next.config.ts, a git-history unit test and an e2e redirect check. | _this branch_ |
| 2027-01-01 | SEO/GSC | The reported 404 was `/status`, a bare path string from the Gemma post's RSC payload. Reworded it and two more in the WARN post; added an e2e check that every payload path resolves. | _this branch_ |
| 2026-12-23 | data/projects | Store listings checked live: Chrome Web Store and Firefox Add-ons → v2.1.5 (Firefox listing name now "Adhan Focus: Muslim Prayer Times & Auto-Pause"); Edge Add-ons still v2.1.4 live. | _this branch_ |
| 2026-12-23 | data/projects | Opera Add-ons row → `in-review` (listing URL 404s and is absent from Opera search; owner confirmed). Dropped the dead Opera link from the extension post; description/impact copy no longer list Opera as live. | _this branch_ |
| 2026-12-29 | data/projects | Updated Adhan Focus (`adhan-ce`) store listings to live versions: Chrome Web Store and Firefox Add-ons → v2.1.6, Edge Add-ons → v2.1.5, Opera Add-ons remains `in-review`; updated tests to 713 across 21 suites and synchronized `ai-metrics-fallback.ts`. | _this branch_ |
