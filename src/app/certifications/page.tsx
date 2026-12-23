import React from "react";
import Image from "next/image";
import { DETAIL_IMAGE_QUALITY } from "@/lib/image-quality";
import { Award } from "lucide-react";
import { cn } from "@/lib/utils";
import { CredentialLedger } from "@/components/certifications/CredentialLedger";
import { ALL_SECTIONS, CERT_STATS, COURSEWORK_GROUPS, FEATURED_BADGES } from "./data";

// Server Component by design: the hero, stats, and jump pills are static
// SEO-critical HTML; all interactivity lives in <CredentialLedger />.
// Every credential and course title is server-rendered whether its row is
// expanded or not (ATS requirement).

const STATS = [
  { value: String(CERT_STATS.credentials), label: "Credentials" },
  { value: String(CERT_STATS.courseCertificates), label: "Course Certificates" },
  { value: String(CERT_STATS.specializations), label: "Google Specializations" },
  { value: CERT_STATS.yearsSpan, label: "Learning Span" },
] as const;

export default function CertificationsPage() {
  return (
    <div className="min-h-screen bg-surface aurora-gradient relative overflow-x-hidden">
      <div className="bg-noise" aria-hidden="true" />

      {/* Scroll to Top helper for SmoothScroll compatibility */}
      <div id="top" />

      {/* Header Section */}
      <section className="relative mx-auto max-w-7xl px-6 pt-24 pb-8 md:pt-32 md:pb-10 lg:pt-40">
        <div className="flex flex-col items-center space-y-6 text-center">
          <div className="glass inline-flex items-center gap-2 rounded-full border border-line/10 px-4 py-2 shadow-xl">
            <Award className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <span className="t-caption font-bold uppercase tracking-[0.2em] text-ink/70">Professional Credentials</span>
          </div>

          <h1 className="t-h1 text-ink">
            Knowledge <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 dark:from-blue-400 dark:via-purple-400 dark:to-indigo-400 bg-clip-text text-transparent">Album.</span>
          </h1>

          <p className="t-lead max-w-2xl text-ink-muted">
            A curated collection of my professional certifications, specialized training,
            and continuous education in QA, Development, and Artificial Intelligence.
          </p>
        </div>

        {/* Featured Badges Showcase Row */}
        <nav
          aria-label="Featured credential badges"
          data-testid="featured-badges-row"
          className="mx-auto mt-8 grid w-full max-w-4xl grid-cols-4 items-start justify-items-center gap-2 sm:gap-6 md:gap-8"
        >
          {FEATURED_BADGES.map((badge) => (
            <a
              key={badge.id}
              href={`#${badge.slug}`}
              title={`${badge.title} — ${badge.issuer}`}
              aria-label={`Jump to ${badge.title} credential card`}
              className="group flex w-full flex-col items-center gap-1.5 sm:gap-2 p-1 sm:p-2 rounded-2xl transition-transform duration-300 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
            >
              <div className="relative h-14 w-14 sm:h-20 sm:w-20 md:h-22 md:w-22 shrink-0 transition-transform duration-300 group-hover:scale-110">
                <span
                  aria-hidden
                  className={cn(
                    "absolute -inset-1 rounded-full opacity-60 blur-md transition-opacity duration-300 group-hover:opacity-100",
                    badge.halo
                  )}
                />
                <Image
                  src={badge.image}
                  alt={`${badge.title} badge`}
                  fill
                  sizes="(max-width: 640px) 56px, (max-width: 768px) 80px, 88px"
                  quality={DETAIL_IMAGE_QUALITY}
                  className={cn("relative object-contain", badge.shadow)}
                />
              </div>
              <span className="text-center text-[10px] sm:text-xs font-semibold leading-tight text-ink/75 transition-colors group-hover:text-ink break-words">
                {badge.title}
              </span>
            </a>
          ))}
        </nav>

        {/* At-a-glance stats — computed from the data, never hardcoded.
            flex-col-reverse keeps conforming dt→dd source order while
            rendering the number above its label. */}
        <dl className="glass-card mx-auto mt-8 grid max-w-4xl grid-cols-2 gap-y-4 rounded-2xl border border-line/10 px-2 py-4 md:mt-10 md:flex md:items-stretch md:justify-center md:divide-x md:divide-line/10">
          {STATS.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse px-4 text-center md:px-8">
              {/* The dark theme's 55% ink is too pale on the light card, so the
                  light ground gets 70% — same weight of voice, legible on both. */}
              <dt className="mt-1 t-label font-bold uppercase tracking-wider text-ink/70 dark:text-ink/55">
                {stat.label}
              </dt>
              <dd className="t-h2 text-ink">{stat.value}</dd>
            </div>
          ))}
        </dl>

        {/* Jump pills — one per category group */}
        <nav
          aria-label="Certification categories"
          className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-center gap-2"
        >
          {ALL_SECTIONS.map((group) => {
            const Icon = group.icon;
            const isCoursework = COURSEWORK_GROUPS.some((g) => g.id === group.id);
            return (
              <a
                key={group.id}
                href={`#${group.id}`}
                className="inline-flex items-center gap-2 rounded-full border border-line/10 bg-ink/[0.05] dark:bg-ink/[0.03] px-3.5 py-1.5 sm:px-4 sm:py-2 t-label font-bold uppercase tracking-wider text-ink/70 dark:text-ink/60 transition-colors hover:border-line/25 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-line/40"
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5",
                    isCoursework ? "text-ink/60 dark:text-ink/50" : group.accent.eyebrow
                  )}
                  aria-hidden
                />
                <span>{group.title}</span>
                {!isCoursework && (
                  <span className="text-ink/65 dark:text-ink/50">· {group.credentials.length}</span>
                )}
              </a>
            );
          })}
        </nav>
      </section>

      {/* The Credential Ledger — categorized, collapsible credential rows */}
      <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-10 md:pb-32 md:pt-14 lg:pb-40">
        <CredentialLedger />

        {/* Completed coursework renders inside <CredentialLedger /> (see the
            note there): one open-state store, one set of jump anchors, and the
            same CredentialRow template as every credential above. */}
      </div>
    </div>
  );
}
