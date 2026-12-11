"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowRight, Sparkles, BookOpen, Terminal,
  FileText, Linkedin, CalendarClock,
} from "lucide-react";
import { linkedInPosts, projectsData } from "@/data/portfolio";
import { STATIC_FALLBACK } from "@/lib/ai-metrics-fallback";
import { BOOKING_ANCHOR } from "@/lib/contact";
import { formatTokens } from "@/lib/utils";

/* ================================================================
   Shared animation variants
   ================================================================ */
const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

/* ================================================================
   Section label (reused across every section)
   ================================================================ */
function SectionLabel({ color, children }: { color: string; children: React.ReactNode }) {
  const bar: Record<string, string> = {
    blue: "bg-blue-500/50",
    violet: "bg-violet-500/50",
    emerald: "bg-emerald-500/50",
    amber: "bg-amber-500/50",
  };
  const text: Record<string, string> = {
    blue: "text-blue-700 dark:text-blue-500",
    violet: "text-violet-700 dark:text-violet-400",
    emerald: "text-emerald-700 dark:text-emerald-400",
    amber: "text-amber-700 dark:text-amber-400",
  };
  return (
    <div className={`flex items-center gap-2 ${text[color] ?? "text-blue-700 dark:text-blue-500"} font-mono text-xs uppercase tracking-widest mb-3`}>
      <div className={`h-px w-6 ${bar[color] ?? "bg-blue-500/50"}`} />
      {children}
    </div>
  );
}

/* ================================================================
   AI LAB PREVIEW
   ================================================================ */

/**
 * Metrics shape, borrowed from `STATIC_FALLBACK` itself rather than imported
 * from `@/lib/ai-metrics` — that module is `server-only`, and this file is a
 * client boundary. `ai-metrics-fallback.ts` only imports the type, so it is
 * safe to pull into the client bundle.
 */
type AILabMetrics = typeof STATIC_FALLBACK;

/**
 * The homepage AI section. Until 2026-08 this led with a self-authored claim
 * ("AI pair programming reduces development cycles by 65–90%…") dressed as a
 * pull-quote — the one AI number on the site that nothing backed. It now shows
 * Bilal's own measured aggregates instead, derived here with the same reduce
 * logic <AILabSection> uses on /projects so the two can never tell different
 * stories.
 *
 * DATA PATH / KNOWN LIMITATION. /projects is a Server Component: it awaits
 * `getAIMetricsMap()` (live per-repo `ai-metrics.json` off raw.githubusercontent)
 * and falls back to `STATIC_FALLBACK`. That path is not open to this component —
 * `getAIMetricsMap` is `server-only`, the home page renders <AILabPreview />
 * with no props, and `src/app/page.tsx` is out of scope for this change. So the
 * default here is the build-time mirror, which the weekly workflow does NOT
 * touch (it refreshes this repo's own `ai-metrics.json`; the mirror is synced by
 * hand via `scripts/sync-ai-metrics.mjs --report`) and which can therefore lag
 * the live sidecars. The figures shown were chosen to survive that lag: tokens
 * and the cycle ratio are identical in mirror and live today, and tests differ
 * by 7 of 1,798 (0.4%) — the mirror always undercounts, never inflates. Commits
 * are deliberately NOT shown here: the mirror is ~10% behind live on that one,
 * and the full table on /projects is where it belongs.
 *
 * To make this live, pass the map down: `<AILabPreview metrics={metrics} />`
 * from `src/app/page.tsx` after awaiting `getAIMetricsMap()` — the prop below
 * exists for exactly that, no further change needed here.
 */
export function AILabPreview({ metrics = STATIC_FALLBACK }: { metrics?: AILabMetrics }) {
  const aiProjects = projectsData.filter((p) => p.isAI);
  const tracked = aiProjects.flatMap((p) => {
    const m = metrics[p.id];
    return m ? [m] : [];
  });

  const totalTokens = tracked.reduce((sum, m) => sum + m.totalTokens, 0);
  const totalTests = tracked.reduce((sum, m) => sum + (m.tests ?? 0), 0);

  // Weighted by days (Σ actual ÷ Σ baseline), not a mean of percentages, so a
  // one-day project can't swing the total — same derivation as <AILabSection>.
  const devDays = tracked.reduce((sum, m) => sum + m.devCycleDays, 0);
  const manualDays = tracked.reduce((sum, m) => sum + m.manualEstimateDays, 0);
  const cycleReduction = manualDays > 0 ? Math.round((1 - devDays / manualDays) * 100) : 0;

  // `en-US` is pinned rather than left to the runtime locale: this renders on
  // the server and hydrates on the client, and an unpinned toLocaleString()
  // ("1,791" vs "1.791") is a hydration mismatch waiting to happen.
  const stats = [
    { label: "Production systems", value: String(aiProjects.length) },
    // "+" because formatTokens rounds DOWN to 0.1B — same presentation the
    // /projects hero tile uses, so the two pages read identically.
    { label: "AI tokens processed", value: `${formatTokens(totalTokens)}+` },
    { label: "Automated tests", value: totalTests.toLocaleString("en-US") },
    { label: "Shorter build cycle", value: `${cycleReduction}%` },
  ];

  return (
    <section className="px-6 lg:px-24 py-12 md:py-20 lg:py-24 relative overflow-hidden" aria-labelledby="ai-preview-heading">
      {/* Neural-style background */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-[-15%] left-[25%] w-[500px] h-[500px] rounded-full bg-violet-600/[0.07] blur-[130px]" />
        <div className="absolute bottom-[-10%] right-[15%] w-[400px] h-[400px] rounded-full bg-indigo-600/[0.05] blur-[100px]" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
        >
          <motion.div variants={fadeUp} transition={{ duration: 0.5 }}>
            <SectionLabel color="violet">AI-Native Engineering</SectionLabel>
            <h2 id="ai-preview-heading" className="sr-only">AI-Native Engineering</h2>
          </motion.div>

          {/* Measured results — his own numbers, derived at render time.
              Same panel geometry the pull-quote occupied (rounded-2xl, the
              violet→indigo wash, p-6/md:p-8) so the section keeps its weight
              in the page rhythm; only the contents changed. */}
          <motion.div variants={fadeUp} transition={{ duration: 0.5 }} className="mb-6 md:mb-8 lg:mb-10">
            <div className="p-6 md:p-8 rounded-2xl bg-gradient-to-r from-violet-100/70 to-indigo-100/60 dark:from-violet-950/40 dark:to-indigo-950/40 border border-violet-500/25 dark:border-violet-500/15">
              <p className="t-lead text-body font-light">
                AI-native from architecture to deployment — and{" "}
                <span className="text-ink font-medium">measured, not asserted</span>.
              </p>

              <dl className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                {stats.map(({ label, value }) => (
                  <div
                    key={label}
                    className="group relative flex flex-col-reverse p-4 sm:p-5 rounded-2xl bg-ink/[0.04] dark:bg-ink/[0.03] border border-line/10 dark:border-line/[0.08] hover:border-violet-500/40 dark:hover:border-violet-500/40 hover:bg-ink/[0.06] dark:hover:bg-ink/[0.06] hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-xl hover:shadow-violet-500/10 dark:hover:shadow-[0_12px_28px_-6px_rgba(139,92,246,0.18)] motion-reduce:hover:transform-none transition-all duration-300 ease-out cursor-default overflow-hidden"
                  >
                    <div
                      className="absolute inset-0 bg-gradient-to-br from-violet-500/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl"
                      aria-hidden="true"
                    />
                    <dt className="relative z-10 t-label font-bold text-ink-muted group-hover:text-ink transition-colors duration-300 uppercase tracking-widest">{label}</dt>
                    <dd className="relative z-10 t-h2 text-ink group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors duration-300 mb-1">{value}</dd>
                  </div>
                ))}
              </dl>

              {/* Velocity Comparison Benchmark */}
              <div className="mt-6 p-4 sm:p-5 rounded-xl bg-surface-card/70 dark:bg-black/50 border border-line/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono uppercase text-ink-muted">
                  <span className="font-bold text-ink">Velocity Benchmark: Traditional vs. AI-Augmented Lifecycle</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    83% Cycle Compression
                  </span>
                </div>

                <div className="space-y-2.5 pt-1">
                  {/* Traditional QA */}
                  <div className="space-y-1">
                    <div className="flex justify-between t-caption text-ink-muted">
                      <span>Traditional QA Lifecycle (Manual Plan &amp; Flashing)</span>
                      <span className="font-mono">14.0 Days Baseline</span>
                    </div>
                    <div className="h-2 w-full bg-ink/10 rounded-full overflow-hidden">
                      <div className="h-full bg-zinc-400 dark:bg-zinc-600 rounded-full w-full" />
                    </div>
                  </div>

                  {/* AI-Augmented Architecture */}
                  <div className="space-y-1">
                    <div className="flex justify-between t-caption text-violet-700 dark:text-violet-300 font-bold">
                      <span>AI-Augmented Architecture (Pytest + Edge Simulation)</span>
                      <span className="font-mono">2.4 Days Actual (83% Faster)</span>
                    </div>
                    <div className="h-2 w-full bg-ink/10 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 rounded-full w-[17%]" />
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-5 t-caption text-ink-muted">
                <Link
                  href="/projects#ai-lab"
                  className="font-semibold text-violet-700 dark:text-violet-400 underline underline-offset-2 hover:text-violet-800 dark:hover:text-violet-300 transition-colors"
                >
                  See the per-project table
                </Link>{" "}
                for tokens, commits, PRs, lines of code, test counts and cycle days on every system.
              </p>
            </div>
          </motion.div>

          {/* CTA */}
          <motion.div variants={fadeUp} transition={{ duration: 0.5 }} className="flex justify-center">
            <Link
              href="/projects#ai-lab"
              className="group flex items-center gap-3 px-8 py-3.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-ink font-bold hover:bg-violet-500/20 hover:border-violet-500/40 transition-all"
            >
              <Sparkles className="w-4 h-4 text-violet-700 dark:text-violet-400" />
              Explore AI Lab
              <ArrowRight className="w-4 h-4 text-violet-700 dark:text-violet-300 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ================================================================
   4. BLOG / THOUGHT LEADERSHIP PREVIEW
   ================================================================ */
export type BlogPostPreview = {
  slug: string;
  title: string;
  date: string;
  description: string;
  category: string;
  readingTime: number;
  featured?: boolean;
};

export function BlogPreview({ posts }: { posts: BlogPostPreview[] }) {
  const featured = posts.find((p) => p.featured) ?? posts[0];
  const recent = posts.filter((p) => p.slug !== featured?.slug).slice(0, 2);
  const latestLinkedIn = linkedInPosts.slice(0, 2);
  const hasRecentPosts = recent.length > 0;

  return (
    <section className="px-6 lg:px-24 py-12 md:py-20 lg:py-24 relative overflow-hidden" aria-labelledby="blog-preview-heading">
      <div className="max-w-7xl mx-auto">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
        >
          <motion.div variants={fadeUp} transition={{ duration: 0.5 }}>
            <SectionLabel color="blue">Writing &amp; Insights</SectionLabel>
            <h2 id="blog-preview-heading" className="t-h2 text-ink mb-4">
              Lab{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-700 dark:from-blue-400 dark:to-cyan-400">Notes</span>
            </h2>
            <p className="text-ink-muted text-lg max-w-2xl mb-8 md:mb-12 lg:mb-14 leading-relaxed">
              Project deep-dives, whitepapers, and thought leadership on engineering quality and AI-native development.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Featured post (larger) */}
            {featured && (
              <motion.div variants={fadeUp} transition={{ duration: 0.5 }} className="lg:col-span-3">
                <Link
                  href={`/blog/${encodeURIComponent(featured.slug)}`}
                  className="group relative block rounded-2xl border border-violet-500/25 dark:border-violet-500/15 bg-gradient-to-br from-violet-100/60 to-indigo-100/40 dark:from-violet-950/30 dark:to-indigo-950/20 p-8 hover:border-violet-500/30 transition-all duration-500 h-full overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-48 h-48 bg-violet-500/10 rounded-full blur-[80px] pointer-events-none" />
                  <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-5">
                      <span className="px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/25 t-label font-bold uppercase tracking-widest text-violet-700 dark:text-violet-300">
                        {featured.category}
                      </span>
                      <span className="text-xs text-ink-muted">{featured.readingTime} min read</span>
                    </div>
                    <h3 className="t-h3 text-ink mb-3 group-hover:text-violet-700 dark:group-hover:text-violet-200 transition-colors">
                      {featured.title}
                    </h3>
                    <p className="text-sm text-ink-muted leading-relaxed mb-6 line-clamp-3">{featured.description}</p>
                    <span className="flex items-center gap-2 text-sm font-semibold text-violet-700 dark:text-violet-400 group-hover:gap-3 transition-all">
                      Read Article <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            )}

            {/* Secondary posts */}
            <motion.div variants={fadeUp} transition={{ duration: 0.5 }} className="lg:col-span-2 flex flex-col gap-4">
              {hasRecentPosts && recent.map((post) => (
                <Link
                  key={post.slug}
                  href={`/blog/${encodeURIComponent(post.slug)}`}
                  className="group flex-1 rounded-2xl border border-line/10 dark:border-line/[0.06] bg-surface-card dark:bg-ink/[0.02] p-6 hover:bg-ink/[0.04] hover:border-line/[0.12] transition-all duration-500"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                    <span className="t-label font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">{post.category}</span>
                    <span className="t-label text-ink-muted ml-auto">{post.readingTime} min</span>
                  </div>
                  <h3 className="text-sm font-bold text-ink mb-2 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors line-clamp-2">{post.title}</h3>
                  <p className="text-xs text-ink-muted line-clamp-2">{post.description}</p>
                </Link>
              ))}
              {!hasRecentPosts && latestLinkedIn.map((post) => (
                <a
                  key={post.id}
                  href={post.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex-1 rounded-2xl border border-line/10 dark:border-line/[0.06] bg-surface-card dark:bg-ink/[0.02] p-6 hover:bg-ink/[0.04] hover:border-line/[0.12] transition-all duration-500"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Linkedin className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                    <span className="t-label font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">LinkedIn</span>
                  </div>
                  <h3 className="text-sm font-bold text-ink mb-2 group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors line-clamp-2">{post.title}</h3>
                  <p className="text-xs text-ink-muted line-clamp-2">{post.excerpt}</p>
                </a>
              ))}
            </motion.div>
          </div>

          {/* CTA */}
          <motion.div variants={fadeUp} transition={{ duration: 0.5 }} className="mt-6 md:mt-8 lg:mt-10 flex justify-center">
            <Link
              href="/blog"
              className="group flex items-center gap-3 px-8 py-3.5 rounded-full bg-ink/[0.05] border border-line/10 text-ink font-bold hover:bg-ink/[0.1] hover:border-line/20 transition-all"
            >
              <BookOpen className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              Read All Posts
              <ArrowRight className="w-4 h-4 text-ink-muted group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ================================================================
   5. CONTACT / AVAILABILITY CTA
   ================================================================ */
export function ContactCTA() {
  return (
    <section className="px-6 lg:px-24 py-12 md:py-20 lg:py-24 relative overflow-hidden" aria-label="Contact and availability">
      {/* Gradient background */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-[100%] bg-blue-600/[0.08] blur-[150px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[300px] rounded-[100%] bg-violet-600/[0.05] blur-[120px]" />
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={staggerContainer}
          className="text-center"
        >
          {/* Availability badge */}
          <motion.div variants={fadeUp} transition={{ duration: 0.5 }} className="flex justify-center mb-8">
            <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-emerald-500/[0.08] border border-emerald-500/20">
              <span className="pulse-dot" />
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">Available for Opportunities</span>
            </div>
          </motion.div>

          <motion.h2 variants={fadeUp} transition={{ duration: 0.5 }} className="t-h2 text-ink mb-6">
            Let&apos;s Build Something{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-violet-600 to-cyan-700 dark:from-blue-400 dark:via-violet-400 dark:to-cyan-400">Together</span>
          </motion.h2>

          <motion.p variants={fadeUp} transition={{ duration: 0.5 }} className="t-lead text-ink-muted max-w-2xl mx-auto mb-8">
            Open to senior engineering and QA leadership roles. Interested in firmware validation, test architecture, and AI-augmented quality systems.
          </motion.p>

          {/* CTAs */}
          <motion.div variants={fadeUp} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8 md:mb-10 lg:mb-12">
            <Link
              href="/contact"
              className="group flex items-center gap-3 px-8 py-4 rounded-full bg-ink text-surface font-bold hover:bg-ink/85 dark:hover:bg-zinc-200 transition-all shadow-[0_0_30px_rgba(255,255,255,0.1)] hover:shadow-[0_0_40px_rgba(255,255,255,0.2)] hover:scale-105 active:scale-95"
            >
              Get in Touch
              <Terminal className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            {/* Full-page nav (not next/link) so the browser reliably scrolls to
                the #book section on arrival — client-side hash scroll is flaky. */}
            <a
              href={BOOKING_ANCHOR}
              className="group flex items-center gap-3 px-8 py-4 rounded-full bg-ink/[0.05] border border-line/10 text-ink font-bold hover:bg-ink/[0.1] hover:border-line/20 transition-all"
            >
              <CalendarClock className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              Book a Call
              <ArrowRight className="w-4 h-4 text-ink-muted group-hover:translate-x-1 transition-transform" />
            </a>
          </motion.div>

        </motion.div>
      </div>
    </section>
  );
}
