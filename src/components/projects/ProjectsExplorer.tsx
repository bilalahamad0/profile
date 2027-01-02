"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  Github, ExternalLink, Sparkles, Star, GitFork,
  Filter, BookOpen, Zap, ChevronUp, Network, MapPin, Users,
} from "lucide-react";
import { projectsData, type ProjectCategory, type AppListing } from "@/data/portfolio";
import { DashboardFacade } from "@/components/projects/DashboardFacade";
import { AIBuildBreakdown } from "@/components/projects/AIBuildBreakdown";
import { LazyLoopVideo } from "@/components/media/LazyLoopVideo";
import type { AIMetrics } from "@/lib/ai-metrics";
import type { ProjectUserStats, StoreUserMetric } from "@/lib/project-users";

const CATEGORIES: ProjectCategory[] = ["All", "IoT & Automation", "Data & Analytics", "AI-Powered", "Web & DevOps"];

type RepoData = { stars: number; forks: number };

function formatProjectUserBadge(stats?: ProjectUserStats): { text: string; title: string } | null {
  if (!stats || stats.status !== "live") return null;

  if (stats.projectId === "warn") {
    const parts: string[] = [];
    if (typeof stats.totalUsers === "number") {
      parts.push(`${stats.totalUsers.toLocaleString()} ${stats.primaryLabel}`);
    }
    if (typeof stats.secondaryCount === "number" && stats.secondaryCount > 0 && stats.secondaryLabel) {
      parts.push(`${stats.secondaryCount.toLocaleString()} ${stats.secondaryLabel}`);
    }
    if (parts.length === 0) return null;
    return {
      text: parts.join(" · "),
      title: `Live WARN dashboard counter (${parts.join(", ")})`,
    };
  }

  if (stats.projectId === "adhan-ce") {
    if (typeof stats.activeUsers !== "number") return null;
    const breakdown = Object.values(stats.stores ?? {})
      .filter((s): s is StoreUserMetric => Boolean(s))
      .map((s) => `${s.browser}: ${s.users.toLocaleString()} ${s.unitLabel}`)
      .join(" · ");
    return {
      text: `${stats.activeUsers.toLocaleString()} ${stats.primaryLabel}`,
      title: breakdown ? `Live across stores — ${breakdown}` : "Live active users across extension stores",
    };
  }

  if (stats.projectId === "home-stretch") {
    const parts: string[] = [];
    if (typeof stats.totalUsers === "number") {
      parts.push(`${stats.totalUsers.toLocaleString()} ${stats.primaryLabel}`);
    }
    if (typeof stats.activeUsers === "number" && stats.secondaryLabel) {
      parts.push(`${stats.activeUsers.toLocaleString()} ${stats.secondaryLabel}`);
    }
    if (parts.length === 0) return null;
    return {
      text: parts.join(" · "),
      title: `Live Google Analytics 4 metrics (${parts.join(", ")})`,
    };
  }

  return null;
}

function AIContributionBar({ pct, color }: { pct: number; color: string }) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setWidth(pct), 400);
    return () => clearTimeout(timer);
  }, [pct]);

  const colorMap: Record<string, string> = {
    blue:    "bg-blue-500",
    emerald: "bg-emerald-500",
    pink:    "bg-pink-500",
    violet:  "bg-violet-500",
  };

  return (
    <div className="mt-4" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`AI contribution: ${pct}%`}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-bold uppercase tracking-widest text-ink-muted">AI Contribution</span>
        <span className="text-xs font-bold text-ink-muted">{pct}%</span>
      </div>
      {/* Meter track: 5% ink is invisible on the white card, so the light base
          is 10%; dark keeps the original 5% (ink === white there). */}
      <div className="h-1.5 w-full rounded-full bg-ink/10 dark:bg-ink/5">
        <div
          className={`h-full rounded-full transition-[width] duration-1000 ease-out ${colorMap[color] ?? "bg-blue-500"}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

/**
 * The interactive half of /projects: header, filter bar and the animated card
 * grid. Split out of `app/projects/page.tsx` when the AI Lab page was merged in,
 * so the page itself can be a Server Component that awaits `getAIMetricsMap()`
 * and hands the result down as `metrics` (per-project AI build data, keyed by
 * project id). Everything here still prerenders to static HTML.
 */
export function ProjectsExplorer({
  metrics,
  userStats = {},
}: {
  metrics: Record<string, AIMetrics>;
  userStats?: Record<string, ProjectUserStats>;
}) {
  const [active, setActive] = useState<ProjectCategory>("All");
  const [repos, setRepos] = useState<Record<string, RepoData>>({});
  const [liveUserStats, setLiveUserStats] = useState<Record<string, ProjectUserStats>>(userStats);
  const [failedPreviews, setFailedPreviews] = useState<Record<string, boolean>>({});
  const [videoLightbox, setVideoLightbox] = useState<string | null>(null);
  const [pendingHash, setPendingHash] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const playId = searchParams.get("play");
      if (playId) {
        const projectToPlay = projectsData.find(p => p.id === playId);
        if (projectToPlay && (projectToPlay as any).previewType === "youtube") {
          // Add a small delay to allow the page scroll to finish before opening modal
          setTimeout(() => {
            setVideoLightbox((projectToPlay as any).previewSrc);
          }, 500);
          // Clean up the URL
          window.history.replaceState({}, "", `/projects#${playId}`);
        }
      }
    }
  }, []);

  useEffect(() => {
    if (videoLightbox) {
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    } else {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [videoLightbox]);

  useEffect(() => {
    fetch("/api/repos")
      .then((r) => r.json())
      .then((data: Array<{ name: string; stargazers_count: number; forks_count: number }>) => {
        const map: Record<string, RepoData> = {};
        data.forEach((r) => {
          map[r.name] = { stars: r.stargazers_count, forks: r.forks_count };
        });
        setRepos(map);
      })
      .catch(() => {});

    fetch("/api/project-users")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: Record<string, ProjectUserStats> | null) => {
        if (!data || typeof data !== "object") return;
        setLiveUserStats((prev) => {
          const next = { ...prev };
          for (const [id, entry] of Object.entries(data)) {
            if (entry && entry.status === "live") next[id] = entry;
          }
          return next;
        });
      })
      .catch(() => {});
  }, []);

  // Deep links land here from three places: the AI metrics table further down
  // this page, the `/ai` -> `/projects` redirect (browsers carry the original
  // fragment across, so `/ai#adhan-ce` becomes `/projects#adhan-ce`), the
  // vanity redirects (`/warn` -> `/projects?project=warn`, `/adhan` -> `/projects?project=adhan`),
  // and the published blog posts. `hashchange` is listened to as well as read once,
  // because the metrics table's rows are same-page anchors.
  useEffect(() => {
    const readTarget = () => {
      const hash = typeof window !== "undefined" ? decodeURIComponent(window.location.hash.slice(1)) : "";
      const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const target = hash || params?.get("project") || params?.get("p") || "";
      if (!target) return;
      // The target card may be hidden behind the current category filter —
      // widen back to "All" so the anchor has something to scroll to.
      if (projectsData.some((p) => p.id === target)) setActive("All");
      setPendingHash(target);
    };
    readTarget();
    window.addEventListener("hashchange", readTarget);
    return () => window.removeEventListener("hashchange", readTarget);
  }, []);

  // Runs after the filter change above has been committed, so the element exists.
  useEffect(() => {
    if (!pendingHash) return;
    const raf = requestAnimationFrame(() => {
      document.getElementById(pendingHash)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setPendingHash(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [pendingHash, active]);

  const filtered =
    active === "All" ? projectsData : projectsData.filter((p) => p.category === active);

  const accentBorder: Record<string, string> = {
    blue:    "hover:border-blue-500/30",
    emerald: "hover:border-emerald-500/30",
    pink:    "hover:border-pink-500/30",
    violet:  "hover:border-violet-500/30",
  };

  const repoKey: Record<string, string> = {
    warn:           "warn",
    adhan:          "adhan-api",
    tmo:            "tmo",
    "home-stretch": "home-stretch-workouts",
    "civics-128":   "civics_128_app",
  };

  const dashboardFacadeCopy: Record<string, { label: string; note: string }> = {
    "home-stretch": { label: "Load live app", note: "Live 3D stretching PWA — loads on demand" },
    "civics-128":   { label: "Load live app", note: "Live USCIS 128 Civics PWA — loads on demand" },
  };

  const videoLightboxPortal = videoLightbox && typeof document !== 'undefined'
    ? createPortal(
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 99999,
          backgroundColor: 'rgba(0,0,0,0.95)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)',
          touchAction: 'none',
        }}
        onClick={() => setVideoLightbox(null)}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '1200px',
            height: '90vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'black',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <iframe
            src={`${videoLightbox}?autoplay=1&mute=0`}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="Video Preview"
          />
          <button
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              borderRadius: '50%',
              padding: '8px',
              cursor: 'pointer',
              color: 'rgba(255,255,255,0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10,
            }}
            onClick={() => setVideoLightbox(null)}
          >
            <ChevronUp style={{ width: 24, height: 24, transform: 'rotate(180deg)' }} />
          </button>
        </div>
      </div>,
      document.body
    )
    : null;

  return (
    <>
      {videoLightboxPortal}
      {/* Header */}
      <section className="pt-24 pb-10 md:pt-28 md:pb-12 lg:pt-36 lg:pb-16 px-6 lg:px-24 border-b border-line/10 dark:border-line/5 relative overflow-hidden">
        {/* Decorative glow — held back on the light ground so it does not tint
            the page grey-blue; dark is untouched. */}
        <div className="absolute top-0 right-0 w-[600px] h-[400px] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none opacity-50 dark:opacity-100" aria-hidden="true" />
        <div className="max-w-7xl mx-auto relative">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent-ink/10 border border-accent-ink/25 mb-6">
              <Github className="w-4 h-4 text-accent-ink" aria-hidden="true" />
              <span className="t-eyebrow text-accent-ink">Open Source</span>
            </div>
            <h1 className="t-h1 mb-6">
              Featured{" "}
              <span className="accent-em">
                Projects
              </span>
            </h1>
            <p className="t-lead text-ink-muted max-w-2xl">
              Production-grade systems built at the intersection of automation, data engineering, and
              AI-native development.
            </p>
          </motion.div>

          {/* Stats strip */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 max-w-3xl"
          >
            {[
              { label: "Public Repos",  value: `${projectsData.length}+` },
              { label: "AI-Augmented",  value: `${Math.round(projectsData.reduce((acc, p) => acc + (p.aiContribution || 0), 0) / projectsData.filter(p => p.aiContribution).length)}%` },
              { label: "Languages",     value: "5+" },
              { label: "Deployed Live", value: String(projectsData.filter((p) => Boolean(p.demo)).length) },
            ].map(({ label, value }) => (
              <div
                key={label}
                className="relative p-4 sm:p-5 rounded-2xl glass-card"
              >
                <span className="relative z-10 block t-h2 tabular-nums text-ink mb-1">
                  {value}
                </span>
                <span className="relative z-10 block t-eyebrow text-ink-muted">
                  {label}
                </span>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Top Mask Overlay — hides content behind the filter bar and navbar.
          .mask-top-dark still hard-codes rgb(9 9 11); bg-surface! re-points it at
          the theme ground (identical in dark, correct in light). */}
      <div className="mask-top-dark bg-surface!" aria-hidden="true" />

      {/* The filter bar sticks only for as long as there is a grid to filter.
          This wrapper is its containing block, so it releases at the end of the
          cards instead of riding over the AI Lab section and the CTA below —
          content-driven, no measured heights. */}
      <div>
      {/* Filter bar — backdrop-blur + dynamic sticky offset */}
      <section
        className="filter-bar py-5 px-6 lg:px-24 sticky z-30"
        style={{ top: "var(--navbar-h, 68px)" }}
        aria-label="Filter projects"
      >
        <div className="max-w-7xl mx-auto flex items-center gap-3 flex-wrap">
          <Filter className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActive(cat)}
              aria-pressed={active === cat}
              className={`px-4 py-1.5 rounded-full t-eyebrow ui-transition ${
                active === cat
                  ? "bg-ink text-surface"
                  : "bg-ink/5 text-ink-muted hover:bg-ink/10 hover:text-ink"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Project grid */}
      <section className="py-10 md:py-12 lg:py-16 px-6 lg:px-24">
        <div className="max-w-7xl mx-auto">
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <AnimatePresence mode="popLayout">
              {filtered.map((project) => {
                const rKey = repoKey[project.id] ?? project.id;
                const repoData = repos[rKey];
                const projectMetrics = metrics[project.id];
                const projectUserStats = liveUserStats[project.id];
                const userStatBadge = formatProjectUserBadge(projectUserStats);
                const previewFailed = !!failedPreviews[project.id];
                // Extended sub-group (e.g. California nested under the national US WARN tracker).
                const subDashboards = project.subDashboards ?? [];
                // Marketplace availability (browser extensions published to stores).
                const storeListings = project.storeListings ?? [];
                // External app directory & marketplace listings (e.g. OzLorien Labs).
                const appListings: AppListing[] = ((project as unknown as { appListings?: AppListing[] }).appListings) ?? [];

                return (
                  <motion.article
                    key={project.id}
                    id={project.id}
                    layout
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.25 }}
                    className={`relative rounded-3xl border border-line/10 dark:border-line/5 bg-surface-card dark:bg-ink/[0.02] overflow-hidden group ui-transition scroll-mt-32 ${accentBorder[project.accent]}`}
                  >
                    {/* Gradient bg */}
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${project.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none`}
                      aria-hidden="true"
                    />

                    <div className="relative z-10 p-6 md:p-8 flex flex-col h-full">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-3">
                            {project.isAI && (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/10 border border-violet-500/20">
                                <Sparkles className="w-3 h-3 text-violet-700 fill-violet-700/30 dark:text-violet-400 dark:fill-violet-400/30" aria-hidden="true" />
                                <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">AI-Built</span>
                              </div>
                            )}
                            {appListings.map((listing) => (
                              <a
                                key={listing.url}
                                href={listing.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-xs font-bold text-blue-700 dark:text-blue-300 transition-colors"
                              >
                                <span>Featured on {listing.name}</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            ))}
                            {userStatBadge && (
                              <div
                                title={userStatBadge.title}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums"
                              >
                                <span className="pulse-dot" aria-hidden="true" />
                                <Users className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>{userStatBadge.text}</span>
                              </div>
                            )}
                          </div>
                          <h2 className="t-h3 text-ink">
                            {project.name}
                          </h2>
                          <p className="text-sm text-ink-muted mt-1">{project.tagline}</p>
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-sm text-ink-muted leading-relaxed mb-6">{project.description}</p>

                      {/* Previews (Video & Dashboard Sub-cards) */}
                      {((project as any).previewType !== "none" || (project as any).dashboardSrc) && (
                        <div className="flex flex-col gap-4 mb-6">
                          {/* Video Sub-card */}
                          {(project as any).previewType !== "none" && (
                            <div className={`relative w-full overflow-hidden bg-ink/5 dark:bg-black/40 rounded-2xl border border-line/10 dark:border-line/5 ${
                              (project as any).dashboardSrc ? "h-[200px] sm:h-[250px]" : "h-[250px] sm:h-[300px]"
                            }`}>
                              {!previewFailed && ((project as any).previewType === "youtube" || (project as any).thumbnailType === "video" || project.thumbnail?.endsWith('.mp4')) ? (
                                (project as any).previewType === "youtube" ? (
                                  <div
                                    className="relative w-full h-full cursor-pointer group/vid"
                                    onClick={() => setVideoLightbox((project as any).previewSrc)}
                                  >
                                    <LazyLoopVideo
                                      src={project.thumbnail!}
                                      poster={(project as unknown as { thumbnailPoster?: string }).thumbnailPoster}
                                      className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-surface/40 pointer-events-none" />
                                    {/* Play pill: text-white and border-white/20 are
                                        fixed contrast against the opaque blue fill
                                        it sits on (over video, not the page ground),
                                        so both stay as-is in either theme. */}
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                       <div className="px-6 py-3 rounded-full bg-blue-500/80 backdrop-blur-md border border-white/20 font-black uppercase tracking-widest text-white shadow-xl flex items-center gap-2 motion-safe:group-hover/vid:scale-105 group-hover/vid:bg-blue-500 ui-transition">
                                         <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                                         Play Full Video
                                       </div>
                                    </div>
                                  </div>
                                ) : (
                                  // MP4 thumbnail with no full-length video behind it — loop inline, no lightbox
                                  <div className="relative w-full h-full">
                                    <LazyLoopVideo
                                      src={project.thumbnail!}
                                      poster={(project as unknown as { thumbnailPoster?: string }).thumbnailPoster}
                                      className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-surface/40 pointer-events-none" />
                                  </div>
                                )
                              ) : !previewFailed && (project as any).previewType === "iframe" ? (
                                <DashboardFacade
                                  title={project.name}
                                  label="Load live preview"
                                  note="Interactive site embed — loads on demand"
                                >
                                  <iframe
                                    src={(project as any).previewSrc}
                                    className="w-full h-full border-0 scale-[0.85] origin-top-left"
                                    style={{ width: "117%", height: "117%", pointerEvents: "auto" }}
                                    loading="lazy"
                                    title={`${project.name} live preview`}
                                    sandbox="allow-scripts allow-same-origin"
                                    onError={() => {
                                      setFailedPreviews((prev) => ({ ...prev, [project.id]: true }));
                                    }}
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-surface/40 pointer-events-none" />
                                </DashboardFacade>
                              ) : !previewFailed ? (
                                <>
                                  <img
                                    src={(project as any).previewSrc}
                                    alt={(project as any).thumbnailAlt ?? `${project.name} preview`}
                                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                                    loading="lazy"
                                    onError={() => {
                                      setFailedPreviews((prev) => ({ ...prev, [project.id]: true }));
                                    }}
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-surface/40 pointer-events-none" />
                                </>
                              ) : (
                                /* Media-well placeholder. Same treatment as
                                   DashboardFacade: an ink wash on the light
                                   ground, the original zinc-900 ramp in dark,
                                   so the label reads on both (14.7:1 / 14.0:1). */
                                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-ink/[0.07] via-ink/[0.05] to-ink/[0.03] dark:from-zinc-900 dark:via-zinc-900/90 dark:to-zinc-800">
                                  <div className="text-center px-4">
                                    <p className="text-sm font-bold text-ink dark:text-zinc-200">{project.name}</p>
                                    <p className="text-xs text-ink-muted mt-1">Preview unavailable - open repo for details</p>
                                  </div>
                                </div>
                              )}
                              
                              {project.demo && !(project as any).dashboardSrc && !previewFailed && (
                                /* text-white stays: it labels a filled emerald
                                   badge floating over the media, not the page. */
                                <a
                                  href={project.demo}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="absolute top-2 right-2 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-700 dark:bg-emerald-600/80 border border-emerald-500/40 text-xs font-bold text-white hover:bg-emerald-500 transition-colors z-10"
                                >
                                  <span className="pulse-dot" aria-hidden="true" />
                                  {project.demoLabel || "Live"}
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          )}

                          {/* Dashboard Sub-card */}
                          {(project as any).dashboardSrc && (
                            <div className={`relative w-full overflow-hidden ${
                              project.id === 'adhan' ? 'bg-transparent' : 'bg-ink/5 dark:bg-black/40'
                            } rounded-2xl border border-line/10 dark:border-line/5 ${
                              (project as any).previewType !== "none" ? "h-[200px] sm:h-[250px]" : "h-[416px] sm:h-[516px]"
                            }`}>
                              {project.id === 'adhan' ? (
                                <DashboardFacade
                                  title={project.name}
                                  label="Load live dashboard"
                                  note="Live Plotly + Firestore dashboard — loads on demand"
                                >
                                  <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
                                    <iframe
                                      src={(project as any).dashboardSrc}
                                      className="border-0 origin-top-left"
                                      style={{
                                        width: '133%',
                                        height: '180%',
                                        transform: 'scale(0.75) translateY(-80px)',
                                        transformOrigin: 'top left',
                                        pointerEvents: 'auto',
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                      }}
                                      loading="lazy"
                                      title={`${project.name} live dashboard`}
                                      sandbox="allow-scripts allow-same-origin"
                                      onError={() => {
                                        setFailedPreviews((prev) => ({ ...prev, [`${project.id}-dash`]: true }));
                                      }}
                                    />
                                  </div>
                                </DashboardFacade>
                              ) : (
                                // `--warn-shift` parks the crop window on the national choropleth of the
                                // US WARN tracker. That dashboard reflows below 640px (taller stat stack
                                // pushes the map down), hence the two measured offsets.
                                <DashboardFacade
                                  title={project.name}
                                  label={dashboardFacadeCopy[project.id]?.label ?? "Load live dashboard"}
                                  note={dashboardFacadeCopy[project.id]?.note ?? "Live Plotly dashboard — loads on demand"}
                                >
                                  <iframe
                                    src={(project as any).dashboardSrc}
                                    className={`w-full h-full border-0 origin-top-left ${
                                      project.id === 'warn' ? '[--warn-shift:-790px] sm:[--warn-shift:-675px]' : 'scale-[0.75] sm:scale-[0.80]'
                                    }`}
                                    style={project.id === 'warn' ? { width: "117%", height: "100%", minHeight: "1200px", pointerEvents: "auto", transform: "scale(0.85) translateY(var(--warn-shift))" } : { width: "133%", height: "133%", pointerEvents: "auto" }}
                                    loading="lazy"
                                    title={`${project.name} live dashboard`}
                                    sandbox="allow-scripts allow-same-origin"
                                    onError={() => {
                                      setFailedPreviews((prev) => ({ ...prev, [`${project.id}-dash`]: true }));
                                    }}
                                  />
                                </DashboardFacade>
                              )}
                              {project.id !== 'adhan' && <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-surface/20 pointer-events-none" />}
                              {project.demo && (
                                /* text-white stays — filled emerald badge over the dashboard. */
                                <a
                                  href={project.demo}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="absolute top-2 right-2 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-700 dark:bg-emerald-600/80 border border-emerald-500/40 text-xs font-bold text-white hover:bg-emerald-500 transition-colors z-10 shadow-lg backdrop-blur-md"
                                >
                                  <span className="pulse-dot" aria-hidden="true" />
                                  {project.demoLabel || "Live Dashboard"}
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Extended sub-group — regional deep-dives nested inside this project */}
                      {subDashboards.length > 0 && (
                        <div className="mb-6 pl-4 border-l-2 border-blue-500/30 flex flex-col gap-2">
                          <span className="t-label font-black uppercase tracking-[0.2em] text-ink-muted">
                            Extended Coverage
                          </span>
                          {subDashboards.map((sub) => (
                            <a
                              key={sub.id}
                              href={sub.href}
                              target="_blank"
                              rel="noreferrer"
                              className="group/sub flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 rounded-2xl border border-line/10 dark:border-line/5 bg-ink/[0.03] px-4 py-3 hover:border-blue-500/30 hover:bg-ink/[0.06] ui-transition"
                            >
                              <span className="min-w-0">
                                <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                                  <MapPin className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                                  {sub.region}
                                </span>
                                <span className="block text-xs text-ink-muted mt-0.5">{sub.tagline}</span>
                              </span>
                              <span className="flex items-center gap-1.5 shrink-0 text-xs font-bold text-blue-700 group-hover/sub:text-blue-800 dark:text-blue-300 dark:group-hover/sub:text-blue-200 transition-colors">
                                <span className="pulse-dot" aria-hidden="true" />
                                {sub.demoLabel}
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </span>
                            </a>
                          ))}
                        </div>
                      )}

                      {/* Marketplace & app showcases */}
                      {appListings.length > 0 && (
                        <div className="mb-6 pl-4 border-l-2 border-blue-500/30 flex flex-col gap-2">
                          <span className="t-label font-black uppercase tracking-[0.2em] text-ink-muted">
                            Featured On
                          </span>
                          <ul role="list" className="flex flex-col gap-2">
                            {appListings.map((listing) => (
                              <li key={listing.url}>
                                <a
                                  href={listing.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  title={`${listing.name} — ${listing.tagline}`}
                                  className="group/app flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 rounded-2xl border border-line/10 dark:border-line/5 bg-ink/[0.03] px-4 py-3 hover:border-blue-500/30 hover:bg-ink/[0.06] ui-transition"
                                >
                                  <span className="min-w-0">
                                    <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                                      <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                                      {listing.name}
                                    </span>
                                    <span className="block text-xs text-ink-muted mt-0.5">{listing.tagline}</span>
                                  </span>
                                  <span className="flex items-center gap-1.5 shrink-0 text-xs font-bold text-blue-700 group-hover/app:text-blue-800 dark:text-blue-300 dark:group-hover/app:text-blue-200 transition-colors">
                                    <span className="pulse-dot" aria-hidden="true" />
                                    {listing.label}
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Marketplace availability — one row per browser store.
                          Twin of the Extended sub-group above: accent rail, t-label
                          caption, stacked rows; emerald to match this card's accent. */}
                      {storeListings.length > 0 && (
                        <div className="mb-6 pl-4 border-l-2 border-emerald-500/30 flex flex-col gap-2">
                          <span className="t-label font-black uppercase tracking-[0.2em] text-ink-muted">
                            Available On
                          </span>
                          <ul role="list" className="flex flex-col gap-2">
                            {storeListings.map((listing) => {
                              if (listing.status === "live") {
                                const liveStore =
                                  projectUserStats?.stores?.[listing.browser as StoreUserMetric["browser"]];
                                const liveVersion = liveStore?.version ?? listing.version;
                                return (
                                  <li key={listing.browser}>
                                    <a
                                      href={listing.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      title={`${listing.listingName} — v${liveVersion} on ${listing.store}`}
                                      className="group/store flex items-center gap-2 rounded-2xl border border-line/10 dark:border-line/5 bg-ink/[0.03] px-3 py-2 hover:border-emerald-500/30 hover:bg-ink/[0.06] ui-transition"
                                    >
                                      <span className="min-w-0 flex-1 truncate t-small font-semibold text-ink underline-offset-2 group-hover/store:underline">
                                        {listing.store}
                                      </span>
                                      {liveStore && (
                                        <span className="shrink-0 whitespace-nowrap t-label font-semibold text-ink-muted tabular-nums">
                                          {liveStore.users.toLocaleString()} {liveStore.unitLabel}
                                        </span>
                                      )}
                                      <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap t-label font-bold text-emerald-700 group-hover/store:text-emerald-800 dark:text-emerald-300 dark:group-hover/store:text-emerald-200 transition-colors">
                                        <span className="pulse-dot" aria-hidden="true" />
                                        Live · v{liveVersion}
                                        {/* Below 375px the arrow costs the store name its last
                                            ~12px and truncates it — measured; drop it there. */}
                                        <ExternalLink className="w-3 h-3 max-[374px]:hidden" aria-hidden="true" />
                                        <span className="sr-only">
                                          {" "}— {listing.listingName}, opens in a new tab
                                        </span>
                                      </span>
                                    </a>
                                  </li>
                                );
                              }
                              return (
                                <li key={listing.browser}>
                                  <div
                                    title={listing.note}
                                    className="flex items-center gap-2 rounded-2xl border border-dashed border-line/15 dark:border-line/10 bg-ink/[0.03] dark:bg-ink/[0.015] px-3 py-2"
                                  >
                                    <span className="min-w-0 flex-1 truncate t-small font-semibold text-ink-muted">
                                      {listing.store}
                                    </span>
                                    <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap t-label font-bold text-amber-700 dark:text-amber-300">
                                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600/80 dark:bg-amber-400/80" aria-hidden="true" />
                                      In review
                                      <span className="sr-only">— {listing.note}</span>
                                    </span>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}

                      {/* Tech tags */}
                      <div className="flex flex-wrap gap-2 mb-6" role="list" aria-label="Technologies used">
                        {project.tech.map((t) => (
                          <span
                            key={t}
                            role="listitem"
                            className="px-2.5 py-1 rounded-lg bg-ink/5 border border-line/10 text-xs font-bold text-ink-muted uppercase tracking-widest"
                          >
                            {t}
                          </span>
                        ))}
                      </div>

                      {/* AI bar — prefers the live sidecar figure so the bar and the
                          AI metrics table below can never disagree on the same page. */}
                      {project.isAI && (
                        <AIContributionBar
                          pct={projectMetrics?.aiContribution ?? project.aiContribution}
                          color={project.accent}
                        />
                      )}

                      {/* AI build detail — the former /ai card for this project */}
                      {project.isAI && projectMetrics && (
                        <AIBuildBreakdown
                          metrics={projectMetrics}
                          accent={project.accent}
                          projectName={project.name}
                        />
                      )}

                      {/* Footer */}
                      <div className="mt-6 pt-6 border-t border-line/10 dark:border-line/5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div className="flex-1 min-w-0 flex items-start gap-4 text-xs text-ink-muted">
                          <span className="flex items-start gap-1.5">
                            <Zap className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                            <span className="leading-relaxed text-left">{project.impact}</span>
                          </span>
                        </div>
                        <div className="flex flex-col items-start gap-1.5 shrink-0">
                          <a
                            href={project.repo}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1.5 py-1 text-xs font-bold text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
                          >
                            <Github className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> GitHub
                          </a>
                          <a
                            href={project.architecture}
                            target="_blank"
                            rel="noreferrer"
                            title="Architecture & system design diagram"
                            className="flex items-center gap-1.5 py-1 text-xs font-bold text-ink-muted hover:text-cyan-700 dark:hover:text-cyan-400 transition-colors whitespace-nowrap"
                          >
                            <Network className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> Architecture
                          </a>
                          {appListings.map((listing) => (
                            <a
                              key={listing.url}
                              href={listing.url}
                              target="_blank"
                              rel="noreferrer"
                              title={`View app listing on ${listing.name}`}
                              className="flex items-center gap-1.5 py-1 text-xs font-bold text-ink-muted hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap"
                            >
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {listing.name}
                            </a>
                          ))}
                          {project.relatedPosts?.map((post) => (
                            <Link
                              key={post.slug}
                              href={`/blog/${post.slug}`}
                              className="flex items-center gap-1.5 py-1 text-xs font-bold text-ink-muted hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap"
                            >
                              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {post.label}
                            </Link>
                          ))}
                          {project.isAI && (
                            <a
                              href="#ai-lab"
                              className="flex items-center gap-1.5 py-1 text-xs font-bold text-ink-muted hover:text-violet-700 dark:hover:text-violet-400 transition-colors whitespace-nowrap"
                            >
                              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> AI Metrics
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>
      </div>
    </>
  );
}
