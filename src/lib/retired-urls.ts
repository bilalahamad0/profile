/**
 * Every URL this site has served and no longer serves at that address.
 * next.config.ts turns MOVED_URLS into permanent (308) redirects, and
 * retired-urls.test.ts checks both lists against git history.
 *
 * Why it exists: Google keeps re-crawling every URL it has ever discovered,
 * assets included, and it discovers them from more than links. Each page's
 * HTML carries asset paths as plain strings in the inline RSC payload and in
 * next/image `src` attributes. Renaming one image and deleting two on
 * 2026-12-23 surfaced a week later as a new "Not found (404)" in Search
 * Console, although no page linked to any of them.
 *
 * The rule: renaming, moving or deleting a file under public/, a page under
 * src/app/ or a post under content/blog/ needs an entry here.
 *  - MOVED_URLS    the content lives on at another URL: redirect to it.
 *  - REMOVED_URLS  gone with no successor: it stays a 404, and the entry
 *                  records that this was deliberate.
 * The unit test fails on any removal in git history that is in neither list.
 *
 * Exact paths only (no `:param` patterns), and no imports: next.config.ts
 * loads this file through Next's config transpiler, which has no `@/` alias.
 */

export type MovedUrl = {
  readonly source: string;
  readonly destination: string;
};

export const MOVED_URLS: readonly MovedUrl[] = [
  // 2026-12-23 (#373): io/google-2022.png held JPEG data and was renamed to
  // .jpg. The two "logos" were browser screenshots, replaced by real issuer
  // marks: ISTQB now uses its CTFL badge, and LinkedIn Learning rows draw the
  // lucide glyph inline (IssuerMark). logos/linkedin.svg is that same glyph as
  // a file, so the old URL has a real successor.
  { source: "/io/google-2022.png", destination: "/io/google-2022.jpg" },
  { source: "/logos/istqb.png", destination: "/badges/ISTQB-CTFL-badge.png" },
  { source: "/logos/linkedin.png", destination: "/logos/linkedin.svg" },

  // 2026-09-15 (#287): Claude Academy badges replaced by the official seal art.
  { source: "/badges/claude-academy/ai-capabilities-and-limitations.webp", destination: "/badges/claude-academy/ai-capabilities-and-limitations-seal.webp" },
  { source: "/badges/claude-academy/ai-fluency-for-builders.webp", destination: "/badges/claude-academy/ai-fluency-for-builders-seal.webp" },
  { source: "/badges/claude-academy/ai-fluency-for-creative-work.webp", destination: "/badges/claude-academy/ai-fluency-for-creative-work-seal.webp" },
  { source: "/badges/claude-academy/ai-fluency-framework-foundations.webp", destination: "/badges/claude-academy/ai-fluency-framework-foundations-seal.webp" },
  { source: "/badges/claude-academy/building-effective-human-agent-teams.webp", destination: "/badges/claude-academy/building-effective-human-agent-teams-seal.webp" },
  { source: "/badges/claude-academy/claude-101.webp", destination: "/badges/claude-academy/claude-101-seal.webp" },
  { source: "/badges/claude-academy/claude-code-101.webp", destination: "/badges/claude-academy/claude-code-101-seal.webp" },
  { source: "/badges/claude-academy/claude-code-in-action.webp", destination: "/badges/claude-academy/claude-code-in-action-seal.webp" },
  { source: "/badges/claude-academy/claude-platform-101.webp", destination: "/badges/claude-academy/claude-platform-101-seal.webp" },
  { source: "/badges/claude-academy/introduction-to-claude-cowork.webp", destination: "/badges/claude-academy/introduction-to-claude-cowork-seal.webp" },

  // 2026-08-29: the AI Lab page was merged into /projects. /ai was indexed and
  // shared externally. The destination is DELIBERATELY bare: a fragment on it
  // would replace the incoming one, while with none browsers carry the original
  // over, so an old `/ai#adhan-ce` link lands on `/projects#adhan-ce`, that
  // project's card. Internal links point straight at /projects.
  { source: "/ai", destination: "/projects" },

  // 2026-08-28 (#231, #232): Google I/O badges re-encoded from SVG to WebP;
  // the Adhan Caster demo GIF became an MP4.
  { source: "/io/badge_2024.svg", destination: "/io/badge_2024.webp" },
  { source: "/io/badge_2025.svg", destination: "/io/badge_2025.webp" },
  { source: "/io/badge_2026.svg", destination: "/io/badge_2026.webp" },
  { source: "/images/adhan-ce-demo.gif", destination: "/images/adhan-ce-demo.mp4" },

  // 2026-05-05: the Adhan Caster story (post and thumbnail) was renamed to
  // Media Caster, and the resume PDF moved to the site root.
  { source: "/blog/adhan-caster-story", destination: "/blog/media-caster-story" },
  { source: "/blog-thumbs/adhan-iot.png", destination: "/blog-thumbs/media-caster.png" },
  { source: "/docs/Bilal_Ahamad_Resume.pdf", destination: "/Bilal_Ahamad_Resume.pdf" },

  // 2026-04-02: the /v2 preview became the home page.
  { source: "/v2", destination: "/" },

  // 2025-11-24: the first site's Skills, Education and Testimonials pages. All
  // three now live on /experience (ExperienceRightColumn).
  { source: "/skills", destination: "/experience" },
  { source: "/education", destination: "/experience" },
  { source: "/testimonials", destination: "/experience" },
];

export const REMOVED_URLS: readonly string[] = [
  // 2026-06-02 (#149): reverted a day after launch. It lives on as
  // docs/architecture.html in the repo, which the site does not serve.
  "/architecture",
  // 2026-09-11 (#270): thumbnails of two credentials that were retired.
  "/certificates/nano_tips_overthinking_thumb.jpg",
  "/certificates/python_generators_thumb.jpg",
];
