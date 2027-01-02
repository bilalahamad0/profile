"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { DETAIL_IMAGE_QUALITY } from "@/lib/image-quality";
import Link from "next/link";
import { Linkedin, Clock, ArrowRight, Filter, FileText, Tag } from "lucide-react";
import { LazyLoopVideo } from "@/components/media/LazyLoopVideo";
import type { mdxPosts as MdxPostsType } from "@/app/blog/page";
import type { LinkedInPost } from "@/data/portfolio";

type MdxPost = (typeof MdxPostsType)[number];
type FilterType = "All" | "Engineering" | "Project Story" | "Whitepaper" | "LinkedIn";

/**
 * "All" is the landing view and shows EVERY post — MDX and LinkedIn alike.
 *
 * An earlier revision defaulted to "Engineering", which quietly dropped the six
 * LinkedIn items out of the first screen; the owner reported posts as missing,
 * which is exactly the right reaction to a default that hides content. The
 * Engineering chip is kept as an opt-IN for readers who want only the technical
 * writing, but nothing is hidden unless the reader asks for it.
 */
const FILTERS: FilterType[] = ["All", "Engineering", "Project Story", "Whitepaper", "LinkedIn"];

const categoryColors: Record<string, { text: string; bg: string; border: string }> = {
  "Project Story": { text: "text-blue-700 dark:text-blue-400",   bg: "bg-blue-500/10",   border: "border-blue-500/20"   },
  "Whitepaper":    { text: "text-violet-700 dark:text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20" },
  "LinkedIn":      { text: "text-sky-700 dark:text-sky-400",    bg: "bg-sky-500/10",    border: "border-sky-500/20"    },
  "Tutorial":      { text: "text-emerald-700 dark:text-emerald-400",bg: "bg-emerald-500/10",border: "border-emerald-500/20"},
};

// Still frame for each video thumbnail. The card paints the poster (a few KB)
// and LazyLoopVideo only streams the clip once the card is actually on screen —
// the .mp4 thumbnails sit well below the fold, so eager autoplay downloaded
// hundreds of KB nobody saw.
const thumbnailPosters: Record<string, string> = {
  "/images/adhan-ce-demo.mp4": "/images/adhan-ce-poster.jpg",
};

interface BlogGridProps {
  mdxPosts: MdxPost[];
  linkedInPosts: LinkedInPost[];
}

export function BlogGrid({ mdxPosts, linkedInPosts }: BlogGridProps) {
  const [active, setActive] = useState<FilterType>("All");
  // Cards only fade in after the reader changes the filter. The first render
  // (and the server HTML) starts fully visible. An initial opacity:0 would ship
  // the whole post list hidden until hydration, which is how crawlers that
  // don't run JS would see it.
  const [hasFiltered, setHasFiltered] = useState(false);

  const allItems = [
    ...mdxPosts.map((p) => ({ ...p, type: "mdx" as const, url: undefined as string | undefined })),
    ...linkedInPosts.map((p) => ({
      slug: p.id,
      title: p.title,
      date: p.date,
      description: p.excerpt,
      tags: p.tags,
      category: "LinkedIn" as const,
      readingTime: 2,
      featured: false,
      type: "linkedin" as const,
      url: p.url,
      thumbnail: p.thumbnail,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filtered =
    active === "All"
      ? allItems
      : active === "Engineering"
        ? allItems.filter((i) => i.category !== "LinkedIn")
        : allItems.filter((i) => i.category === active);

  return (
    <>
      {/* Filter Bar — Apple Business frosted segmented pill platter */}
      <section
        className="filter-bar py-4 px-6 lg:px-24 sticky z-30"
        style={{ top: "var(--navbar-h, 68px)" }}
        aria-label="Filter posts"
      >
        <div className="max-w-7xl mx-auto flex items-center gap-3 flex-wrap">
          <div className="glass-platter inline-flex items-center gap-1 rounded-full p-1 overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Filter className="w-3.5 h-3.5 text-ink-muted shrink-0 ml-2.5 mr-1" aria-hidden="true" />
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => {
                  setActive(f);
                  setHasFiltered(true);
                }}
                aria-pressed={active === f}
                className={`px-3.5 py-1.5 rounded-full whitespace-nowrap t-eyebrow ui-transition cursor-pointer ${
                  active === f
                    ? "bg-ink text-surface shadow-(--shadow-raised)"
                    : "text-ink-muted hover:text-ink hover:bg-ink/[0.05]"
                }`}
              >
                {f}
                {f === "LinkedIn" && <span className="ml-1.5 text-sky-700 dark:text-sky-400">↗</span>}
              </button>
            ))}
          </div>
          <span className="ml-auto t-caption text-ink-muted tabular-nums">{filtered.length} posts</span>
        </div>
      </section>

      {/* Post Grid */}
      <section className="py-10 md:py-12 lg:py-16 px-6 lg:px-24">
        <div className="max-w-7xl mx-auto">
          {/* Use a simple CSS grid without motion.div layout — avoids expensive layout recalculations on mobile */}
          <AnimatePresence mode="popLayout">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((post) => {
                const colors = categoryColors[post.category] ?? categoryColors["Project Story"];
                const isLinkedIn = post.type === "linkedin";

                const cardInner = (
                  <motion.div
                    key={post.slug}
                    initial={hasFiltered ? { opacity: 0 } : false}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="group relative rounded-[28px] glass-card card-hover overflow-hidden cursor-pointer h-full flex flex-col"
                  >
                    {/* Top accent line */}
                    <div className={`h-[2px] w-full ${colors.bg}`} />

                    {/* Thumbnail — optical media frame */}
                    {post.thumbnail && (
                      <div className="media-frame relative w-full h-44 border-b border-line/10 bg-black/40">
                        {post.thumbnail.endsWith(".mp4") ? (
                          <LazyLoopVideo
                            src={post.thumbnail}
                            poster={thumbnailPosters[post.thumbnail]}
                            className="w-full h-full object-cover object-center transition-[scale] duration-700 ease-(--ease-out) motion-safe:group-hover:scale-[1.03]"
                          />
                        ) : (
                          <Image
                            src={post.thumbnail}
                            alt={post.title}
                            fill
                            className="object-cover object-center transition-[scale] duration-700 ease-(--ease-out) motion-safe:group-hover:scale-[1.03]"
                            sizes="(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw"
                            quality={DETAIL_IMAGE_QUALITY}
                            loading="lazy"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-surface/70" />
                        {isLinkedIn && (
                          <div className="absolute top-2 right-2 px-2 py-1 rounded-full bg-sky-600/80 border border-sky-500/40 t-eyebrow text-white flex items-center gap-1">
                            <Linkedin className="w-2.5 h-2.5" />
                            LinkedIn
                          </div>
                        )}
                      </div>
                    )}

                    <div className="p-6 flex flex-col flex-grow">
                      {/* Category + Date */}
                      <div className="flex items-center gap-2 mb-4 flex-wrap">
                        <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${colors.bg} border ${colors.border} t-eyebrow ${colors.text}`}>
                          {isLinkedIn ? <Linkedin className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
                          {post.category}
                        </span>
                        {isLinkedIn && (
                          <span className="t-label font-bold text-sky-700 dark:text-sky-500 uppercase tracking-widest">↗ LinkedIn</span>
                        )}
                        <span className="ml-auto t-label text-ink-muted">{post.date}</span>
                      </div>

                      {/* Title */}
                      <h3 className="t-h3 text-ink/90 mb-3 group-hover:text-ink transition-colors">
                        {post.title}
                      </h3>

                      {/* Excerpt */}
                      <p className="text-sm text-ink-muted leading-relaxed mb-4 flex-grow line-clamp-3">
                        {post.description}
                      </p>

                      {/* Tags */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {post.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="flex items-center gap-1 t-label font-semibold text-ink-muted px-2 py-0.5 rounded-md bg-ink/[0.04]">
                            <Tag className="w-2.5 h-2.5" />
                            {String(tag).replace("#", "")}
                          </span>
                        ))}
                      </div>

                      {/* Footer */}
                      <div className="flex items-center justify-between pt-4 border-t border-line/10">
                        <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                          <Clock className="w-3.5 h-3.5" />
                          {post.readingTime} min read
                        </span>
                        <span className={`flex items-center gap-1 text-xs font-bold ${colors.text} group-hover:gap-2 ui-transition`}>
                          {isLinkedIn ? "View on LinkedIn" : "Read Post"}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );

                if (isLinkedIn && post.url) {
                  return (
                    <a key={post.slug} href={post.url} target="_blank" rel="noreferrer" className="block h-full">
                      {cardInner}
                    </a>
                  );
                }
                return (
                  <Link key={post.slug} href={`/blog/${post.slug}`} className="block h-full">
                    {cardInner}
                  </Link>
                );
              })}
            </div>
          </AnimatePresence>
        </div>
      </section>
    </>
  );
}
