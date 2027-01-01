# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Identity
- Site: https://bilalahamad.com
- Stack: Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Framer Motion, Vercel
- Repo: https://github.com/bilalahamad0/profile
- Owner: Bilal Ahamad — Lead Embedded Firmware & Systems QA Engineer
- Goal: Achieve 9.5+/10 portfolio rating. ATS-compliant. Recruiter-ready. LinkedIn/resume shareable.

## ENGINEERING STANDARDS — NON-NEGOTIABLE

### Verification-First Mindset
- NEVER claim a fix is complete based on code changes alone
- ALWAYS self-verify every fix using automated measurement before reporting done
- NEVER produce false positives — if you cannot verify, say so explicitly
- ALWAYS use the most automated solution available before asking the user to do anything manually

### Tool Usage Priority
Before asking the user to manually verify anything, check available tools in this order:
1. Playwright/headless browser — for layout measurement and UI verification
2. Claude in Chrome MCP — for live browser screenshots at real viewports
3. Vercel MCP — for deployment status and logs
4. Only ask user manually if ALL automated options are exhausted

### Layout & UI Fixes
- NEVER use fixed heights, hardcoded px values, or spacer divs for layout problems
- ALWAYS implement dynamic, content-driven solutions
- ALWAYS test at 1280px, 1440px, 1920px viewports
- ALWAYS run Playwright measurement verification reporting actual px heights before committing
- ALWAYS take browser screenshots via Claude in Chrome MCP to confirm visual output

### Code Quality Gates — Every Commit
- npm run build — zero errors, zero warnings
- npm run lint — zero errors
- No console.log in production code
- No `any` TypeScript types
- SSR verified intact after every change to /experience page

### Efficiency Standards
- Propose innovative automated solutions proactively
- Never suggest manual workarounds when automation exists
- Batch related fixes into single commits
- Always think of the highest standard solution first
- Token efficiency: scope prompts tightly, verify atomically, commit cleanly

## Repo Layout

The repo is a single Next.js 16 App Router app at the root:

```
/                    Next.js project root (package.json, next.config.ts, src/, public/, content/, ...)
.github/workflows/   CI/CD pipelines (lint, unit, e2e, visual regression, dependabot auto-fix)
scripts/             Utility scripts (efficiency-check, sanity-check, generate-favicons)
content/blog/        MDX blog posts
src/                 App Router source
public/              Static assets served at /
```

This deploys to `bilalahamad.com` via the single `resume-site` Vercel project (Vercel "Root Directory" = `.`).

## Commands (run from repo root)

```bash
npm run dev          # local dev server
npm run build        # production build — run after every change
npm run lint         # ESLint — run before marking any phase complete
npm run test         # Vitest unit tests
npm run test:coverage
```

## Non-Negotiables
- ALL career content must be in static HTML at build time (no JS-only rendering)
- Never modify `package.json` without asking first
- Never delete existing blog posts or project entries
- Always run `npm run build` after changes to verify no build errors
- Commit after each phase with a clear message like `"Phase 1A: Fix SSR on Experience page"`
- Preserve glassmorphism design language throughout
- Every new page/section must be mobile-responsive

## Architecture

### Single source of truth: `src/data/portfolio.ts`
All career data lives here — `experienceData`, `skills`, `certs`, `recommendations`, `projectsData`, `linkedInPosts`. Add or edit career content here only; components read from this file.

### Typography — single source of truth: `src/app/globals.css`
All text sizing uses the semantic `t-*` `@utility` classes (defined in `globals.css`, driven by the `--t-*` clamp tokens). **Put exactly ONE `t-*` class on a text element; never add a raw `text-<size>` / `font-<weight>` / `tracking-` / `leading-` class beside it** (color, margin, hover, layout are fine).

| Class | Role | px (mobile→desktop) | Family |
|---|---|---|---|
| `t-display` | home hero H1 | 44 → 72 | Newsreader 500 |
| `t-h1` | inner page title | 48 → 60 | Newsreader 500 |
| `t-h2` | section heading | 30 → 40 | Newsreader 500 |
| `t-h3` | card / sub-section heading | 20 → 24 | Inter 600 |
| `t-lead` | intro / lead paragraph | 18 | Inter |
| `t-body` | body copy | 16 | Inter |
| `t-small` | secondary / meta | 14 | Inter |
| `t-caption` | dates / fine print | 12 | Inter |
| `t-label` | uppercase tags / stat labels | 11 | (element's own) |
| `t-eyebrow` | the line above a heading | 11 | JetBrains Mono 500 |

- **Three families, wired in two places.** `app/layout.tsx` loads them with `next/font/google` and exposes CSS variables on `<html>`; `@theme inline` in `globals.css` maps those onto `--font-sans` (Inter), `--font-display` (Newsreader) and `--font-mono` (JetBrains Mono). **Tailwind v4 does not read `tailwind.config.js`** — a font only applies if it is mapped in `@theme`. Verify with Chrome's `CSS.getPlatformFontsForNode`, not by eye: a locally installed Inter hid this for months.
- Headings bake in family, weight, tracking and `text-wrap: balance` (display/h1/h2 = serif 500, h3 = Inter 600). `t-lead` / `t-body` / `t-label` set size only — keep the element's own weight / uppercase / color. `t-eyebrow` bakes in everything but colour.
- **Emphasis is `accent-em`, never a gradient.** One phrase per heading may take it: the single accent colour (`--accent-ink`), italic inside a serif heading. Do not reintroduce `bg-clip-text` gradient text.
- **Colour:** one accent (`text-accent-ink` / `accent-em`). Emerald, amber and red are status colours (live / verified, award, error) and are used only where they carry that meaning — not as per-card decoration.
- **Nothing in content goes below `t-label` (11px).** The fixed `NavbarV2` pill is the ONE documented exception (dense chrome with sub-11px text).
- Tailwind `text-xs/sm/base/lg` map 1:1 to `t-caption/small/body/lead`; prefer the `t-*` token in new code. **Never reintroduce arbitrary `text-[..px]` sizes.**

### Surfaces & motion — also in `src/app/globals.css`
- **Elevation is tokens, not one-off shadows:** `--shadow-raised`, `--shadow-floating` and `--edge-highlight` differ per theme (depth is shadow on light, a lit top edge on dark). `.glass-card` uses them. Do not add new arbitrary `shadow-[…]` values for cards.
- **`card-hover`** for any card that is or contains a link: 2px lift + border and shadow step. Never `hover:scale-*` on a container that holds text (it blurs the text mid-transition).
- **`media-frame`** around every photo, screenshot or video: clips to the radius and draws an inset hairline so the image edge reads in both themes.
- **Motion:** `--ease-out` and `--dur-fast / --dur-base / --dur-slow` only. Buttons, links and chips take `ui-transition`; anything else names its transitioning properties (`transition-[color,border-color]`). Never `transition-all`. The lift in `card-hover` and every Framer Motion animation respect `prefers-reduced-motion` (`MotionConfig reducedMotion="user"` plus the global kill switch).
- Scroll reveals reuse `AnimatedSection` (`src/components/experience/AnimatedSection.tsx`); do not hand-roll `whileInView` variants.

### Component versioning
- `src/components/v2/` — current Navbar (`NavbarV2`) and `BentoGridV2` (the experience bento grid)
- `src/components/v3/` — current home page sections: `HeroPortfolio`, `ResumeReelClient`, `FeaturedProjects`, `HomePageSections`
- Never create `v4/` unless explicitly asked — edit in place instead

### SSR / client boundary rules
- Page files (e.g. `app/experience/page.tsx`) should be **Server Components** — no `"use client"` at the page level
- `BentoGridV2` has `ssr: false` (uses `ResizeObserver`, `getBoundingClientRect`) — it must remain client-only, but the underlying career text from `experienceData` must also render in a static `<section>` so ATS crawlers see it
- Interactive children carry their own `"use client"` boundaries; the page shell stays a Server Component
- Use `generateStaticParams` / `async` page functions for SSR — never `useEffect` for content fetching

### Blog pipeline
- Posts are MDX files in `content/blog/`
- Parsed server-side by `src/lib/blog.ts` using `gray-matter` — no client JS required
- Required frontmatter: `title`, `date`, `description`, `tags`, `category` (`"Project Story" | "Whitepaper" | "LinkedIn" | "Tutorial"`), `featured`
- Blog slug = filename without `.mdx`

### API routes
- `/api/contact` — nodemailer SMTP; requires env vars: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_TO`
- `/api/repos` and `/api/badges` — cached at CDN level (1 hr s-maxage); see `next.config.ts`
- `/api/ai-metrics` — reads `ai-metrics.json` from repo root

### Images
- Use `next/image` only — no raw `<img>` tags
- Allowed remote hostnames (in `next.config.ts`): `bilalahamad0.github.io`, `opengraph.githubassets.com`, `raw.githubusercontent.com`, `media.licdn.com`
- Add new external image hostnames to `next.config.ts` `remotePatterns` before using them
- **Responsive variants are generated by `next/image`, not committed.** Files in `public/` are masters; never pre-render `-640w.webp`-style siblings.
- **Quality:** anything a visitor reads or inspects (photos, certificates, badges, diagrams) takes `quality={DETAIL_IMAGE_QUALITY}` from `@/lib/image-quality`. The value must stay listed in `images.qualities` in `next.config.ts` or Next silently coerces it to 75.
- **`sizes` describes the drawn bitmap, not the box.** With `object-cover`, an image wider than its slot is drawn wider than the slot — size for that. A fixed-size image (`width`/`height`, no `fill`) still needs `sizes="<n>px"`, otherwise Next emits only 1x/2x and 3x phones upscale.
- **`width`/`height` must be the file's true ratio** (they reserve the box). For a path only known as a string, read `src/data/image-manifest.json`.
- After adding, replacing or resizing any file under `public/`: `python3 scripts/optimize-images.py manifest` (a unit test fails on a stale manifest).
- `python3 scripts/optimize-images.py audit` measures every raster (read-only); `enhance` fixes soft / low-contrast **photographs only** and keeps the original in `_originals/`. Never sharpen or denoise badges, certificates, logos or illustrations.
- `node scripts/audit-rendered-images.mjs` (after `npm run build`) measures every painted `<img>` at 8 viewport/DPR profiles and exits 1 on stretched, unreserved, wrong-ratio or under-fetched images.

### Retired URLs — single source of truth: `src/lib/retired-urls.ts`
- **Renaming, moving or deleting** a file under `public/`, a page under `src/app/` or a post in `content/blog/` needs an entry: `MOVED_URLS` (308 to its successor; `next.config.ts` reads the list) or `REMOVED_URLS` (stays a 404, on purpose).
- Why: Google re-crawls every URL it has ever discovered, including asset paths it reads out of the inline RSC payload. A bare image rename on 2026-12-23 surfaced as a Search Console "Not found (404)" a week later.
- `src/lib/retired-urls.test.ts` scans git history and fails on any removal in neither list; `tests/e2e/retired-urls.spec.ts` checks each source 308s straight to a 200.
- **Never write another host's path as a bare `/path` in content** (blog MDX, data): it reaches the RSC payload as the string `"/path"`, Google crawls it on this domain and reports a 404. That is what the 2026-12-30 Search Console 404 actually was: `/status` from a table cell in the Gemma post. Write `GET /status`, a full URL, or link it by name. `tests/e2e/crawlable-paths.spec.ts` fails on any payload path that doesn't resolve.

### Analytics
- Google Analytics: call `trackEvent(eventName, params)` from `@/components/analytics/google-analytics`
- Vercel Analytics + Speed Insights are auto-injected in `app/layout.tsx`

## ATS Requirements (Critical)
- All job titles, companies, dates, and bullet points must appear in raw HTML source (not JS-only)
- JSON-LD Person schema on homepage
- JSON-LD BreadcrumbList on all inner pages
- Unique `<title>` and `<meta description>` on every page
- Open Graph tags complete on every page
- `/sitemap.xml` dynamically generated
- `/robots.txt` present and correct

## Tech Constraints
- TypeScript strict mode — no `any` types
- Tailwind only for styling — no inline styles
- Framer Motion for animations — keep existing animation patterns
- `next/image` for all images

## Session Workflow
1. Read this CLAUDE.md fully
2. Read PLAN.md and identify the next incomplete phase
3. Enter Plan Mode — propose approach before writing code
4. Execute after confirmation
5. Run `npm run build` + `npm run lint` from repo root
6. Commit with phase label
7. Mark phase complete in PLAN.md
8. Report summary of what changed

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
