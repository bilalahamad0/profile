import Link from "next/link";
import { ArrowRight, ExternalLink, Activity, Radio, Cpu, Globe } from "lucide-react";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { LazyLoopVideo } from "@/components/media/LazyLoopVideo";
import { AnimatedSection } from "@/components/experience/AnimatedSection";
import { projectsData } from "@/data/portfolio";

const FEATURED_SYSTEM_IDS = ["warn", "adhan", "adhan-ce", "home-stretch"] as const;

const SYSTEM_CONFIGS: Record<
  (typeof FEATURED_SYSTEM_IDS)[number],
  {
    icon: React.ElementType;
    spotlight: string;
    accentText: string;
    categoryBadge: string;
    challenge: string;
  }
> = {
  warn: {
    icon: Activity,
    spotlight: "rgba(59, 130, 246, 0.15)",
    accentText: "text-blue-700 dark:text-blue-400",
    categoryBadge: "Data & Analytics",
    challenge:
      "Autonomous data ingestion architecture that scrapes, normalizes, and validates state WARN filings across 46 states and DC twice daily with zero human intervention using ETag caching and MD5 verification.",
  },
  adhan: {
    icon: Cpu,
    spotlight: "rgba(16, 185, 129, 0.15)",
    accentText: "text-emerald-700 dark:text-emerald-400",
    categoryBadge: "IoT & Automation",
    challenge:
      "Embedded daemon running on a Raspberry Pi that orchestrates a Sony Android TV over ADB for zero-touch audio broadcasting, managing device power states, HDMI audio routing, and NTP clock drift.",
  },
  "adhan-ce": {
    icon: Radio,
    spotlight: "rgba(139, 92, 246, 0.15)",
    accentText: "text-violet-700 dark:text-violet-400",
    categoryBadge: "WebExtensions",
    challenge:
      "Cross-browser WebExtension that synchronizes media state across all open browser tabs, automatically pausing audio and video streams at prayer times with state recovery across Chromium, Gecko, and Edge engines.",
  },
  "home-stretch": {
    icon: Globe,
    spotlight: "rgba(20, 184, 166, 0.15)",
    accentText: "text-emerald-700 dark:text-emerald-400",
    categoryBadge: "3D Media & PWA",
    challenge:
      "Procedural 3D video factory (MakeHuman/MPFB, Three.js, Metal-accelerated Chromium, and Kokoro/Piper/Azure TTS) generating 480 videos across 8 tracks, paired with a 9-language frosted-glass PWA and Cloudflare Pages HTTP 206 Edge Functions.",
  },
};

export function CuratedSystemsSection() {
  const systems = FEATURED_SYSTEM_IDS.map((id) => {
    const project = projectsData.find((p) => p.id === id);
    const config = SYSTEM_CONFIGS[id];
    return {
      project: project!,
      config,
    };
  });

  return (
    <section
      className="px-6 lg:px-24 py-12 md:py-20 lg:py-24 relative overflow-hidden"
      id="curated-systems"
      aria-labelledby="curated-systems-heading"
    >
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Section Header */}
        <AnimatedSection className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex items-center gap-2 t-eyebrow text-accent-ink">
              <div className="h-px w-6 bg-accent-ink/50" />
              Applied Engineering
            </div>
            <h2 id="curated-systems-heading" className="t-h2 text-ink">
              Selected Systems &amp;{" "}
              <span className="accent-em">
                Frontiers
              </span>
            </h2>
            <p className="t-lead text-ink-muted">
              A high-level view of production systems engineered outside the enterprise—combining
              physical computing, automated ingestion, browser runtime architectures, and 3D procedural web apps.
            </p>
          </div>

          <Link
            href="/projects"
            className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-ink/5 border border-line/10 t-small text-ink hover:bg-ink/10 hover:border-line/25 active:translate-y-px ui-transition shrink-0 self-start md:self-auto"
          >
            <span>Explore All Projects &amp; Live Demos</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
          </Link>
        </AnimatedSection>

        {/* 2x2 Grid with Video Thumbnails */}
        <AnimatedSection delay={0.08} className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {systems.map(({ project, config }) => {
            const Icon = config.icon;
            const hasVideoThumb = Boolean(project.thumbnail?.endsWith(".mp4"));
            const poster = (project as { thumbnailPoster?: string }).thumbnailPoster;

            return (
              <SpotlightCard
                key={project.id}
                spotlightColor={config.spotlight}
                className="group rounded-3xl card-hover"
              >
                <div>
                  {/* Video Thumbnail Preview. 16:9 from the card's own width
                      rather than a fixed 176/192px, so every card crops its
                      footage identically at every breakpoint. The picture ends
                      on a hairline: it used to dissolve into the card through
                      a full-height gradient, which read as depth on the two
                      dark renders and as grey mud on the light screenshot. It
                      is also shown at full strength — it was dimmed to 80%
                      until hovered. */}
                  {hasVideoThumb && project.thumbnail ? (
                    <div className="relative aspect-video w-full overflow-hidden border-b border-line/10 bg-ink/[0.04]">
                      <LazyLoopVideo
                        src={project.thumbnail}
                        poster={poster}
                        className="h-full w-full object-cover object-center transition-[scale] duration-700 ease-(--ease-out) motion-safe:group-hover:scale-[1.03]"
                      />

                      {/* Category Badge overlay */}
                      <div className="absolute top-3 left-3 z-10">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 t-label font-mono uppercase text-white/90">
                          {config.categoryBadge}
                        </span>
                      </div>
                    </div>
                  ) : null}

                  {/* Card Content */}
                  <div className="p-7 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-2xl bg-ink/[0.04] dark:bg-ink/[0.03] border border-line/10 w-fit">
                        <Icon className={`w-5 h-5 ${config.accentText}`} aria-hidden="true" />
                      </div>
                      <Link
                        href={`/projects#${project.id}`}
                        className="inline-flex items-center gap-1 t-eyebrow text-ink-muted hover:text-ink ui-transition"
                      >
                        <span>Deep Dive</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </Link>
                    </div>

                    <div>
                      {/* Exact matching project name from projects page */}
                      <h3 className="t-h3 text-ink">
                        {project.name}
                      </h3>
                      {/* Neutral: the card's hue lives in its icon alone. */}
                      <p className="t-caption font-mono text-ink-muted mt-1.5">
                        {project.tagline}
                      </p>
                    </div>

                    <p className="t-body text-ink-muted">
                      {config.challenge}
                    </p>
                  </div>
                </div>

                {/* Footer: stack on one row, the link on the next. `mt-auto`
                    pins it to the bottom of the card, and because the link no
                    longer shares a row with the tags — where it forced two of
                    the three cards to wrap them — the three footers are the
                    same height and their dividers line up. */}
                <div className="mt-auto flex flex-col gap-4 border-t border-line/10 p-7 pt-5">
                  <div className="flex flex-wrap gap-1.5">
                    {project.tech.slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="t-label font-mono px-2.5 py-0.5 rounded-md bg-ink/[0.04] border border-line/10 text-ink-muted"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <Link
                    href={`/projects#${project.id}`}
                    className="group/link self-start whitespace-nowrap t-small font-medium text-accent-ink inline-flex items-center gap-1.5"
                  >
                    <span className="underline-offset-4 group-hover/link:underline">View System</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-(--dur-base) ease-(--ease-out) group-hover/link:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </div>
              </SpotlightCard>
            );
          })}
        </AnimatedSection>
      </div>
    </section>
  );
}
