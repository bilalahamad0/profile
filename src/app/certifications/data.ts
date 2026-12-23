import type { LucideIcon } from "lucide-react";
import { Award, BookOpen, Bot, GitBranch, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";

// --- TYPES ---

export type GalleryCertificate = {
  id: string;
  title: string;
  issuer: string;
  date: string;
  image: string;
  url: string | null;
  /** The issuer's logo FILE under /public, drawn in the 24px issuer tile. Must
   *  be a square mark unless `logoWordmark` is set — data.test.ts checks the
   *  file's real proportions, because a wide image contained in that square
   *  box shrinks to a smear (two 1920×701 browser screenshots sat here as
   *  "logos" until 2026-12 and painted at 24×9px). Omit it when the issuer is
   *  drawn as a glyph instead: exactly one of `logo` / `issuerGlyph` is set. */
  logo?: string;
  /** The issuer has no logo file in the repo; draw this icon in the tile
   *  instead (see IssuerMark). A key, not a component reference, so the data
   *  stays serialisable across the server/client boundary. LinkedIn Learning
   *  uses the same lucide mark the footer, contact card and blog already use
   *  for LinkedIn. ISTQB® needs no glyph: its own CTFL badge is its `logo`. */
  issuerGlyph?: "linkedin";
  description: string;
  gradient: string;
  /** The issuer is an accreditation BODY and this badge is its official mark,
   *  which is what the blue "Official Badge" chip and the blue collapsed
   *  border claim. Only ISTQB® qualifies, and it is the sole user of
   *  `officialBadge` alongside it. A course-completion badge is a real,
   *  publicly verifiable award but it is not that claim, so it takes the
   *  separate, glow-free `courseBadge` path instead. Until 2026-09-12
   *  CredentialRow derived the chip from `Boolean(officialBadge)` and this
   *  field was read by nothing; the two are now separate because the art and
   *  the claim are. */
  isOfficial?: boolean;
  /** The accreditation body's own seal, rendered in the row header's badge slot
   *  (and at 128px in the expanded body) with the BLUE halo and blue
   *  drop-shadow tuned for it. ISTQB® is its only user, and that treatment is
   *  written out literally at both call sites so it cannot drift. Distinct from
   *  `image`, which is the certificate artifact the thumbnail and lightbox
   *  show, and from `courseBadge`, which is award art without the seal claim. */
  officialBadge?: string;
  /** Square course-completion award art — a Claude Academy decagon — used as
   *  the row's HEADER VISUAL in place of the rectangular thumbnail, and again
   *  at 128px in the expanded body.
   *
   *  Owner decision, 2026-09-12: "use the decagon as the header visual only, no
   *  glow needed for Claude". So this path emits NO halo element, NO
   *  drop-shadow and no coloured bloom of any kind — the art already sits on
   *  its own tinted ground. It is deliberately a SEPARATE field from
   *  `officialBadge` rather than a "no glow" flag on it, so the glowing
   *  accreditation-seal treatment keeps exactly one user and the two cannot
   *  drift into each other. */
  courseBadge?: string;
  /** The issuer's public course page, when the certificate's own verify URL is
   *  a separate document. Rendered as a plain outbound <a> in the expanded
   *  body — it verifies nothing and never routes through openVerifyUrl(). */
  courseUrl?: string;
  /** The issuer mark is a WIDE MONOCHROME WORDMARK rather than a square logo —
   *  `/logos/anthropic.png` is 855×96, i.e. 8.9:1. Two consequences, both keyed
   *  off this one fact:
   *  1. SIZE. Contained in the 24px square box every square mark uses, it
   *     composites to 24×3 CSS px — a grey smudge. It is sized by the logo
   *     tile's WIDTH instead, and the tile widens to suit. Square marks
   *     (ISTQB, Google, Claude) keep their 24px box untouched.
   *  2. COLOUR. It is near-black, and the tile is `bg-ink/5` — a light plate in
   *     light mode, a dark one in dark mode — so it needs `dark:invert` to
   *     survive the dark ground. Same convention `invertLogo` already uses for
   *     the employer logos in portfolio.ts. */
  logoWordmark?: boolean;
  /** Renders the amber "AI Skills" qualifier chip on the collapsed row.
   *
   *  A DATA flag, deliberately. Until 2026-09-13 CredentialRow derived this
   *  from `id.startsWith("ai-")`, which made a deep-link anchor load-bearing
   *  for a visual claim: renaming an id would silently drop the chip, and no
   *  non-`ai-` row could ever earn one. The same flag now also exists on
   *  LearningPathData, so a path can carry the chip on identical terms. Never
   *  infer it from an id prefix, a title match, or which section a row sits in.
   *
   *  Specializations state the same fact through `ribbon`, which is a separate
   *  mechanism (it also renders on the expanded thumbnail) and is untouched. */
  aiSkills?: boolean;
  /** The issuer's own product this course teaches — "Claude Code", "Claude.ai",
   *  "Claude Teams", "Claude Cowork". Rendered as the product chip in the
   *  qualifier run (see CHIP_PRODUCT in CredentialRow).
   *
   *  Set explicitly per row and never derived from the title: "Claude Code 101"
   *  and "Claude Code in Action" happen to name their product, "AI Fluency" and
   *  "Claude 101" (both Claude.ai) do not, and two labels legitimately repeat
   *  across the six rows. A factual label, not a status. */
  product?: string;
  /** Course difficulty / experience level — "Beginner", "Intermediate", or "Advanced"
   *  (Claude Academy courses). Rendered as an uppercase chip ahead of product. */
  level?: "Beginner" | "Intermediate" | "Advanced";
};

export type CredlyBadgeRef = { image: string; credlyUrl: string };

export type SpecializationChild = {
  step: number;
  title: string;
  url: string;
  /** Per-course Credly badge — present on specs whose courses each earn one. */
  badge?: CredlyBadgeRef;
  /** Colored course icon shown in the list layout when there is no per-course badge. */
  icon?: string;
  /** Course earned beyond the core specialization path — rendered set apart with a Bonus tag. */
  bonus?: boolean;
};

export type SpecializationData = {
  id: string;
  headingId: string;
  testId: string;
  titleLines: [string, string]; // line 1 (name), line 2 (journey count)
  issuer: string;
  date: string;
  url: string;
  logo: string;
  description: string;
  totalCourses: number;
  image: string;
  gradient: string;
  childrenLayout: "list" | "badges";
  parentBadge: CredlyBadgeRef;
  /** Radial halo tint behind the parent badge — tuned to contrast its own card
   *  background so the badge always reads as a glowing shield, never flat. */
  badgeHalo: string;
  /** Drop-shadow glow on the parent badge image, matched to the halo tint. */
  badgeShadow: string;
  /** Thumbnail ribbon — defaults to the AI Skills ribbon when omitted. */
  ribbon?: { emoji: string; label: string };
  children: SpecializationChild[];
};

/** A course's public, login-free badge page plus its local art. Mirrors
 *  CredlyBadgeRef but names its platform: these badges live on TWO platforms
 *  and CredlyBadgeRef hardcodes one. */
export type CourseBadge = {
  /** Public badge page. HTTP 200 logged-out, no login wall — verified by curl
   *  2026-09-10/11 for every Google Skills page and both Credly pages. */
  url: string;
  /** What the ARTWORK itself says it is, read off the badge image — never
   *  inferred from where the badge is hosted.
   *
   *  "completion" = an on-demand course's completion badge; the art prints
   *  "COMPLETION BADGE" on Google's 1000x908 portrait template.
   *  "skill"      = a lab-based Google Cloud skill badge; the art prints
   *  "SKILL BADGE · <level>" over the four-colour bar on Google's 1000x666
   *  landscape template.
   *
   *  INDEPENDENT OF `provider`. Three of the four skill badges here are ALSO
   *  issued on Credly and link there; the fourth (27886491, "Use Agent Skills
   *  with Multi-Agent Systems") has no Credly twin and links Google Skills, so
   *  "skill" must never be read as "hosted on Credly" — that conflation is what
   *  made this badge ship announced as a completion badge over skill-badge art.
   *  Google's own Credentials page files both kinds under "Completions". The
   *  kind changes ONLY the sr-only spoken suffix. */
  kind: "completion" | "skill";
  /** WHICH platform's copy `url` points at. Deliberately INDEPENDENT of `kind`:
   *  a skill badge exists on both platforms and this records which copy is
   *  linked. Read twice by CourseBadgesGrid: it picks the pill's label ("Verify
   *  in Credly" on Credly, a bare "Verify" everywhere else) and it is spoken in
   *  the sr-only suffix, which names the platform either way.
   *
   *  NOTHING on the tile prints the DESTINATION page's own title. A `linkTitle`
   *  field once did, on the one badge Credly names differently from the course
   *  ("Prompt Design in Vertex AI Skill Badge"); the owner removed the
   *  parenthetical on 2026-09-11, and the field with it, so the tile shows the
   *  issuer's course name alone. The naming difference is recorded in a comment
   *  at that course instead — see the Prompt Design entry in path 118. */
  provider: "Google Skills" | "Credly" | "Claude Academy";
  /** Local WebP under /public. Google Skills art in /badges/google-skills/,
   *  Credly art flat in /badges/ beside the ledger's other Credly art.
   *  The art is an OPAQUE white rectangular card (lossy VP8, no alpha, ~600px
   *  wide) that prints its own course title and the words "COMPLETION BADGE" /
   *  "SKILL BADGE". That is why the tile frame is `rounded-xl` on an explicit
   *  `bg-white` — a round clip would cut the card's corners — and why no
   *  sentence anywhere on this page has to state what kind of badge it is. */
  image: string;
  /** If false, this course tile displays its thumbnail art and title, but does not carry
   *  an issued public credential/badge and thus does not display the "Verify" tag. */
  isVerifiable?: boolean;
  /** A SECOND public proof of the same completion, on the issuer's previous
   *  platform: the verify.skilljar.com/c/<code> certificate Anthropic Academy
   *  issued before it moved to academy.claude.com. Only the five Claude courses
   *  completed before that move have one. Rendered as a separate neutral
   *  "Certificate" link beside the tile (owner, 2026-11-25: "Keep both") —
   *  `url` stays the tile's primary destination, so the thumbnail and the
   *  Verify pill never change target. Never set on a non-verifiable course. */
  certificateUrl?: string;
};

/** One unit inside a path.
 *
 *  STANDING RULE (owner, 2026-09-11): a "Welcome:" or "Wrap Up:" module is
 *  NEVER a course. Google's path pages list them as activities, but they are
 *  bookends, not coursework, so they are filtered out of this file, out of
 *  `totalCourses`, out of the row chip and out of the badge grid — now and for
 *  any path added later. data.test.ts enforces it.
 *
 *  EVERY LISTED COURSE ON A `coursesLayout: "badges"` PATH CARRIES A BADGE, and
 *  data.test.ts asserts it: a badge-less course would render an empty tile, so
 *  it must fail loudly rather than paint. `badge` stays OPTIONAL only because
 *  the same type describes Stanford's five `coursesLayout: "list"` modules,
 *  which are unbadged by nature and never enter the badge grid. */
export type PathCourse = {
  /** 1-based position in the issuer's own order. */
  step: number;
  title: string;
  badge?: CourseBadge;
  level?: "Beginner" | "Intermediate" | "Advanced";
};

/** A typeset issuer mark. Never a downloaded logo and never a reconstructed
 *  lockup: `wordmark` and `code` stay indexable text, and `tile` is an OPAQUE
 *  fixed hex, so every ratio is identical in both themes. */
export type IssuerTile = {
  /** e.g. "bg-[#8C1515]". White and white/80 sit on it; both clear 4.5:1. */
  tile: string;
  wordmark: string;
  /** Font FAMILY only — never a weight, size, tracking or leading class. The
   *  wordmark renders on `t-h2` in the hero, and t-h2 bakes its own weight and
   *  tracking (globals.css), so a `font-<weight>` here would violate the one
   *  `t-*`-per-element rule. Only Stanford sets it. */
  wordmarkFamily?: "font-serif";
  /** Second line, rendered uppercase: "Skills" / "XEE100". */
  code: string;
};

/** Completed coursework the issuer records at the COURSE level only.
 *
 *  Structurally a peer of SpecializationData so CredentialRow renders it with
 *  the same geometry — and structurally excluded from every aggregation
 *  (see the COURSEWORK contract comment below). Note what this type CANNOT
 *  express: no `image` (there is no such artifact) and no `parentBadge` /
 *  `badgeHalo` / `badgeShadow` (the path earned no path-level badge). That
 *  inability is the honesty mechanism; it is not carried by any sentence on
 *  the page. */
export type LearningPathData = {
  id: string;
  headingId: string;
  testId: string;
  /** [name, unit-count line] — the same shape and slot as a specialization's
   *  ["Google AI Professional", "7-Course Journey"]. */
  titleLines: [string, string];
  issuer: string;
  /** Short form used in the link accessible names. */
  issuerShort: string;
  date: string;
  /** A FOURTH meta segment, appended after titleLines[1]. Set on exactly one
   *  card (data.test.ts): Google Cloud's own “Train for the exam” framing for
   *  path 1951, so the exam-prep fact is present in the COLLAPSED row and not
   *  only inside the panel. Not a disclaimer — Google's own words, positive. */
  metaSuffix?: string;
  /** The issuer's public path / syllabus page. NOT a verification URL, and
   *  never routed through openVerifyUrl()/openBadgeUrl(). */
  url: string;
  /** Visible label of that control: "Path page" | "Course page". */
  urlLabel: "Path page" | "Course page";
  /** Lowercase noun for the hero pill and the issuer-row link. */
  urlNoun: "path" | "course";
  /** Existing /public asset for the panel's issuer row, or absent (→ a neutral
   *  BookOpen glyph). No logo file is ever downloaded to fill it. */
  logo?: string;
  tile: IssuerTile;
  /** The issuer's own words. Exactly three arms are permitted, and the comment
   *  at each use site says which one it is and what was dropped:
   *
   *  1. VERBATIM, or a contiguous trim of the issuer's description — every
   *     Google Skills path except 1951. The only edit allowed is straight → typographic quotes
   *     (" → “ ”, ' → ’), matching the rest of the site's copy; no word,
   *     punctuation mark or order ever changes.
   *  2. A SELECTION of the issuer's own sentences, each one verbatim and
   *     unedited but not adjacent in the source — path 1951 only. Whenever this
   *     arm is used, the use-site comment must name the dropped sentences and
   *     why, because the joined text is a sequence the issuer never wrote.
   *  3. An ATTRIBUTED SUMMARY, where the issuer publishes no quotable single
   *     paragraph — `ce-stanford-xee100` only. Stanford's course page is a
   *     spec sheet (title, faculty list, a bulleted module list), so this arm
   *     writes the connective prose HERE and quotes Stanford inline for the one
   *     claim that is theirs. Every fact in it must be checkable on the linked
   *     page; nothing may be asserted that the issuer does not state.
   *
   *  What is never allowed under any arm: a claim the issuer does not make, a
   *  paraphrase presented as a quotation, or marketing copy written here. */
  description: string;
  /** Optional attributed citation of the issuer's own title for this path when
   *  it differs from the heading. Keeps the official string ATS-searchable as a
   *  CITATION rather than as a claim. */
  officialTitleNote?: string;
  totalCourses: number;
  /** The issuer's noun for a unit — drives the row chip and the counter. */
  unitNoun: "Course" | "Courses" | "Modules";
  gradient: string;
  /** Renders the amber "AI Skills" qualifier chip on the collapsed row — the
   *  same flag, the same chip and the same slot as `GalleryCertificate.aiSkills`
   *  (see the contract there). Set on the six Google Skills AI paths and
   *  deliberately ABSENT from Stanford XEE100, which is an Internet-of-Things
   *  course and would be misdescribed by it. A subject claim, so it is stated
   *  per path rather than inferred from the section a row renders in. */
  aiSkills?: boolean;
  /** Skills ribbon — qualifier chip in row header and ribbon banner in expanded panel. */
  ribbon?: { emoji: string; label: string };
  coursesLayout: "list" | "badges";
  courses: readonly PathCourse[];
};

// --- DATA ---

export const SPECIALIZATIONS: SpecializationData[] = [
  // Reverse chronology — newer / more advanced first.
  {
    id: "spec-google-project-management",
    headingId: "specialization-path-heading-pm",
    testId: "specialization-courses-list-pm",
    titleLines: ["Google Project Management Professional", "7-Course Journey"],
    issuer: "Google · Coursera",
    date: "2026",
    url: "https://www.coursera.org/account/accomplishments/professional-cert/RFCXEHN5D07B",
    logo: "/logos/google.png",
    description:
      "Google's career certificate in project management — a hands-on progression through project foundations, initiation, planning, execution, and Agile delivery, capped by a real-world capstone and a bonus AI-powered job-search course, with each course backed by its own verified credential.",
    totalCourses: 7,
    image: "/certificates/google_project_management_certificate_thumb.jpg",
    gradient: "from-blue-600/25 via-sky-500/15 to-amber-500/25",
    badgeHalo: "bg-amber-300/35",
    badgeShadow: "drop-shadow-[0_8px_30px_rgba(245,158,11,0.55)]",
    ribbon: { emoji: "🎯", label: "PM Skills" },
    childrenLayout: "list",
    parentBadge: {
      image: "/badges/google-project-management-certificate.png",
      credlyUrl:
        "https://www.credly.com/badges/00d274f5-2041-409e-803c-963f299371ab/public_url",
    },
    children: [
      {
        step: 1,
        title: "Foundations of Project Management",
        url: "https://www.coursera.org/account/accomplishments/records/MX7DVBTMZZ82",
        icon: "/logos/gpm/gpm-course-1-foundations.png",
      },
      {
        step: 2,
        title: "Project Initiation: Starting a Successful Project",
        url: "https://www.coursera.org/account/accomplishments/records/EW5OQ1F4S4KO",
        icon: "/logos/gpm/gpm-course-2-initiation.png",
      },
      {
        step: 3,
        title: "Project Planning: Putting It All Together",
        url: "https://www.coursera.org/account/accomplishments/records/I8FI69UC4QQ5",
        icon: "/logos/gpm/gpm-course-3-planning.png",
      },
      {
        step: 4,
        title: "Project Execution: Running the Project",
        url: "https://www.coursera.org/account/accomplishments/records/80FDIULPFE44",
        icon: "/logos/gpm/gpm-course-4-execution.png",
      },
      {
        step: 5,
        title: "Agile Project Management",
        url: "https://www.coursera.org/account/accomplishments/records/MHYXX9OT22C7",
        icon: "/logos/gpm/gpm-course-5-agile.png",
      },
      {
        step: 6,
        title: "Capstone: Applying Project Management in the Real World",
        url: "https://www.coursera.org/account/accomplishments/records/N4W9DXG8Z2DE",
        icon: "/logos/gpm/gpm-course-6-capstone.png",
      },
      {
        step: 7,
        title: "Accelerate Your Job Search with AI",
        url: "https://www.coursera.org/account/accomplishments/records/YB5RHDDOM6IM",
        icon: "/logos/gpm/gpm-course-7-ai-job-search.png",
        bonus: true,
      },
    ],
  },
  {
    id: "spec-google-ai-professional",
    headingId: "specialization-path-heading-professional",
    testId: "specialization-courses-list-professional",
    titleLines: ["Google AI Professional", "7-Course Journey"],
    issuer: "Google · Coursera",
    date: "2026",
    url: "https://www.coursera.org/account/accomplishments/specialization/1B8PEYYE6E6R",
    logo: "/logos/google.png",
    description:
      "Google's applied 7-course professional certificate built around real workplace use cases — a full progression from AI fundamentals through brainstorming, research, communication, content creation, data analysis, and app building, with each course backed by its own verified credential.",
    totalCourses: 7,
    image: "/certificates/google_ai_professional_certificate_thumb.jpg",
    gradient: "from-emerald-600/25 via-teal-500/15 to-cyan-600/25",
    badgeHalo: "bg-sky-400/30",
    badgeShadow: "drop-shadow-[0_8px_30px_rgba(56,189,248,0.55)]",
    ribbon: { emoji: "🌟", label: "AI Skills" },
    childrenLayout: "badges",
    parentBadge: {
      image: "/badges/google-ai-professional-certificate.png",
      credlyUrl:
        "https://www.credly.com/badges/e8f05e71-435e-4a62-85fd-4df4f7c3d3fa/public_url",
    },
    children: [
      {
        step: 1,
        title: "AI Fundamentals",
        url: "https://www.coursera.org/account/accomplishments/verify/M0X9KDJN1WFF",
        badge: {
          image: "/badges/google-ai-fundamentals.png",
          credlyUrl:
            "https://www.credly.com/badges/619780f5-f2e2-4940-b763-7a7cdd030b08/public_url",
        },
      },
      {
        step: 2,
        title: "AI for Brainstorming and Planning",
        url: "https://www.coursera.org/account/accomplishments/verify/Q4I2O6VG28G6",
        badge: {
          image: "/badges/google-ai-for-brainstorming-and-planning.png",
          credlyUrl:
            "https://www.credly.com/badges/da284132-9239-4a87-98fe-01084e9520ff/public_url",
        },
      },
      {
        step: 3,
        title: "AI for Research and Insights",
        url: "https://www.coursera.org/account/accomplishments/verify/H0XC4TW5TNG1",
        badge: {
          image: "/badges/google-ai-for-research-and-insights.png",
          credlyUrl:
            "https://www.credly.com/badges/2ff83a72-160e-4618-a78d-a685ee66b0d1/public_url",
        },
      },
      {
        step: 4,
        title: "AI for Writing and Communicating",
        url: "https://www.coursera.org/account/accomplishments/verify/8P1LT7PMQAWN",
        badge: {
          image: "/badges/google-ai-for-writing-and-communicating.png",
          credlyUrl:
            "https://www.credly.com/badges/45c84b15-6840-4f01-a414-8fcbc95680e1/public_url",
        },
      },
      {
        step: 5,
        title: "AI for Content Creation",
        url: "https://www.coursera.org/account/accomplishments/verify/CU6YQEIJKD8W",
        badge: {
          image: "/badges/google-ai-for-content-creation.png",
          credlyUrl:
            "https://www.credly.com/badges/18e200f5-80d3-45da-aaf1-b496f905786a/public_url",
        },
      },
      {
        step: 6,
        title: "AI for Data Analysis",
        url: "https://www.coursera.org/account/accomplishments/verify/GI0PVSF6FD8M",
        badge: {
          image: "/badges/google-ai-for-data-analysis.png",
          credlyUrl:
            "https://www.credly.com/badges/8ec33633-5436-4ca6-8ce2-dbe95277dc4d/public_url",
        },
      },
      {
        step: 7,
        title: "AI for App Building",
        url: "https://www.coursera.org/account/accomplishments/verify/86O6XPQIM9WM",
        badge: {
          image: "/badges/google-ai-for-app-building.png",
          credlyUrl:
            "https://www.credly.com/badges/01690309-193b-4055-8106-ecf82d5691fd/public_url",
        },
      },
    ],
  },
  {
    id: "spec-google-prompting-essentials",
    headingId: "specialization-path-heading-prompting",
    testId: "specialization-courses-list-prompting",
    titleLines: ["Google Prompting Essentials", "4-Course Journey"],
    issuer: "Google · Coursera",
    date: "2026",
    url: "https://www.coursera.org/account/accomplishments/specialization/4LTXZE4J1Z0Z",
    logo: "/logos/google.png",
    description:
      "Google's focused 4-course specialization on applied prompt engineering — a hands-on progression from writing strong prompts to designing them for everyday work tasks, speeding up data analysis and presentation building, and partnering with AI as a creative or expert collaborator, each course backed by its own verified credential.",
    totalCourses: 4,
    image: "/certificates/google_prompting_essentials_thumb.jpg",
    gradient: "from-amber-500/25 via-yellow-500/15 to-emerald-600/25",
    badgeHalo: "bg-emerald-400/35",
    badgeShadow: "drop-shadow-[0_8px_30px_rgba(16,185,129,0.6)]",
    ribbon: { emoji: "🌟", label: "AI Skills" },
    childrenLayout: "list",
    parentBadge: {
      image: "/badges/google-prompting-essentials.png",
      credlyUrl:
        "https://www.credly.com/badges/1f5fe261-f90d-417b-b158-3f0199237e7b/public_url",
    },
    children: [
      {
        step: 1,
        title: "Start Writing Prompts like a Pro",
        url: "https://www.coursera.org/account/accomplishments/verify/LF3MBR0DKK99",
        badge: {
          image: "/badges/google-prompting-essentials.png",
          credlyUrl:
            "https://www.credly.com/badges/1f5fe261-f90d-417b-b158-3f0199237e7b/public_url",
        },
      },
      {
        step: 2,
        title: "Design Prompts for Everyday Work Tasks",
        url: "https://www.coursera.org/account/accomplishments/verify/ASIU4DXSZSRQ",
        badge: {
          image: "/badges/google-prompting-essentials.png",
          credlyUrl:
            "https://www.credly.com/badges/1f5fe261-f90d-417b-b158-3f0199237e7b/public_url",
        },
      },
      {
        step: 3,
        title: "Speed Up Data Analysis and Presentation Building",
        url: "https://www.coursera.org/account/accomplishments/verify/OR6AU79FC5WN",
        badge: {
          image: "/badges/google-prompting-essentials.png",
          credlyUrl:
            "https://www.credly.com/badges/1f5fe261-f90d-417b-b158-3f0199237e7b/public_url",
        },
      },
      {
        step: 4,
        title: "Use AI as a Creative or Expert Partner",
        url: "https://www.coursera.org/account/accomplishments/verify/FK1PQFV1EI3F",
        badge: {
          image: "/badges/google-prompting-essentials.png",
          credlyUrl:
            "https://www.credly.com/badges/1f5fe261-f90d-417b-b158-3f0199237e7b/public_url",
        },
      },
    ],
  },
  {
    id: "spec-google-ai-essentials",
    headingId: "specialization-path-heading",
    testId: "specialization-courses-list",
    titleLines: ["Google AI Essentials", "5-Course Journey"],
    issuer: "Google · Coursera",
    date: "2026",
    url: "https://www.coursera.org/account/accomplishments/specialization/0YNZJF3R5PJA",
    logo: "/logos/google.png",
    description:
      "Google's flagship 5-course specialization on practical AI literacy — a linear progression from AI fundamentals through productivity, prompting, responsible use, and staying current, each course backed by its own verified credential.",
    totalCourses: 5,
    image: "/certificates/google_ai_essentials.jpg",
    gradient: "from-blue-600/25 via-indigo-500/15 to-purple-600/25",
    badgeHalo: "bg-amber-400/30",
    badgeShadow: "drop-shadow-[0_8px_30px_rgba(251,191,36,0.55)]",
    ribbon: { emoji: "🌟", label: "AI Skills" },
    childrenLayout: "list",
    parentBadge: {
      image: "/badges/google-ai-essentials.png",
      credlyUrl:
        "https://www.credly.com/badges/850423f1-fac1-4fe7-9c31-6c7c3185b177/public_url",
    },
    children: [
      {
        step: 1,
        title: "Introduction to AI",
        url: "https://www.coursera.org/account/accomplishments/verify/IP7EYX7EZ8UK",
        badge: {
          image: "/badges/google-ai-fundamentals.png",
          credlyUrl:
            "https://www.credly.com/badges/619780f5-f2e2-4940-b763-7a7cdd030b08/public_url",
        },
      },
      {
        step: 2,
        title: "Maximize Productivity With AI Tools",
        url: "https://www.coursera.org/account/accomplishments/verify/FE9LE6HDIIZ7",
        badge: {
          image: "/badges/google-ai-essentials.png",
          credlyUrl:
            "https://www.credly.com/badges/850423f1-fac1-4fe7-9c31-6c7c3185b177/public_url",
        },
      },
      {
        step: 3,
        title: "Discover the Art of Prompting",
        url: "https://www.coursera.org/account/accomplishments/verify/EUDWX89YQYY0",
        badge: {
          image: "/badges/google-ai-essentials.png",
          credlyUrl:
            "https://www.credly.com/badges/850423f1-fac1-4fe7-9c31-6c7c3185b177/public_url",
        },
      },
      {
        step: 4,
        title: "Use AI Responsibly",
        url: "https://www.coursera.org/account/accomplishments/verify/MOALJCD0LU7S",
        badge: {
          image: "/badges/google-ai-essentials.png",
          credlyUrl:
            "https://www.credly.com/badges/850423f1-fac1-4fe7-9c31-6c7c3185b177/public_url",
        },
      },
      {
        step: 5,
        title: "Stay Ahead of the AI Curve",
        url: "https://www.coursera.org/account/accomplishments/verify/5QBPQ9VYATIG",
        badge: {
          image: "/badges/google-ai-essentials.png",
          credlyUrl:
            "https://www.credly.com/badges/850423f1-fac1-4fe7-9c31-6c7c3185b177/public_url",
        },
      },
    ],
  },
];

// The two LinkedIn Learning AI singles. Claude Academy courses live in their
// own uncounted learning paths section ("Own section, not counted") as
// CLAUDE_ACADEMY_PATHS down in the COURSEWORK block and reach neither
// ALL_SINGLES nor CERT_STATS.
export const AI_CERTIFICATES: GalleryCertificate[] = [
  {
    id: "ai-2",
    title: "Software Testing Foundations: Integrating AI into the Quality Process",
    issuer: "LinkedIn Learning",
    date: "2026",
    image: "/certificates/software_testing_ai_thumb.jpg",
    url: "https://www.linkedin.com/learning/certificates/2a2a9abe336c54ff022075ad5887ac814192edc56dca798f9a7a5374be40a447",
    issuerGlyph: "linkedin",
    description: "Modernizing QA workflows by integrating Generative AI into test planning, execution, and reporting.",
    gradient: "from-emerald-600/20 to-teal-600/20",
  },
  {
    id: "ai-1",
    title: "AI Coding Agents with GitHub Copilot and Cursor",
    issuer: "LinkedIn Learning",
    date: "2025",
    image: "/certificates/ai_coding_agents_thumb.jpg",
    url: "https://www.linkedin.com/learning/certificates/fa26c3fb8c3d86ba367271e666d1f5e54e0752eb73aff59ffb4e22a1c6b4d879",
    issuerGlyph: "linkedin",
    description: "Deep dive into leveraging AI agents, GitHub Copilot, and Cursor for accelerated software development.",
    gradient: "from-blue-600/20 to-purple-600/20",
  },
];

export const GENERAL_CERTIFICATES: GalleryCertificate[] = [
  {
    id: "g-1",
    title: "ISTQB Foundation Level",
    issuer: "ISTQB®",
    date: "2011",
    image: "/certificates/istqb.jpg",
    url: "https://www.istqb.in/foundation/certified-tester2/40317-bilal-ahamad",
    logo: "/badges/ISTQB-CTFL-badge.png",
    description: "The gold standard in software testing certifications, covering fundamental testing principles and strategies.",
    gradient: "from-blue-600/10 to-blue-800/10",
    isOfficial: true,
    officialBadge: "/badges/ISTQB-CTFL-badge.png"
  },
  {
    id: "g-7",
    title: "Test Automation Foundations",
    issuer: "LinkedIn Learning",
    date: "2023",
    image: "/certificates/test_automation_foundations_thumb.jpg",
    url: "https://www.linkedin.com/learning/certificates/0a7921f60d0738aa78ec4312dda4bac360ef241f6d0209a0fce2e15ccda3d968",
    issuerGlyph: "linkedin",
    description: "Automation strategy end to end — choosing test types and tooling, then sustaining suites across continuous integration and delivery.",
    gradient: "from-cyan-600/10 to-sky-600/10"
  },
  {
    id: "g-5",
    title: "Project Management Foundations",
    issuer: "LinkedIn Learning",
    date: "2023",
    image: "/certificates/pm_foundations_thumb.jpg",
    url: "https://www.linkedin.com/learning/certificates/40f20e0a52eb64a04a875e3539cc0e0808b59c34059bc3738f87065ef29dc85c",
    issuerGlyph: "linkedin",
    description: "Essential project management skills including planning, execution, and risk management.",
    gradient: "from-indigo-600/10 to-violet-600/10"
  },
  {
    id: "g-2",
    title: "Scrum: Advanced",
    issuer: "LinkedIn Learning",
    date: "2021",
    image: "/certificates/scrum_advanced_ratio_fit.jpg",
    url: "https://www.linkedin.com/learning/certificates/9c6281ac20a7adf9e92714bff845ad8c95f08c0adea75b5ffbc7cadeaab9a357",
    issuerGlyph: "linkedin",
    description: "Advanced Agile methodologies and Scrum framework for high-performing development teams.",
    gradient: "from-orange-600/10 to-red-600/10"
  },
  {
    id: "g-6",
    title: "How to Master Your Executive Presence",
    issuer: "LinkedIn Learning",
    date: "2023",
    image: "/certificates/executive_presence_thumb.jpg",
    url: "https://www.linkedin.com/learning/certificates/5df27e588af83322ebbb6cd0394d68155e9ca37642fa24f523ec0f804079a1af",
    issuerGlyph: "linkedin",
    description: "Developing leadership communication, confidence, and professional impact.",
    gradient: "from-slate-600/10 to-zinc-600/10"
  },
  {
    id: "g-9",
    title: "Scrum: The Basics",
    issuer: "LinkedIn Learning",
    date: "2021",
    image: "/certificates/scrum_basics_thumb.jpg",
    url: "https://www.linkedin.com/learning/certificates/b27c9412dbd221e0bfa9a8d5fa7769c6dbc0c5c3c3bb4aa31a67529481d2f0e2",
    issuerGlyph: "linkedin",
    description: "The Scrum framework end to end — roles, artifacts, and ceremonies, and how a delivery team organizes its work around them.",
    gradient: "from-amber-600/10 to-orange-600/10"
  },
  {
    id: "g-4",
    title: "Javascript Essential Training",
    issuer: "LinkedIn Learning",
    date: "2024",
    image: "/certificates/javascript_essential_thumb.jpg",
    url: "https://www.linkedin.com/learning/certificates/e4aa03cd2c7d8ecd88c685ad02ae81ed93511e2eaf7a8713b9d71229443cdf87",
    issuerGlyph: "linkedin",
    description: "Deep dive into core JavaScript concepts, DOM manipulation, and asynchronous programming.",
    gradient: "from-yellow-600/10 to-amber-600/10"
  },
  {
    id: "g-8",
    title: "Node.js Essential Training",
    issuer: "LinkedIn Learning",
    date: "2024",
    image: "/certificates/node_js_essential_thumb.jpg",
    url: "https://www.linkedin.com/learning/certificates/e9b657ca75db5096262df4ca149e666a0717e7082af3d490ff6e7fd6b5a762df",
    issuerGlyph: "linkedin",
    description: "Server-side JavaScript fundamentals — the Node core, module system, file I/O, and event-driven execution outside the browser.",
    gradient: "from-green-600/10 to-lime-600/10"
  },
  {
    id: "g-3",
    title: "iOS App Development: Essential Courses",
    issuer: "LinkedIn Learning",
    date: "2022",
    image: "/certificates/ios_app_dev_thumb.jpg",
    url: "https://www.linkedin.com/learning/certificates/48129ec1213ef12a50ad1ef36e933e1ff1d47102c6a02910cbbfbd2459ebe81b",
    issuerGlyph: "linkedin",
    description: "Comprehensive training in Swift, Xcode, and iOS development principles.",
    gradient: "from-sky-600/10 to-blue-600/10"
  },
];

// --- LEDGER GROUPS ---

/** One certificate, standing on its own. Legal in the counted ledger AND in a
 *  coursework group: what a single certificate IS does not change with the
 *  section it is filed under, only whether the page counts it. */
export type SingleCredential = { kind: "single" } & GalleryCertificate;

/** The two kinds the credential LEDGER may contain. */
export type LedgerCredential =
  | ({ kind: "specialization" } & SpecializationData)
  | SingleCredential;

/** A completed learning path or short course. Its `kind` has no arm in
 *  LedgerCredential, which is why putting one into CREDENTIAL_GROUPS below is a
 *  COMPILE ERROR rather than something a reviewer has to catch. */
export type PathCredential = { kind: "path" } & LearningPathData;

/** Any row CredentialRow can render. */
export type Credential = LedgerCredential | PathCredential;

/** Literal Tailwind class strings per group — Tailwind can't interpolate,
 *  so every accent variant is spelled out in full. Emerald is reserved
 *  exclusively for verification affordances across all groups. Row chips are
 *  deliberately NOT part of the accent: they are tinted by chip type in
 *  CredentialRow so "7 Courses" reads identically in every group. */
export type GroupAccent = {
  eyebrow: string;
  iconTile: string;
  hairline: string;
  hoverBorder: string;
  openRing: string;
  disclosureOpen: string;
};

/** A labelled run of rows inside one group — the owner's category headings in
 *  Google Skills (2026-10-03). PRESENTATION ONLY: a group's categories
 *  partition its rows exactly (data.test.ts), so they can never add, drop or
 *  double-count a row, and nothing on the page counts them. */
export type GroupCategory = {
  /** Unique within the page; the DOM id is `${group.id}-${id}`. */
  id: string;
  title: string;
  description: string;
  /** Row ids (`credential.id`), top to bottom. */
  ids: readonly string[];
};

export type CredentialGroupDef = {
  id: string;
  eyebrow: string;
  title: string;
  icon: LucideIcon;
  accent: GroupAccent;
  /** When present, rows render under these headings instead of as one run. */
  categories?: readonly GroupCategory[];
  /** Overrides the derived "{n} credentials · all verified" line. REQUIRED for
   *  any group whose rows are not credentials — the derived line would be a
   *  false claim. See COURSEWORK_GROUPS. */
  countLabel?: string;
  credentials: Credential[];
};

/** The four counted groups. Narrowed to LedgerCredential on purpose. */
export type LedgerGroupDef = Omit<CredentialGroupDef, "credentials"> & {
  credentials: LedgerCredential[];
};

export type SpecializationCredential = { kind: "specialization" } & SpecializationData;

/** A coursework row: a learning path, a single certificate, or a specialization
 *  the owner chose to file as coursework rather than count in the top ledger.
 *  Widened to include specializations (Generative AI Leader Certification). */
export type CourseworkCredential =
  | PathCredential
  | SingleCredential
  | SpecializationCredential;

/** A coursework group, and `countLabel` is mandatory. The guard that matters
 *  runs the other way and is untouched: LedgerGroupDef.credentials is
 *  LedgerCredential[], which has no "path" arm, so a path in CREDENTIAL_GROUPS
 *  is still a compile error. Widening THIS type cannot weaken that. */
export type CourseworkGroupDef = Omit<CredentialGroupDef, "credentials" | "countLabel"> & {
  countLabel: string;
  credentials: CourseworkCredential[];
};

function bySpecId(id: string): LedgerCredential {
  const s = SPECIALIZATIONS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown specialization id: ${id}`);
  return { kind: "specialization", ...s };
}

function byCertId(id: string): LedgerCredential {
  const c = [...AI_CERTIFICATES, ...GENERAL_CERTIFICATES].find((x) => x.id === id);
  if (!c) throw new Error(`Unknown certificate id: ${id}`);
  return { kind: "single", ...c };
}

/** Deep-link/anchor id for a row. Specializations and paths already carry
 *  globally-unique ids; only the gallery singles need the `cert-` namespace. */
export function credentialSlug(credential: Credential): string {
  return credential.kind === "single" ? `cert-${credential.id}` : credential.id;
}

// Skill-domain groups mirroring CertCategory in src/data/portfolio.ts
// (ai / testing / leadership) plus a page-local engineering bucket for the dev
// certs that never belonged in a skills summary.
//
// This ledger is the COMPLETE record; `certifications` in portfolio.ts is a
// curated SUBSET of it, feeding the Experience summary card and the JSON-LD
// Person schema. A row here with no portfolio.ts twin is deliberate curation,
// not drift — currently g-4 / g-8 / g-3 (engineering foundations) and g-9
// (short leadership coursework whose stronger sibling is already listed).
// The Claude Academy courses are absent from portfolio.ts too, but for a
// different reason and not as curation: they are COURSEWORK now, and coursework
// emits no EducationalOccupationalCredential — the same rule that keeps the
// Google Skills paths and Stanford out of it.
// Verify against portfolio.ts before "fixing" an apparent gap.
// (g-10 "Nano Tips to Stop Overthinking" and g-11 "Learning Python Generators"
// were retired at the owner's request on 2026-09-11 and are gone from the file,
// not merely unlisted here; neither ever had a portfolio.ts twin.)
//
// Specializations come before singles within a group; singles by date desc.
export const CREDENTIAL_GROUPS: LedgerGroupDef[] = [
  {
    id: "group-ai",
    eyebrow: "AI & Next-Gen Skills",
    title: "AI Engineering & Agentic Systems",
    icon: Sparkles,
    accent: {
      eyebrow: "text-violet-300",
      iconTile: "border-violet-400/20 bg-violet-500/10 text-violet-300",
      hairline: "from-violet-400/40 via-violet-400/10",
      hoverBorder: "hover:border-violet-400/30",
      openRing:
        "data-[open=true]:border-violet-400/25 data-[open=true]:shadow-[0_0_30px_-12px_rgba(139,92,246,0.35)]",
      disclosureOpen: "border-violet-400/30 bg-violet-400/10",
    },
    credentials: [
      bySpecId("spec-google-ai-professional"),
      bySpecId("spec-google-ai-essentials"),
      bySpecId("spec-google-prompting-essentials"),
      byCertId("ai-2"),
      byCertId("ai-1"),
    ],
  },
  {
    id: "group-leadership",
    eyebrow: "Delivery & Leadership",
    title: "Leadership & Project Management",
    icon: GitBranch,
    accent: {
      eyebrow: "text-amber-300",
      iconTile: "border-amber-400/20 bg-amber-500/10 text-amber-300",
      hairline: "from-amber-400/40 via-amber-400/10",
      hoverBorder: "hover:border-amber-400/30",
      openRing:
        "data-[open=true]:border-amber-400/25 data-[open=true]:shadow-[0_0_30px_-12px_rgba(245,158,11,0.3)]",
      disclosureOpen: "border-amber-400/30 bg-amber-400/10",
    },
    credentials: [
      bySpecId("spec-google-project-management"),
      byCertId("g-5"),
      byCertId("g-6"),
      // Advanced above Basics: same completion year, and the pair reads as the
      // progression it was.
      byCertId("g-2"),
      byCertId("g-9"),
    ],
  },
  {
    id: "group-testing",
    eyebrow: "The Core Discipline",
    title: "Software Testing & Quality Engineering",
    icon: ShieldCheck,
    accent: {
      eyebrow: "text-blue-300",
      iconTile: "border-blue-400/20 bg-blue-500/10 text-blue-300",
      hairline: "from-blue-400/40 via-blue-400/10",
      hoverBorder: "hover:border-blue-400/30",
      openRing:
        "data-[open=true]:border-blue-400/25 data-[open=true]:shadow-[0_0_30px_-12px_rgba(59,130,246,0.35)]",
      disclosureOpen: "border-blue-400/30 bg-blue-400/10",
    },
    // ISTQB leads on prominence, not recency: it is the only formally
    // accredited, proctored certification on the page, so it stays above the
    // newer coursework in its own group.
    credentials: [byCertId("g-1"), byCertId("g-7")],
  },
  {
    id: "group-engineering",
    eyebrow: "Builder Foundations",
    title: "Engineering Foundations",
    icon: Award,
    accent: {
      eyebrow: "text-sky-300",
      iconTile: "border-sky-400/20 bg-sky-500/10 text-sky-300",
      hairline: "from-sky-400/40 via-sky-400/10",
      hoverBorder: "hover:border-sky-400/30",
      openRing:
        "data-[open=true]:border-sky-400/25 data-[open=true]:shadow-[0_0_30px_-12px_rgba(56,189,248,0.3)]",
      disclosureOpen: "border-sky-400/30 bg-sky-400/10",
    },
    credentials: [byCertId("g-4"), byCertId("g-8"), byCertId("g-3")],
  },
];

/** Rows that start expanded on load — the flagship specialization of each
 *  track (AI Engineering & Agentic Systems, Leadership & Project Management)
 *  and Generative AI Leader Certification in Google Skills.
 *  SSR-deterministic so there is never a hydration mismatch. */
export const DEFAULT_OPEN_IDS = [
  "spec-google-ai-professional",
  "spec-google-project-management",
  "ce-google-skills-gen-ai-leader-1951",
] as const;

export interface FeaturedBadge {
  id: string;
  slug: string;
  title: string;
  issuer: string;
  image: string;
  halo: string;
  shadow: string;
}

/** Featured showcase badges rendered prominently in the header hero row,
 *  ordered left to right: Generative AI Leader, Google AI Professional,
 *  Google Project Management Professional, ISTQB Foundation Level.
 *  Each badge hyperlinks down to its respective card. */
export const FEATURED_BADGES: readonly FeaturedBadge[] = [
  {
    id: "gen-ai-leader",
    slug: "ce-google-skills-gen-ai-leader-1951",
    title: "Generative AI Leader",
    issuer: "Google Cloud",
    image: "/badges/generative-ai-leader.webp",
    halo: "bg-sky-400/30",
    shadow: "drop-shadow-[0_8px_24px_rgba(56,189,248,0.45)]",
  },
  {
    id: "ai-professional",
    slug: "spec-google-ai-professional",
    title: "Google AI Professional",
    issuer: "Google",
    image: "/badges/google-ai-professional-certificate.png",
    halo: "bg-sky-400/30",
    shadow: "drop-shadow-[0_8px_24px_rgba(56,189,248,0.45)]",
  },
  {
    id: "project-management",
    slug: "spec-google-project-management",
    title: "Google Project Management Professional",
    issuer: "Google",
    image: "/badges/google-project-management-certificate.png",
    halo: "bg-amber-300/35",
    shadow: "drop-shadow-[0_8px_24px_rgba(245,158,11,0.45)]",
  },
  {
    id: "istqb",
    slug: "cert-g-1",
    title: "ISTQB Foundation Level",
    issuer: "ISTQB®",
    image: "/badges/ISTQB-CTFL-badge.png",
    halo: "bg-blue-500/30",
    shadow: "drop-shadow-[0_6px_20px_rgba(37,99,235,0.45)]",
  },
] as const;

// --- SUMMARY STATS (always computed, never hardcoded) ---

const ALL_SINGLES = [...AI_CERTIFICATES, ...GENERAL_CERTIFICATES];

const ALL_YEARS = [
  ...SPECIALIZATIONS.map((s) => parseInt(s.date, 10)),
  ...ALL_SINGLES.map((c) => parseInt(c.date, 10)),
].filter((y) => !Number.isNaN(y));

export const CERT_STATS = {
  credentials: SPECIALIZATIONS.length + ALL_SINGLES.length,
  // Every COUNTED certificate that certifies ONE course. A specialization
  // contributes its per-course credentials (7 + 7 + 4 + 5 = 23); a standalone
  // certificate IS a single course certificate and contributes itself (11).
  // Total 34.
  //
  // It counted only the specialization children until 2026-09-12, which made
  // the figure mean two different things at once: it took the trouble to look
  // inside the four multi-course programmes while ignoring the certificates
  // that are course certificates in their own right. A reader comparing it
  // against "15 Credentials" could not reconcile the two, because 23 was
  // neither a subset of the 15 nor a total of anything.
  //
  // The six Claude Academy completion badges are NOT in here. They are real
  // course certificates, but the owner filed them as an uncounted coursework
  // section, and a stat that counted them while the ledger did not would put
  // two different totals on the same page.
  courseCertificates:
    SPECIALIZATIONS.reduce((n, s) => n + s.children.length, 0) + ALL_SINGLES.length,
  specializations: SPECIALIZATIONS.length,
  yearsSpan: `${Math.min(...ALL_YEARS)} – ${Math.max(...ALL_YEARS)}`,
};


// --- COURSEWORK (COMPLETED LEARNING PATHS, COURSES AND SHORT COURSES) --------
//
// These render through the SAME CredentialRow / CredentialGroup / CollapsePanel
// / ChildBadgesGrid template as the ledger above — same numeral, same card,
// same chips, same chevron, same disclosure panel. What they share is that the
// stats strip does not count them; WHY differs by section, and the two reasons
// must not be conflated:
//
//   1. The Google Skills paths and Stanford XEE100 are NOT credentials. A path
//      awards nothing at path level, and the honesty is carried STRUCTURALLY,
//      never by a sentence on the page:
//        • LearningPathData has no `image` and no `parentBadge`/`badgeHalo`/
//          `badgeShadow`. The type CANNOT express a path-level award, which is
//          why the header visual is a typeset issuer tile and the panel's
//          counter slot holds a number. Verification lives on a COURSE.
//        • PathCredential's `kind` is "path", which LedgerCredential has no arm
//          for, so a path inside CREDENTIAL_GROUPS is a COMPILE ERROR.
//   2. The six Claude Academy rows ARE certificates — each has a public
//      completion badge and a working verify page, and each keeps its Verify
//      Certificate control. They are uncounted because the OWNER placed them
//      here ("Own section, not counted", 2026-09-12), not because they lack an
//      award, and nothing in this section pretends otherwise. They are simply
//      absent from AI_CERTIFICATES, so CERT_STATS cannot see them.
//
// Common to both, and asserted in src/app/certifications/data.test.ts:
//   • Nothing here is in SPECIALIZATIONS / AI_CERTIFICATES /
//     GENERAL_CERTIFICATES, so none of it can reach ALL_SINGLES, ALL_YEARS or
//     CERT_STATS.credentials (15).
//   • Nothing here is in `certifications` in src/data/portfolio.ts, so
//     certificationsSchema() emits no EducationalOccupationalCredential and the
//     Experience page's `certs` card never lists these. No "@type":"Course".
//   • COURSEWORK_GROUPS ids deliberately do NOT start with "group-", and
//     coursework rows' headingIds deliberately do NOT start with
//     "specialization-path-heading". Those are the two structural selectors
//     tests/e2e/certifications.spec.ts counts at exactly 4 each. That file is
//     edited ONLY under an explicit instruction: on 2026-09-11 exactly one
//     CREDENTIAL_TITLES entry (g-10, "Nano Tips to Stop Overthinking with
//     Shadé Zahrai") was removed with the credential itself, and on 2026-09-12
//     the six Claude Academy titles were removed with this move. Nothing else.
//   • Each coursework group prints its own computed `countLabel`. No group
//     header here prints "credential", "all verified" or "certified".
// A course badge IS real and publicly verifiable (Google Skills and Credly badge
// pages return 200 logged-out — verified 2026-09-10/11; the Claude Academy
// verify pages were rendered logged-out in a real browser on 2026-09-12), so
// verification vocabulary is legitimate for a BADGE or a CERTIFICATE and is
// never attached to a path. Path badge links never route through
// openVerifyUrl()/openBadgeUrl(); see verify.ts.

/** The three coursework sections are deliberately UNCOLOURED. Violet / blue /
 *  amber / sky belong to the four counted groups, and every other hue on this
 *  page is already reserved by meaning (emerald = verification, blue-700/400 =
 *  Verify + Official Badge, violet = courses, amber = skills). "No category
 *  hue" is the structural signal that this is a different register, and it
 *  spends no words on a disclaimer. Every value carries its own dark: partner,
 *  so eyebrowTone() in CredentialGroup (which maps only the four 300-weight
 *  tokens) leaves this trio unchanged.
 *  Measured: eyebrow ink/70 6.41:1 light / ink/60 7.31:1 dark on the page
 *  ground; icon tile ink/70 on bg-ink/[0.05] 6.12:1 light / ink/60 7.09:1 dark. */
const COURSEWORK_ACCENT: GroupAccent = {
  eyebrow: "text-ink/70 dark:text-ink/60",
  iconTile: "border-line/15 bg-ink/[0.05] text-ink/70 dark:text-ink/60",
  hairline: "from-ink/25 via-ink/10",
  hoverBorder: "hover:border-line/25",
  openRing:
    "data-[open=true]:border-line/25 data-[open=true]:shadow-[0_0_30px_-12px_rgba(113,113,122,0.45)]",
  disclosureOpen: "border-line/25 bg-ink/[0.08]",
};

/** Google Blue 900 (#174EA6, Google's own Material palette) as a GROUND:
 *  white 7.85:1, white/80 5.65:1 — identical in both themes. NOT #4285F4 /
 *  #1A73E8 / #1967D2 (white measures 3.56 / 4.51 / 5.2:1 there and white/80
 *  fails AA). Never used as TEXT: 2.5:1 on #09090b. Do not "brighten" it. */
const GOOGLE_SKILLS_TILE: IssuerTile = {
  tile: "bg-[#174EA6]",
  wordmark: "Google",
  code: "Skills",
};

/** Cardinal #8C1515 as a GROUND: white 9.40:1, white/80 6.44:1, identical in
 *  both themes. As TEXT it would be 2.1:1 on #09090b — it is never text. The
 *  site's one serif wordmark; `font-serif` is a FAMILY, never a weight. */
const STANFORD_TILE: IssuerTile = {
  tile: "bg-[#8C1515]",
  wordmark: "Stanford",
  wordmarkFamily: "font-serif",
  code: "XEE100",
};

const GOOGLE_SKILLS_PROFILE =
  "https://www.skills.google/public_profiles/aece174b-451d-4d6f-928d-6def28946025";

function gsBadge(
  id: number,
  image: string,
  kind: CourseBadge["kind"] = "completion",
): CourseBadge {
  return {
    url: `${GOOGLE_SKILLS_PROFILE}/badges/${id}`,
    image: `/badges/google-skills/${image}.webp`,
    kind,
    provider: "Google Skills",
  };
}

/** The Credly copy of a lab-based skill badge. Its public_url page returns 200
 *  logged-out (verified 2026-09-11/12/10-04/10-07) and names both the issuer (Google Cloud)
 *  and the earner, which is why all five skill badges link here rather than at
 *  their Google Skills twins — the convention `skill_badge_rule` records in
 *  scratchpad/google-skills-paths.json.
 *
 *  PROVENANCE. These are the only badges whose `url` is the Credly copy rather
 *  than a Google Skills page. Nothing is invented: each UUID below appears
 *  verbatim in that same file, and each has a Google Skills twin recorded
 *  there — 27852046 for "Prompt Design in Agent Platform" (path 118), 27848848
 *  for "Create Your First Gemini Enterprise Application" (paths 3546 / 4020),
 *  27888420 for "Deploy Multi-Agent Architectures" (path 3802), 28637458
 *  for "Store, Process, and Manage Data on Google Cloud - Console" (path 4666),
 *  and 28698894 for "Orchestrate Multi-agent Workflows with Gemini Enterprise" (path 3980).
 *  The Credly copy is the one linked because its page names the issuer AND the
 *  earner, and because it is the art the owner asked to be displayed.
 *  data.test.ts pins all five Credly URLs exactly (CREDLY_BADGE_URLS); the twin
 *  ids are recorded here and at each call site. */
function credlyBadge(uuid: string, image: string): CourseBadge {
  return {
    url: `https://www.credly.com/badges/${uuid}/public_url`,
    image: `/badges/${image}.webp`,
    kind: "skill",
    provider: "Credly",
  };
}

// Google issues one badge per COURSE, not per path, so a course that appears in
// two paths is ONE const referenced twice — same id, same art, same kind, same
// provider. `step` differs per path, so it is spread in at the use site.
const INTRO_GENERATIVE_AI = {
  title: "Introduction to Generative AI",
  badge: gsBadge(4643942, "intro-generative-ai"),
} as const;
const INTRO_LARGE_LANGUAGE_MODELS = {
  title: "Introduction to Large Language Models",
  badge: gsBadge(27848454, "intro-large-language-models"),
} as const;
const AGENT_FUNDAMENTALS = {
  title: "Agent Fundamentals",
  badge: gsBadge(27848674, "agent-fundamentals"),
} as const;
const ENTERPRISE_AGENTS = {
  title: "Enterprise Agents and Use Cases",
  badge: gsBadge(27848742, "enterprise-agents-and-use-cases"),
} as const;
/** Lab-based skill badge → exists on both platforms; the Credly copy is linked
 *  (Google Skills badge 27848848 is its twin). Both platforms name it the same
 *  way — verified against Credly's og:title — so nothing about the destination
 *  needs recording here. */
const FIRST_GEMINI_ENTERPRISE_APP = {
  title: "Create Your First Gemini Enterprise Application",
  badge: credlyBadge(
    "fc080ecb-a01b-4ca4-a99f-4f008a846da9",
    "create-your-first-gemini-enterprise-application",
  ),
} as const;
// Shared by SMB (4020), Google Workspace with Gemini (249), and AI for City Hall (4243).
const WORKSPACE_GEMINI_FOUNDATIONS = {
  title: "Google Workspace with Gemini: Foundations of Your AI Workflow",
  badge: gsBadge(27848970, "google-workspace-with-gemini-foundations"),
} as const;
const GEMINI_IN_GMAIL = {
  title: "Gemini in Gmail",
  badge: gsBadge(27849041, "gemini-in-gmail"),
} as const;
const GEMINI_IN_SHEETS = {
  title: "Gemini in Google Sheets",
  badge: gsBadge(27849084, "gemini-in-google-sheets"),
} as const;
const GEMINI_IN_VIDS = {
  title: "Gemini in Google Vids",
  badge: gsBadge(27849255, "gemini-in-google-vids"),
} as const;
// Shared by SMB (4020), AI Boost Bites (2480), and AI for City Hall (4243).
const ABB_TLDR_DOCS_DRIVE = {
  title: "AI Boost Bites: TL;DR with Gemini in Docs & Drive",
  badge: gsBadge(27849118, "ai-boost-bites-tldr-gemini-docs-drive"),
} as const;
const ABB_GEMINI_GEMS = {
  title: "AI Boost Bites: Gemini Gems – Your ultimate marketing sidekick",
  badge: gsBadge(27849147, "ai-boost-bites-gemini-gems"),
} as const;
const ABB_CONTENT_GENERATION = {
  title: "AI Boost Bites: Content Generation with Gemini Made Easy",
  badge: gsBadge(27849164, "ai-boost-bites-content-generation"),
} as const;

/** The owner's five Google Skills categories, top to bottom, with their own
 *  names and descriptions (2026-10-03/04). Each lists its paths in display order,
 *  and that order is a STANDING RULE (owner, 2026-10-03): highest impact first,
 *  descending — e.g. multi-agent orchestration and production deployment above
 *  the introductory and fundamentals paths. A newly completed path is placed by
 *  its impact within its category, never appended by date; where it lands is
 *  the owner's call.
 *  They PARTITION LEARNING_PATHS exactly — every path in one category, none
 *  twice — and data.test.ts asserts it, so a path added later fails the build
 *  until the owner says where it belongs. Headings only: they count nothing. */
export const GOOGLE_SKILLS_CATEGORIES: readonly GroupCategory[] = [
  {
    id: "strategic-leadership",
    title: "Strategic Leadership, Digital Transformation & Startup Operations",
    description:
      "Executive AI vision, business model transformation, cloud digital literacy, startup resource management, and organizational enablement.",
    ids: [
      "ce-google-skills-gen-ai-leader-1951",
      "ce-google-skills-smb-4020",
      "ce-google-skills-startup-essentials-4666",
    ],
  },
  {
    id: "agentic-engineering",
    title: "Agentic Engineering & Multi-Agent Ecosystems (GEAR Program)",
    description:
      "Designing, orchestrating, deploying, and scaling autonomous agent networks using the Agent Development Kit (ADK), Model Context Protocol (MCP), and Agent-to-Agent (A2A) protocol.",
    ids: [
      "ce-google-skills-multi-agent-4459",
      "ce-google-skills-scale-agents-3980",
      "ce-google-skills-deploy-agents-3802",
      "ce-google-skills-agents-3546",
      "ce-google-skills-adk-3473",
    ],
  },
  {
    id: "gen-ai-foundations",
    title: "Generative AI Foundations & Prompt Engineering",
    description:
      "Core generative model mechanics, multimodal prompt design, Responsible AI guidelines, and foundational platform capabilities.",
    ids: ["ce-google-skills-beginner-gen-ai-118"],
  },
  {
    id: "workplace-productivity",
    title: "Applied Productivity & Industry-Specific AI Solutions",
    description:
      "Daily workplace automation with Gemini across Google Workspace and specialized AI solutions for public sector, retail, and contact centers.",
    ids: [
      "ce-google-skills-workspace-gemini-249",
      "ce-google-skills-ai-boost-bites-2480",
      "ce-google-skills-city-hall-4243",
    ],
  },
];

/** Official Google Cloud Certified Generative AI Leader certification.
 *  Uses the exact Specialization/Certification card template (matching Google AI Professional).
 *  Rendered inside Google Skills on top of Strategic Leadership. */
export const GEN_AI_LEADER_SPEC: SpecializationData = {
  id: "ce-google-skills-gen-ai-leader-1951",
  headingId: "ce-google-skills-gen-ai-leader-1951-heading",
  testId: "coursework-courses-gen-ai-leader",
  titleLines: ["Generative AI Leader Certification", "5-Course Path"],
  issuer: "Google Cloud",
  date: "2026",
  url: "https://www.credly.com/badges/83e6a77f-b58b-4741-9de9-88b258a53fc2/public_url",
  logo: "/logos/google.png",
  description:
    "A Generative AI Leader articulates the capabilities of generative AI and understands how it can benefit an organization. This path focuses on the essential skills for the Generative AI Leader role, from understanding the fundamentals of generative AI to applying it for business innovation using tools like Gemini Advanced, Gemini Notebook, and Google AI Studio.",
  totalCourses: 5,
  image: "/certificates/google_cloud_generative_ai_leader_thumb.jpg",
  gradient: "from-violet-600/25 via-indigo-500/15 to-blue-600/25",
  badgeHalo: "bg-sky-400/30",
  badgeShadow: "drop-shadow-[0_8px_30px_rgba(56,189,248,0.55)]",
  ribbon: { emoji: "🌟", label: "AI Skills" },
  childrenLayout: "badges",
  parentBadge: {
    image: "/badges/generative-ai-leader.webp",
    credlyUrl:
      "https://www.credly.com/badges/83e6a77f-b58b-4741-9de9-88b258a53fc2/public_url",
  },
  children: [
    {
      step: 1,
      title: "Gen AI: Beyond the Chatbot",
      url: `${GOOGLE_SKILLS_PROFILE}/badges/27812324`,
      badge: {
        image: "/badges/google-skills/gen-ai-beyond-the-chatbot.webp",
        credlyUrl: `${GOOGLE_SKILLS_PROFILE}/badges/27812324`,
      },
    },
    {
      step: 2,
      title: "Gen AI: Unlock Foundational Concepts",
      url: `${GOOGLE_SKILLS_PROFILE}/badges/27814445`,
      badge: {
        image: "/badges/google-skills/gen-ai-unlock-foundational-concepts.webp",
        credlyUrl: `${GOOGLE_SKILLS_PROFILE}/badges/27814445`,
      },
    },
    {
      step: 3,
      title: "Gen AI: Navigate the Landscape",
      url: `${GOOGLE_SKILLS_PROFILE}/badges/27825264`,
      badge: {
        image: "/badges/google-skills/gen-ai-navigate-the-landscape.webp",
        credlyUrl: `${GOOGLE_SKILLS_PROFILE}/badges/27825264`,
      },
    },
    {
      step: 4,
      title: "Gen AI Apps: Transform Your Work",
      url: `${GOOGLE_SKILLS_PROFILE}/badges/27846258`,
      badge: {
        image: "/badges/google-skills/gen-ai-apps-transform-your-work.webp",
        credlyUrl: `${GOOGLE_SKILLS_PROFILE}/badges/27846258`,
      },
    },
    {
      step: 5,
      title: "Gen AI Agents: Transform Your Organization",
      url: `${GOOGLE_SKILLS_PROFILE}/badges/27847477`,
      badge: {
        image: "/badges/google-skills/gen-ai-agents-transform-your-organization.webp",
        credlyUrl: `${GOOGLE_SKILLS_PROFILE}/badges/27847477`,
      },
    },
  ],
};

/** THIS ARRAY'S ORDER IS THE DISPLAY ORDER, and it is the OWNER'S CHOICE: the
 *  four categories above, top to bottom, each highest-impact first —
 *  SMB Learning Path (4020) · Google Cloud Console: Startup Essentials (4666) |
 *  Build High-Performance Multi-Agent Systems (4459) · Scale Agents Across the
 *  Enterprise (3980) · Deploy Production Ready Agents (3802) · Introduction to
 *  Agents (3546) · Fundamentals of ADK (3473) | Beginner: Introduction to
 *  Generative AI (118) | Google Workspace with Gemini (249) · AI Boost Bites
 *  (2480) · AI for City Hall (4243).
 *
 *  Generative AI Leader (1951) is structured as a SpecializationData (GEN_AI_LEADER_SPEC)
 *  above and rendered through the Google AI Professional specialization template at the top
 *  of Strategic Leadership. Stanford follows alone in CONTINUING_EDUCATION.
 *
 *  IT IS CURATED, NOT DERIVED. Nothing sorts at runtime and no `date` is read
 *  for ordering — dates carry the year only (owner, 2026-10-03), so there is
 *  nothing to sort by anyway. A newly completed path goes wherever the owner
 *  puts it. data.test.ts pins this array to the categories' concatenation and
 *  to EXPECTED_ORDER. */
export const LEARNING_PATHS: readonly LearningPathData[] = [
  {
    id: "ce-google-skills-smb-4020",
    headingId: "ce-google-skills-smb-4020-heading",
    testId: "coursework-courses-smb",
    titleLines: ["SMB Learning Path", "13-Course Path"],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/4020",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own first sentence, verbatim; its
    // GEAR-registration CTA is dropped. Keep Google's capitalisation of
    // "Small/Medium-sized Businesses (SMBs)".
    description:
      "This path was curated for Small/Medium-sized Businesses (SMBs) and focuses on scaling business operations by combining introductory Generative AI technical foundations with Gemini-led automation and the GEAR framework for custom agent development.",
    totalCourses: 13,
    unitNoun: "Courses",
    gradient: "from-sky-600/20 via-blue-500/12 to-violet-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      { step: 1, ...INTRO_GENERATIVE_AI },
      { step: 2, ...INTRO_LARGE_LANGUAGE_MODELS },
      { step: 3, title: "Introduction to AI Agents", badge: gsBadge(27848206, "intro-ai-agents") },
      { step: 4, ...AGENT_FUNDAMENTALS },
      { step: 5, ...ENTERPRISE_AGENTS },
      { step: 6, ...FIRST_GEMINI_ENTERPRISE_APP },
      { step: 7, ...WORKSPACE_GEMINI_FOUNDATIONS },
      { step: 8, ...GEMINI_IN_GMAIL },
      { step: 9, ...GEMINI_IN_SHEETS },
      { step: 10, ...ABB_TLDR_DOCS_DRIVE },
      { step: 11, ...ABB_GEMINI_GEMS },
      { step: 12, ...ABB_CONTENT_GENERATION },
      { step: 13, ...GEMINI_IN_VIDS },
    ],
  },
  {
    // Added at the owner's request (2026-10-04). Earned 2026-10-04,
    // public Credly and Google Skills badge pages verified logged-out.
    id: "ce-google-skills-startup-essentials-4666",
    headingId: "ce-google-skills-startup-essentials-4666-heading",
    testId: "coursework-courses-startup-essentials",
    titleLines: ["Google Cloud Console: Startup Essentials", "1-Course Path"],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/4666",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own first sentence, verbatim and unedited;
    // its onboarding CTA is dropped per the established convention.
    description:
      "This path focuses on accelerating startup growth by combining introductory Google Cloud Console navigation with foundational resource configuration and console-led data workflows.",
    totalCourses: 1,
    unitNoun: "Course",
    gradient: "from-blue-600/20 via-sky-500/12 to-cyan-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      {
        step: 1,
        title: "Store, Process, and Manage Data on Google Cloud - Console",
        badge: credlyBadge(
          "d1393a27-6858-4ce9-96a6-eb07a5d8578b",
          "store-process-and-manage-data-on-google-cloud-console",
        ),
      },
    ],
  },
  {
    id: "ce-google-skills-multi-agent-4459",
    headingId: "ce-google-skills-multi-agent-4459-heading",
    testId: "coursework-courses-multi-agent",
    titleLines: ["Build High-Performance Multi-Agent Systems", "3-Course Path"],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/4459",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own path description, verbatim and
    // complete. It contains no straight quote or apostrophe, so not even the
    // typographic edit applies here.
    description:
      "Go from single-prompt design to orchestrating end-to-end, multi-agent systems. Learn to coordinate agents in Agent Development Kit (ADK), connect to external tools with MCP, and automate workflows using the Agent-to-Agent (A2A) protocol. This path teaches you to design workflow-based routing and deploy your solutions via Agent Runtime.",
    // THREE courses, not the six activities Google's path page counts. Two are
    // the "Welcome:" / "Wrap Up:" bookends, which are never courses. The third
    // exclusion is "Build Multi-Agent Systems with ADK" (/focuses/125061), a
    // hands-on lab Google issues no badge for anywhere: DELIBERATELY not listed
    // (owner, 2026-09-12) — a badge-less lab shows nothing that was achieved,
    // and labs are embedded inside many of the courses on this page without
    // ever being surfaced, so listing one standalone lab was inconsistent. Same
    // reasoning as those embedded labs; not a scraping gap.
    // scratchpad/google-skills-paths.json records the same split
    // (`activities: 6`, `site_course_count: 3`, `lab_course_rule`).
    totalCourses: 3,
    unitNoun: "Courses",
    gradient: "from-cyan-600/20 via-teal-500/12 to-blue-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      {
        step: 1,
        title: "Build Collaborative Multi-Agent Systems with ADK & MCP",
        badge: gsBadge(27855015, "build-collaborative-multi-agent-systems-adk-mcp"),
      },
      {
        step: 2,
        title: "Build Agent Skills with Google",
        badge: gsBadge(27885513, "build-agent-skills-with-google"),
      },
      {
        step: 3,
        title: "Use Agent Skills with Multi-Agent Systems",
        // "skill", not the gsBadge() default: the artwork reads "SKILL BADGE ·
        // INTERMEDIATE" over the four-colour bar, and Google's raw PNG is
        // 1000x666 — the landscape skill-badge template, the same one 27848848
        // (1000x667) and 27852046 (1000x666) use — where every completion badge
        // in this file is the 1000x908/909 portrait template. It has no Credly
        // twin, so it stays `provider: "Google Skills"`; `kind` and `provider`
        // are independent (see CourseBadge).
        badge: gsBadge(27886491, "use-agent-skills-with-multi-agent-systems", "skill"),
      },
    ],
  },
  {
    // Added at the owner's request (2026-10-07). All three course badges
    // are on the public profile / Credly, earned 2026-10-07; public Credly and
    // Google Skills badge pages verified logged-out. Placed second in Agentic
    // Engineering by the owner's choice: after Build High-Performance
    // Multi-Agent Systems.
    id: "ce-google-skills-scale-agents-3980",
    headingId: "ce-google-skills-scale-agents-3980-heading",
    testId: "coursework-courses-scale-agents",
    titleLines: ["Scale Agents Across the Enterprise", "3-Course Path"],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/3980",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own path description, verbatim except
    // dropping the trailing GEAR registration CTA per established convention.
    description:
      "Learn to build and coordinate AI agents to solve complex business challenges. This path covers real-world applications across marketing, retail, and manufacturing, teaching you how to balance machine speed with human oversight to drive your organization's AI transformation. Complete the Orchestrate Multi-agent Workflows with Gemini Enterprise course to earn your Gemini Enterprise skill badge.",
    // THREE courses, not the five activities Google's path page counts. The
    // first and last are the "Welcome:" and "Wrap Up:" bookends, which are never
    // courses.
    totalCourses: 3,
    unitNoun: "Courses",
    gradient: "from-teal-600/20 via-cyan-500/12 to-blue-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      {
        step: 1,
        title: "Gen AI Agents: Transform Your Organization",
        badge: gsBadge(27847477, "gen-ai-agents-transform-your-organization"),
      },
      {
        step: 2,
        title: "Human-Centered AI",
        badge: gsBadge(28674224, "human-centered-ai"),
      },
      {
        // Skill badge on Credly (issued 2026-10-07; public page verified logged-out).
        // Google Skills issued twin completion badge 28698894 for the same course;
        // the Credly copy is linked because it names the issuer AND the earner.
        step: 3,
        title: "Orchestrate Multi-agent Workflows with Gemini Enterprise",
        badge: credlyBadge(
          "8487b712-c3c4-44ef-bf2a-ca537dc1d822",
          "orchestrate-multi-agent-workflows-with-gemini-enterprise",
        ),
      },
    ],
  },
  {
    // FOURTH by the owner's choice, not by date: this path was completed LAST
    // of the six (2026-09-12) and sits here. It is the clearest case against
    // ever re-deriving the section's order from a completion date — see the
    // comment on LEARNING_PATHS.
    id: "ce-google-skills-deploy-agents-3802",
    headingId: "ce-google-skills-deploy-agents-3802-heading",
    testId: "coursework-courses-deploy-agents",
    titleLines: ["Deploy Production Ready Agents", "3-Course Path"],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/3802",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own path description, verbatim and
    // complete. It contains no straight quote or apostrophe, so not even the
    // typographic edit applies here.
    description:
      "Connect and operationalize agents across enterprise ecosystems. Learn to manage the entire agent lifecycle, deploy ADK agents to scalable environments like Vertex AI Agent Engine and Cloud Run, and enable enterprise connectivity using the Model Context Protocol (MCP) and Agent2Agent (A2A) Protocol.",
    // THREE courses, not the five activities Google's path page counts: the
    // first and last are the "Welcome:" / "Wrap Up:" bookends, which are never
    // courses. scratchpad/google-skills-paths.json records the same split
    // (`activities: 5`, `site_course_count: 3`).
    totalCourses: 3,
    unitNoun: "Courses",
    // Same blue→cyan family as the other Google cards, so the open row's wash
    // stays inside the range PathBody's date line was measured against
    // (ink/70 ≥ 6.2:1 light, ink/60 ≥ 6.9:1 dark).
    gradient: "from-blue-700/20 via-cyan-500/12 to-teal-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      {
        step: 1,
        title: "Build and Deploy Agents in Production",
        badge: gsBadge(27888328, "build-and-deploy-agents-in-production"),
      },
      {
        step: 2,
        title: "Deploy Your First Agent",
        badge: gsBadge(27888392, "deploy-your-first-agent"),
      },
      {
        // A challenge lab, so it earns a lab-based Credly SKILL badge from
        // Google Cloud (issued 2026-09-12; public page verified logged-out) and
        // the tile glows like the other two — the convention is `provider`,
        // never the course's name or its position. Google Skills also issued
        // completion badge 27888420 for the same course; the Credly copy is
        // linked because it names the issuer AND the earner.
        // Credly titles it exactly as Google names the course, so there is
        // nothing about the destination to note.
        step: 3,
        title: "Deploy Multi-Agent Architectures",
        badge: credlyBadge(
          "97b82f44-68ec-4c85-8847-4c488e076a9a",
          "deploy-multi-agent-architectures",
        ),
      },
    ],
  },
  {
    id: "ce-google-skills-agents-3546",
    headingId: "ce-google-skills-agents-3546-heading",
    testId: "coursework-courses-agents",
    titleLines: [
      "Introduction to Agents and Google’s Agent Ecosystem",
      "3-Course Path",
    ],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/3546",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own sentences 1–2, a contiguous prefix.
    // The ONE edit is typographic: Google's source writes 'the essentials of
    // "what is an agent,"' with straight quotes (U+0022); the site renders the
    // same words with “ ” like every other quotation on it. No word or mark of
    // punctuation is otherwise changed. Its trailing call to action — "Explore other paths in the Gemini Enterprise
    // Agent Ready (GEAR) series" — is dropped rather than restated: a
    // declarative rewrite ("Part of the … series") would be prose AUTHORED here,
    // which this field forbids, and Google's literal CTA is not a claim about
    // this résumé. The series name Google records for the path lives in
    // scratchpad/google-skills-paths.json (`series`) and reaches the page only
    // where Google itself writes it into a description (path 4020, below).
    description:
      "Gain a foundational understanding of AI agents, from their core architecture to their real-world business impact. Cover the essentials of “what is an agent,” understand Google Cloud's unified stack for agent development, and gain practical experience by creating your first Gemini Enterprise application to earn a skill badge.",
    // THREE courses, not the five activities Google's path page counts. The
    // first and last of those five are the "Welcome:" and "Wrap Up:" bookends,
    // which are never courses (see PathCourse) — they taught nothing, earned no
    // badge, and counting them would inflate the chip, the meta line and the
    // panel's badge counter alike. scratchpad/google-skills-paths.json records
    // the same split: `activities: 5`, `site_course_count: 3`.
    totalCourses: 3,
    unitNoun: "Courses",
    gradient: "from-indigo-600/20 via-blue-500/12 to-cyan-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      { step: 1, ...AGENT_FUNDAMENTALS },
      { step: 2, ...ENTERPRISE_AGENTS },
      { step: 3, ...FIRST_GEMINI_ENTERPRISE_APP },
    ],
  },
  {
    // Added at the owner's request (2026-10-03). All three course
    // badges are on the public profile, the last earned 2026-10-03; both new
    // badge pages were checked logged-out. Google's JSON-LD for this page
    // carries `@id` /paths/6014, but /paths/3473 is the URL the owner gave and
    // the one that resolves to this path, so it is linked.
    id: "ce-google-skills-adk-3473",
    headingId: "ce-google-skills-adk-3473-heading",
    testId: "coursework-courses-adk",
    titleLines: ["Fundamentals of Agent Development Kit (ADK)", "3-Course Path"],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/3473",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own path description, verbatim and
    // complete (two sentences; nothing is trimmed).
    description:
      "This learning path explores the evolution of AI agents that move beyond text generation to autonomous execution using Agent Development Kit (ADK). You will learn how to build and configure agents using Python and YAML, progressing from basic setups to sophisticated assistants with advanced planning and structured output capabilities.",
    totalCourses: 3,
    unitNoun: "Courses",
    gradient: "from-indigo-600/20 via-violet-500/12 to-sky-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    // Google's order. Agent Fundamentals is the same course (same badge) that
    // paths 4020 and 3546 carry; the other two are new to this page.
    courses: [
      { step: 1, ...AGENT_FUNDAMENTALS },
      { step: 2, title: "Build Your First Agent with Agent Development Kit (ADK)", badge: gsBadge(28611290, "build-your-first-agent-with-adk") },
      { step: 3, title: "Optimize Agent Behavior", badge: gsBadge(28628972, "optimize-agent-behavior") },
    ],
  },
  {
    id: "ce-google-skills-beginner-gen-ai-118",
    headingId: "ce-google-skills-beginner-gen-ai-118-heading",
    testId: "coursework-courses-beginner-gen-ai",
    titleLines: ["Beginner: Introduction to Generative AI", "4-Course Path"],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/118",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own path description, verbatim and
    // complete (it is a single sentence; nothing is trimmed).
    description:
      "This learning path provides an overview of generative AI concepts, from the fundamentals of large language models to responsible AI principles.",
    totalCourses: 4,
    unitNoun: "Courses",
    gradient: "from-blue-600/20 via-sky-500/12 to-indigo-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      { step: 1, ...INTRO_GENERATIVE_AI },
      { step: 2, ...INTRO_LARGE_LANGUAGE_MODELS },
      {
        step: 3,
        // TWO PLATFORMS, TWO NAMES — and the tile deliberately shows GOOGLE'S.
        // Google lists this course inside path 118 as "Prompt Design in Agent
        // Platform"; Credly issues the same skill badge as "Prompt Design in
        // Vertex AI Skill Badge" (hence the image filename, and the wording
        // printed on the artwork itself). The tile used to append Credly's name
        // in brackets after the course title; the owner removed that
        // parenthetical on 2026-09-11, so only the title below renders.
        //
        // DO NOT "fix" the title to match Credly. Renaming it would make the
        // card disagree with the Google path page it sits inside, which is the
        // issuer of the course. The destination is still communicated three
        // ways without any extra words: the Credly artwork (which reads "Prompt
        // Design in Vertex AI"), the amber skill-badge glow, and the "Verify in
        // Credly" pill. Credly's exact og:title is recorded in
        // scratchpad/google-skills-paths.json; Google Skills badge 27852046 is
        // the twin of the Credly copy linked here.
        title: "Prompt Design in Agent Platform",
        badge: credlyBadge(
          "328f785b-dc1b-4f73-9ed2-d9a8eb7c8e71",
          "prompt-design-in-vertex-ai",
        ),
      },
      {
        step: 4,
        title: "Responsible AI: Applying AI Principles with Google Cloud",
        badge: gsBadge(27852150, "responsible-ai-applying-ai-principles"),
      },
    ],
  },
  {
    // Added at the owner's request (2026-09-27). All 11 course badges
    // are on the public profile, the final two earned 2026-09-27. Google's
    // JSON-LD for this page carries `@id` /paths/434, but /paths/249 is the URL
    // the owner gave and the one that resolves to this path, so it is linked.
    id: "ce-google-skills-workspace-gemini-249",
    headingId: "ce-google-skills-workspace-gemini-249-heading",
    testId: "coursework-courses-workspace-gemini",
    titleLines: ["Google Workspace with Gemini", "11-Course Path"],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/249",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own path description, verbatim and
    // complete (two sentences; nothing is trimmed).
    description:
      "Google Workspace with Gemini provides customers with generative AI features in Google Workspace. In this learning path, you learn about the key features of Gemini and how they can be used to improve productivity and efficiency in Google Workspace.",
    totalCourses: 11,
    unitNoun: "Courses",
    gradient: "from-teal-600/20 via-sky-500/12 to-indigo-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    // Google's own order. Four courses are shared with path 4020 (same badge,
    // one const each); the other seven are new to this page.
    courses: [
      { step: 1, ...WORKSPACE_GEMINI_FOUNDATIONS },
      { step: 2, ...GEMINI_IN_GMAIL },
      { step: 3, title: "Gemini in Google Docs", badge: gsBadge(28255460, "gemini-in-google-docs") },
      { step: 4, title: "Gemini in Google Slides", badge: gsBadge(28256140, "gemini-in-google-slides") },
      { step: 5, ...GEMINI_IN_SHEETS },
      { step: 6, title: "Gemini in Google Meet", badge: gsBadge(28260465, "gemini-in-google-meet") },
      { step: 7, title: "Gemini in Google Chat", badge: gsBadge(28260752, "gemini-in-google-chat") },
      { step: 8, title: "Gemini in Google Drive", badge: gsBadge(28369521, "gemini-in-google-drive") },
      { step: 9, ...GEMINI_IN_VIDS },
      { step: 10, title: "Introduction to the Gemini App", badge: gsBadge(28409981, "intro-gemini-app") },
      { step: 11, title: "Gemini in Google Workspace Studio", badge: gsBadge(28410479, "gemini-in-google-workspace-studio") },
    ],
  },
  {
    // Added at the owner's request (2026-10-02). All 43 course badges
    // are on the public profile, the final ones earned 2026-10-02, and each
    // badge page was checked logged-out. Google's JSON-LD for this page carries
    // `@id` /paths/4293, but /paths/2480 is the URL the owner gave and the one
    // that resolves to this path, so it is linked.
    id: "ce-google-skills-ai-boost-bites-2480",
    headingId: "ce-google-skills-ai-boost-bites-2480-heading",
    testId: "coursework-courses-ai-boost-bites",
    titleLines: ["AI Boost Bites: Your Edge in the AI-Powered World", "43-Course Path"],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/2480",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own first sentence, verbatim, a
    // contiguous prefix (straight → typographic apostrophes only). Dropped:
    // sentences 2–5, which are promotional copy rather than a description
    // ("battle-tested strategies", "active transformation", "Unleash your
    // potential…") — the same call made for 4020's CTA.
    description:
      "In just 10 minutes per session, you’ll discover how Google’s own experts wield AI tools like Gemini, Gemini for Workspace, Gemini Notebook, and AI Studio.",
    totalCourses: 43,
    unitNoun: "Courses",
    gradient: "from-violet-600/20 via-blue-500/12 to-teal-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    // Google's order. Three courses are shared with path 4020 (same badge, one
    // const each); the other forty are new to this page. Titles keep Google's
    // wording; only straight quotes become typographic, as the art prints them.
    courses: [
      { step: 1, ...ABB_GEMINI_GEMS },
      { step: 2, ...ABB_CONTENT_GENERATION },
      { step: 3, title: "AI Boost Bites: Prompting like a Pro with Google Workspace", badge: gsBadge(28441286, "ai-boost-bites-prompting-like-a-pro-with-google-workspace") },
      { step: 4, ...ABB_TLDR_DOCS_DRIVE },
      { step: 5, title: "AI Boost Bites: Personalization with customized prompts", badge: gsBadge(28441476, "ai-boost-bites-personalization-with-customized-prompts") },
      { step: 6, title: "AI Boost Bites: Poke Holes in Your Strategy", badge: gsBadge(28441663, "ai-boost-bites-poke-holes-in-your-strategy") },
      { step: 7, title: "AI Boost Bites: Gemini Image-to-Sheets Hack", badge: gsBadge(28441835, "ai-boost-bites-gemini-image-to-sheets-hack") },
      { step: 8, title: "AI Boost Bites: Automate tasks with Gemini and Apps Script", badge: gsBadge(28442367, "ai-boost-bites-automate-tasks-with-gemini-and-apps-script") },
      { step: 9, title: "AI Boost Bites: Exec Summaries with Gemini Gems", badge: gsBadge(28442598, "ai-boost-bites-exec-summaries-with-gemini-gems") },
      { step: 10, title: "AI Boost Bites: Amplify Exec Voices with AI", badge: gsBadge(28443014, "ai-boost-bites-amplify-exec-voices-with-ai") },
      { step: 11, title: "AI Boost Bites: No-Code Sheets & Scripts", badge: gsBadge(28450022, "ai-boost-bites-no-code-sheets-scripts") },
      { step: 12, title: "AI Boost Bites: Gemini Slide Summaries", badge: gsBadge(28488141, "ai-boost-bites-gemini-slide-summaries") },
      { step: 13, title: "AI Boost Bites: Tame Your Inbox with AI", badge: gsBadge(28523953, "ai-boost-bites-tame-your-inbox-with-ai") },
      { step: 14, title: "AI Boost Bites: Create Docs in Seconds", badge: gsBadge(28524003, "ai-boost-bites-create-docs-in-seconds") },
      { step: 15, title: "AI Boost Bites: Email Content Creation", badge: gsBadge(28524043, "ai-boost-bites-email-content-creation") },
      { step: 16, title: "AI Boost Bites: Presentation Scripts with Gemini", badge: gsBadge(28524276, "ai-boost-bites-presentation-scripts-with-gemini") },
      { step: 17, title: "AI Boost Bites: Your Personal Feedback Agent", badge: gsBadge(28524346, "ai-boost-bites-your-personal-feedback-agent") },
      { step: 18, title: "AI Boost Bites: From Napkin Sketch to Functional App", badge: gsBadge(28524389, "ai-boost-bites-from-napkin-sketch-to-functional-app") },
      { step: 19, title: "AI Boost Bites: One-Click Campaign Visuals", badge: gsBadge(28538442, "ai-boost-bites-one-click-campaign-visuals") },
      { step: 20, title: "AI Boost Bites: Create Your Ultimate College Scouting Report", badge: gsBadge(28538848, "ai-boost-bites-create-your-ultimate-college-scouting-report") },
      { step: 21, title: "AI Boost Bites: Become a “Vibe DJ”", badge: gsBadge(28539243, "ai-boost-bites-become-a-vibe-dj") },
      { step: 22, title: "AI Boost Bites: Create Your Own Retro Arcade Game", badge: gsBadge(28539391, "ai-boost-bites-create-your-own-retro-arcade-game") },
      { step: 23, title: "AI Boost Bites: Guided Learning with Gemini", badge: gsBadge(28578713, "ai-boost-bites-guided-learning-with-gemini") },
      { step: 24, title: "AI Boost Bites: Create Your Own Productivity Tools", badge: gsBadge(28597756, "ai-boost-bites-create-your-own-productivity-tools") },
      { step: 25, title: "AI Boost Bites: Create a 3D Solar System", badge: gsBadge(28605833, "ai-boost-bites-create-a-3d-solar-system") },
      { step: 26, title: "AI Boost Bites: Build a Personalized Weather App", badge: gsBadge(28608722, "ai-boost-bites-build-a-personalized-weather-app") },
      { step: 27, title: "AI Boost Bites: Get Your Competitor’s Playbook in Minutes", badge: gsBadge(28608777, "ai-boost-bites-get-your-competitors-playbook-in-minutes") },
      { step: 28, title: "AI Boost Bites: Gamify Your Study Guides", badge: gsBadge(28608833, "ai-boost-bites-gamify-your-study-guides") },
      { step: 29, title: "AI Boost Bites: Your Personal AI Tutor", badge: gsBadge(28608882, "ai-boost-bites-your-personal-ai-tutor") },
      { step: 30, title: "AI Boost Bites: Turn Your Ideas into Animated Art", badge: gsBadge(28608941, "ai-boost-bites-turn-your-ideas-into-animated-art") },
      { step: 31, title: "AI Boost Bites: Animated Charts with Gemini", badge: gsBadge(28609012, "ai-boost-bites-animated-charts-with-gemini") },
      { step: 32, title: "AI Boost Bites: Make Any Big Purchase with Confidence", badge: gsBadge(28609085, "ai-boost-bites-make-any-big-purchase-with-confidence") },
      { step: 33, title: "AI Boost Bites: Supercharge Research with Gemini", badge: gsBadge(28609218, "ai-boost-bites-supercharge-research-with-gemini") },
      { step: 34, title: "AI Boost Bites: Streamline Event Planning with AI", badge: gsBadge(28609285, "ai-boost-bites-streamline-event-planning-with-ai") },
      { step: 35, title: "AI Boost Bites: Create the Perfect Portrait", badge: gsBadge(28609364, "ai-boost-bites-create-the-perfect-portrait") },
      { step: 36, title: "AI Boost Bites: Become an AI Art Director for Your World", badge: gsBadge(28609430, "ai-boost-bites-become-an-ai-art-director-for-your-world") },
      { step: 37, title: "AI Boost Bites: Become a Creative Mashup Artist", badge: gsBadge(28609496, "ai-boost-bites-become-a-creative-mashup-artist") },
      { step: 38, title: "AI Boost Bites: AI Magic in a Sheets Cell", badge: gsBadge(28609542, "ai-boost-bites-ai-magic-in-a-sheets-cell") },
      { step: 39, title: "AI Boost Bites: Talk to Your Data in Sheets", badge: gsBadge(28609607, "ai-boost-bites-talk-to-your-data-in-sheets") },
      { step: 40, title: "AI Boost Bites: Build Slides Fast with Gemini", badge: gsBadge(28609659, "ai-boost-bites-build-slides-fast-with-gemini") },
      { step: 41, title: "AI Boost Bites: Gemini Calendar Hacks in Gmail", badge: gsBadge(28609704, "ai-boost-bites-gemini-calendar-hacks-in-gmail") },
      { step: 42, title: "AI Boost Bites: Notes to Sheets with Gemini", badge: gsBadge(28609770, "ai-boost-bites-notes-to-sheets-with-gemini") },
      { step: 43, title: "AI Boost Bites: Advanced Analysis in Sheets", badge: gsBadge(28609833, "ai-boost-bites-advanced-analysis-in-sheets") },
    ],
  },
  {
    // Added at the owner's request (2026-10-04). All 21 course badges
    // are on the public profile, with Unlock Insights with Gemini Notebook
    // earned 2026-10-04, and each badge page checked logged-out.
    id: "ce-google-skills-city-hall-4243",
    headingId: "ce-google-skills-city-hall-4243-heading",
    testId: "coursework-courses-city-hall",
    titleLines: ["AI for City Hall", "21-Course Path"],
    issuer: "Google Skills",
    issuerShort: "Google Skills",
    date: "2026",
    url: "https://www.skills.google/paths/4243",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/google.png",
    tile: GOOGLE_SKILLS_TILE,
    // `description` arm 1 — Google's own sentences 1–3, a contiguous prefix
    // verbatim and unedited. Dropped: sentences 4–5 ("This path is your first
    // step…", Workspace prerequisite guidance).
    description:
      "The AI for City Hall path is intended to help small to mid-sized cities who are starting out on Google Cloud products become more proficient on collaboration and generative AI tools. Within this path, you will find courses on generative AI, specific modules to help you master our suite of Google Workspace products, as well as videos with quick tips to develop specific skills or tasks. AI presents an immediate opportunity to build capacity, enabling governments to serve their communities faster and more equitably.",
    totalCourses: 21,
    unitNoun: "Courses",
    gradient: "from-teal-600/20 via-blue-500/12 to-indigo-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    // Google's own order. Ten courses are shared with other paths (same badge,
    // shared consts where available); the other eleven are specified here.
    courses: [
      { step: 1, title: "Gen AI: Beyond the Chatbot", badge: gsBadge(27812324, "gen-ai-beyond-the-chatbot") },
      { step: 2, title: "Gen AI: Unlock Foundational Concepts", badge: gsBadge(27814445, "gen-ai-unlock-foundational-concepts") },
      { step: 3, title: "Gen AI: Navigate the Landscape", badge: gsBadge(27825264, "gen-ai-navigate-the-landscape") },
      { step: 4, title: "Gen AI Apps: Transform Your Work", badge: gsBadge(27846258, "gen-ai-apps-transform-your-work") },
      { step: 5, title: "Gen AI Agents: Transform Your Organization", badge: gsBadge(27847477, "gen-ai-agents-transform-your-organization") },
      { step: 6, ...WORKSPACE_GEMINI_FOUNDATIONS },
      { step: 7, ...GEMINI_IN_GMAIL },
      { step: 8, title: "Gemini in Google Docs", badge: gsBadge(28255460, "gemini-in-google-docs") },
      { step: 9, title: "Gemini in Google Slides", badge: gsBadge(28256140, "gemini-in-google-slides") },
      { step: 10, ...GEMINI_IN_SHEETS },
      { step: 11, title: "Gemini in Google Meet", badge: gsBadge(28260465, "gemini-in-google-meet") },
      { step: 12, title: "Gemini in Google Drive", badge: gsBadge(28369521, "gemini-in-google-drive") },
      { step: 13, ...GEMINI_IN_VIDS },
      { step: 14, title: "Unlock Insights with Gemini Notebook", badge: gsBadge(28634715, "unlock-insights-with-gemini-notebook") },
      { step: 15, title: "AI Boost Bites: Prompting like a Pro with Google Workspace", badge: gsBadge(28441286, "ai-boost-bites-prompting-like-a-pro-with-google-workspace") },
      { step: 16, title: "AI Boost Bites: Tame Your Inbox with AI", badge: gsBadge(28523953, "ai-boost-bites-tame-your-inbox-with-ai") },
      { step: 17, title: "AI Boost Bites: Gemini Calendar Hacks in Gmail", badge: gsBadge(28609704, "ai-boost-bites-gemini-calendar-hacks-in-gmail") },
      { step: 18, ...ABB_TLDR_DOCS_DRIVE },
      { step: 19, title: "AI Boost Bites: Exec Summaries with Gemini Gems", badge: gsBadge(28442598, "ai-boost-bites-exec-summaries-with-gemini-gems") },
      { step: 20, title: "AI Boost Bites: Amplify Exec Voices with AI", badge: gsBadge(28443014, "ai-boost-bites-amplify-exec-voices-with-ai") },
      { step: 21, title: "AI Boost Bites: Personalization with customized prompts", badge: gsBadge(28441476, "ai-boost-bites-personalization-with-customized-prompts") },
    ],
  },
];

export const CONTINUING_EDUCATION: readonly LearningPathData[] = [
  {
    id: "ce-stanford-xee100",
    headingId: "ce-stanford-xee100-heading",
    testId: "coursework-courses-stanford",
    titleLines: ["Introduction to Internet of Things", "5-Module Course"],
    issuer: "Stanford School of Engineering",
    issuerShort: "Stanford",
    date: "2026",
    url: "https://online.stanford.edu/courses/xee100-introduction-internet-things",
    urlLabel: "Course page",
    urlNoun: "course",
    // No `logo`: no Stanford asset exists in /public, none is downloaded and no
    // lockup is reconstructed. The panel's issuer row falls back to a neutral
    // BookOpen glyph; the cardinal XEE100 tile is the card's real mark.
    tile: STANFORD_TILE,
    ribbon: { emoji: "🌐", label: "IoT Skills" },
    // `description` arm 3 — an ATTRIBUTED SUMMARY, the only one on this page.
    // Stanford publishes no quotable paragraph for XEE100: the course page is a
    // spec sheet (title, school, faculty list, a bulleted "5 modules" list), so
    // arms 1 and 2 have nothing to trim. The connective prose is therefore
    // written here, and every fact in it is on that page — "Stanford School of
    // Engineering", the five module names (Cool Applications, Sensors, Embedded
    // Systems, Networking, Circuits) and the short-course framing.
    // "six Stanford faculty members will deliver an overview" is Stanford's OWN
    // wording, so it stays QUOTED AND ATTRIBUTED: their teaching team lists
    // Beth Pruitt at UC Santa Barbara, and writing the claim unattributed would
    // overstate it.
    description:
      "A Stanford School of Engineering short course. In Stanford's words, “six Stanford faculty members will deliver an overview” of the Internet of Things, across five modules spanning applications, sensors, embedded systems, networking and circuits.",
    totalCourses: 5,
    unitNoun: "Modules",
    gradient: "from-red-700/20 via-rose-600/12 to-amber-600/20",
    coursesLayout: "list",
    courses: [
      { step: 1, title: "Cool Applications" },
      { step: 2, title: "Sensors" },
      { step: 3, title: "Embedded Systems" },
      { step: 4, title: "Networking" },
      { step: 5, title: "Circuits" },
    ],
  },
];

// Claude Academy — six completed courses, each with a public completion badge
// and a working verification page.
//
// PLACEMENT. These were counted singles in group-ai until 2026-09-12, when the
// owner asked for "a separate section for Claude Academy just like Google
// Skills" and, asked directly whether they should still count, answered "Own
// section, not counted". They left AI_CERTIFICATES for this array on that
// instruction alone; every row's artwork, copy, links and controls came across
// unchanged. Being uncounted is a filing decision here, NOT a claim that these
// award nothing — see the two numbered reasons at the top of this block.
//
// ORDER — the owner's curated sequence, set 2026-09-12. THE ARRAY LITERAL IS
// THE ORDER; nothing sorts at runtime and no date is read. It is a SENIORITY
// PROGRESSION, not a timeline: the hands-on agentic-engineering course leads,
// then fluency, then human–agent teams, then the Cowork intro, and the two 101s
// close it. The dates run out of sequence in both directions to serve that —
// Sep 12 sits third, May 11 first, and the two oldest last. A newly completed
// course does NOT go first; where it lands is the owner's call. Any earlier
// wording claiming these are ordered by completion date is gone, not overridden
// — that rule still governs the singles in group-ai, and nothing else.
//
// BRAND: the academy rebranded to Claude Academy at academy.claude.com, so the
// retired anthropic.skilljar.com course pages and verify.skilljar.com/c/<code>
// certificates were swapped for academy.claude.com/courses/<slug> and
// academy.claude.com/verify/<token> on 2026-09-12. `/logos/anthropic.png`
// STAYS — the site ships no replacement wordmark and Anthropic PBC is still the
// issuing organisation, as its own footer says.
//
// SKILLJAR, KEPT AS A SECOND PROOF (owner, 2026-11-25: "Keep both"). The five
// courses completed BEFORE the move also hold an original
// verify.skilljar.com/c/<code> certificate, which is still public. They ride
// along as `certificateUrl` (see withSkilljar) and render as a separate
// "Certificate" link — the academy.claude.com /verify/ page stays the tile's
// primary destination. The six courses completed after the move have no
// Skilljar certificate and never will. Skilljar is server-rendered, so curl
// does discriminate here: a real code 200s with the owner's name and course,
// and a fabricated one — even one character off — 404s (checked 2026-11-25).
//
// NEVER link academy.claude.com/badges/<uuid>: those are the owner's private
// badge pages and redirect a logged-out visitor to /login. They are where the
// verify tokens came from, not something to publish. Five of them slipped in
// with the Sep 14–15 courses and were swapped for /verify/ URLs on 2026-11-25;
// data.test.ts now rejects any /badges/ link, so it cannot happen again.
//
// WHERE A TOKEN COMES FROM: open the badge on the signed-in dashboard
// (academy.claude.com/dashboard → Badges). Its "Add to LinkedIn" link carries
// the public URL, URL-encoded, as `certUrl`. Every EARNED course gets one; a
// course in a track that is not yet completed has none and keeps its
// /courses/<slug> page with `isVerifiable: false`.
//
// Both URL sets were confirmed logged-out in a real browser (this SPA is
// client-rendered, so curl returns an identical empty shell for a real URL and
// a fabricated one — a bogus 32-hex token 200s and renders "This completion
// badge couldn't be verified", which is the only discrimination that proves a
// token is genuine).
//
// The `ai-` ids and their `cert-ai-*` anchors are kept deliberately through the
// move: they are live deep links, and changing them would have altered the
// rendered rows, which this move was required not to do. The prefix carries NO
// meaning beyond that — it used to be what earned the amber AI Skills chip in
// CredentialRow, and since 2026-09-13 the `aiSkills` flag below says so
// outright, on these rows and on the Google Skills paths alike.
//
// GRADIENT COLOUR MAP — certificate artwork colour → card gradient.
// Every new Claude Academy certificate should reuse the gradient that matches
// its badge's dominant colour so the expanded wash is visually consistent.
//
//   Terra-cotta / orange badges  →  "from-orange-600/20 to-amber-600/20"
//     (Claude 101, Claude Code 101, AI Fluency, AI Capabilities and Limitations)
//   Green / sage badges          →  "from-emerald-600/20 to-teal-600/20"
//     (Claude Code in Action, Introduction to Claude Cowork)
//   Violet / purple badges       →  "from-indigo-600/20 to-violet-600/20"
//     (Building Effective Human Agent Teams)
//
function claudeBadge(slug: string, url: string, isVerifiable = true): CourseBadge {
  return {
    url,
    image: `/badges/claude-academy/${slug}-seal.webp`,
    kind: "completion",
    provider: "Claude Academy",
    ...(isVerifiable ? {} : { isVerifiable: false }),
  };
}

/** Attach a course's original Skilljar certificate (CourseBadge.certificateUrl)
 *  by its 12-character code. */
const withSkilljar = (badge: CourseBadge, code: string): CourseBadge => ({
  ...badge,
  certificateUrl: `https://verify.skilljar.com/c/${code}`,
});

export const CLAUDE_ACADEMY_TILE: IssuerTile = {
  tile: "bg-[#D97757]",
  wordmark: "Claude",
  code: "Academy",
  wordmarkFamily: "font-serif",
};

export const CLAUDE_ACADEMY_PATHS: readonly LearningPathData[] = [
  {
    id: "ce-claude-academy-platform",
    headingId: "ce-claude-academy-platform-heading",
    testId: "coursework-courses-claude-platform",
    titleLines: ["Claude Platform", "Developer Path"],
    issuer: "Claude Academy",
    issuerShort: "Claude Academy",
    date: "2026",
    url: "https://academy.claude.com/all?kind=course&product=api",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/claude.png",
    tile: CLAUDE_ACADEMY_TILE,
    description:
      "Learn to build on the Claude Platform from the ground up: API implementation, prompt engineering, tool use, RAG, agents, Model Context Protocol (MCP), and production deployment patterns across providers.",
    totalCourses: 1,
    unitNoun: "Course",
    gradient: "from-blue-600/20 via-indigo-500/10 to-purple-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      {
        step: 1,
        title: "Claude Platform 101",
        badge: claudeBadge(
          "claude-platform-101",
          "https://academy.claude.com/verify/3c4c3e6f631c31fa9bc2189ea22f693e",
        ),
      },
    ],
  },
  {
    id: "ce-claude-academy-code",
    headingId: "ce-claude-academy-code-heading",
    testId: "coursework-courses-claude-code",
    titleLines: ["Claude Code", "5-Course Track"],
    issuer: "Claude Academy",
    issuerShort: "Claude Academy",
    date: "2026",
    url: "https://academy.claude.com/all?kind=course&product=code",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/claude.png",
    tile: CLAUDE_ACADEMY_TILE,
    description:
      "An agentic coding tool that lives in your terminal. Learn what Claude Code is, how it works, and core workflows to run long, hands-off coding sessions you can trust with custom subagents, skills, and MCP tools.",
    totalCourses: 5,
    unitNoun: "Courses",
    gradient: "from-cyan-600/20 via-teal-500/10 to-emerald-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      {
        step: 1,
        title: "Claude Code 101",
        badge: withSkilljar(
          claudeBadge(
            "claude-code-101",
            "https://academy.claude.com/verify/906865ee77b53507c289141ed39e25f3",
          ),
          "gotmwte64yio",
        ),
      },
      {
        step: 2,
        title: "Claude Code in Action",
        badge: withSkilljar(
          claudeBadge(
            "claude-code-in-action",
            "https://academy.claude.com/verify/4d7c863adbe9b8db4d518c6800d494ea",
          ),
          "7nwu9ya84ew7",
        ),
      },
      {
        step: 3,
        title: "Introduction to Agent Skills",
        badge: claudeBadge(
          "introduction-to-agent-skills",
          "https://academy.claude.com/courses/introduction-to-agent-skills",
          false,
        ),
      },
      {
        step: 4,
        title: "Introduction to Subagents",
        badge: claudeBadge(
          "introduction-to-subagents",
          "https://academy.claude.com/courses/introduction-to-subagents",
          false,
        ),
      },
      {
        step: 5,
        title: "The AI-Native SDLC Playbook",
        badge: claudeBadge(
          "ai-native-sdlc-playbook",
          "https://academy.claude.com/courses/ai-native-sdlc-playbook",
          false,
        ),
      },
    ],
  },
  {
    id: "ce-claude-academy-cowork",
    headingId: "ce-claude-academy-cowork-heading",
    testId: "coursework-courses-claude-cowork",
    titleLines: ["Claude Cowork", "2-Course Track"],
    issuer: "Claude Academy",
    issuerShort: "Claude Academy",
    date: "2026",
    url: "https://academy.claude.com/all?kind=course&product=cowork",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/claude.png",
    tile: CLAUDE_ACADEMY_TILE,
    description:
      "Delegate multi-step work to Claude in Cowork: set up workspaces, run task loops, use plugins for research, documents, and browser tasks, and design effective human-agent team workflows with clear review loops.",
    totalCourses: 2,
    unitNoun: "Courses",
    gradient: "from-teal-600/20 via-emerald-500/10 to-cyan-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      {
        step: 1,
        title: "Introduction to Claude Cowork",
        badge: withSkilljar(
          claudeBadge(
            "introduction-to-claude-cowork",
            "https://academy.claude.com/verify/fcf45c0d8bd08cfbdfe1cda2716ed394",
          ),
          "3vve9s3naozo",
        ),
      },
      {
        step: 2,
        title: "Building Effective Human Agent Teams (Beta)",
        badge: claudeBadge(
          "building-effective-human-agent-teams",
          "https://academy.claude.com/verify/158250357ac93005cec8552388fb168a",
        ),
      },
    ],
  },
  {
    id: "ce-claude-academy-chat",
    headingId: "ce-claude-academy-chat-heading",
    testId: "coursework-courses-claude-ai",
    titleLines: ["Claude.ai", "6-Course Track"],
    issuer: "Claude Academy",
    issuerShort: "Claude Academy",
    date: "2026",
    url: "https://academy.claude.com/all?kind=course&product=chat",
    urlLabel: "Path page",
    urlNoun: "path",
    logo: "/logos/claude.png",
    tile: CLAUDE_ACADEMY_TILE,
    description:
      "Core Claude features, LLM mental models, and the 4D AI Fluency Framework: Delegation, Description, Discernment, and Diligence — collaborating with AI systems effectively, efficiently, and responsibly from everyday workflows to builder tasks.",
    totalCourses: 6,
    unitNoun: "Courses",
    gradient: "from-orange-600/20 via-amber-500/10 to-amber-600/20",
    aiSkills: true,
    coursesLayout: "badges",
    courses: [
      {
        step: 1,
        title: "Claude 101",
        badge: withSkilljar(
          claudeBadge(
            "claude-101",
            "https://academy.claude.com/verify/26fc2b7fb0801c5c6d8168316b99dcae",
          ),
          "bwxhr69okhdw",
        ),
      },
      {
        step: 2,
        title: "AI Capabilities and Limitations",
        badge: claudeBadge(
          "ai-capabilities-and-limitations",
          "https://academy.claude.com/verify/26ca031c24fcae649b974ae7694f7579",
        ),
      },
      {
        step: 3,
        title: "AI Fluency: Framework & Foundations",
        badge: withSkilljar(
          claudeBadge(
            "ai-fluency-framework-foundations",
            "https://academy.claude.com/verify/87cca4700437d5b08cdfc43b538849e0",
          ),
          "357mqg884cnc",
        ),
      },
      {
        step: 4,
        title: "AI Fluency for Builders",
        badge: claudeBadge(
          "ai-fluency-for-builders",
          "https://academy.claude.com/verify/04939e8d3b923085f10ae7c7ec4f10f5",
        ),
      },
      {
        step: 5,
        title: "AI Fluency for Creative Work",
        badge: claudeBadge(
          "ai-fluency-for-creative-work",
          "https://academy.claude.com/verify/ef379edff308acee623499bff41ab001",
        ),
      },
      {
        step: 6,
        title: "AI Fluency for Small Businesses",
        badge: claudeBadge(
          "ai-fluency-for-small-businesses",
          "https://academy.claude.com/verify/287a8617d394c54bb0f10065f4b98067",
        ),
      },
    ],
  },
];

const asPath = (p: LearningPathData): PathCredential => ({ kind: "path", ...p });

/** DISTINCT badge PAGES, not badge references. Across the paths
 *  there are course references but only distinct badges count. */
const distinctBadges = (paths: readonly LearningPathData[]) =>
  new Set(
    paths.flatMap((p) =>
      p.courses.flatMap((c) =>
        c.badge && c.badge.isVerifiable !== false ? [c.badge.url] : [],
      ),
    ),
  ).size;
const totalUnits = (paths: readonly LearningPathData[]) =>
  paths.reduce((n, p) => n + p.totalCourses, 0);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const GOOGLE_SKILLS_CREDENTIALS: CourseworkCredential[] = [
  { kind: "specialization", ...GEN_AI_LEADER_SPEC },
  ...LEARNING_PATHS.map(asPath),
];

const distinctGoogleBadges = new Set([
  ...LEARNING_PATHS.flatMap((p) =>
    p.courses.flatMap((c) =>
      c.badge && c.badge.isVerifiable !== false ? [c.badge.url] : [],
    ),
  ),
  ...GEN_AI_LEADER_SPEC.children.flatMap((c) => (c.badge ? [c.badge.credlyUrl] : [])),
]).size;

/** Coursework groups — practical completed courses and paths.
 *  Order: Claude Academy → Google Skills → Continuing Education. */
export const COURSEWORK_GROUPS: CourseworkGroupDef[] = [
  {
    id: "claude-academy",
    eyebrow: "Completed Learning Paths",
    title: "Claude Academy",
    icon: Bot,
    accent: COURSEWORK_ACCENT,
    countLabel: `${plural(CLAUDE_ACADEMY_PATHS.length, "learning path", "learning paths")} · ${plural(
      distinctBadges(CLAUDE_ACADEMY_PATHS),
      "course badge",
      "course badges",
    )}`,
    credentials: CLAUDE_ACADEMY_PATHS.map(asPath),
  },
  {
    id: "google-skills",
    eyebrow: "Completed Learning Paths",
    title: "Google Skills",
    icon: GraduationCap,
    accent: COURSEWORK_ACCENT,
    countLabel: `${plural(GOOGLE_SKILLS_CREDENTIALS.length, "learning path", "learning paths")} · ${plural(
      distinctGoogleBadges,
      "course badge",
      "course badges",
    )}`,
    categories: GOOGLE_SKILLS_CATEGORIES,
    credentials: GOOGLE_SKILLS_CREDENTIALS,
  },
  {
    id: "continuing-education",
    eyebrow: "Stanford School of Engineering",
    title: "Continuing Education",
    icon: BookOpen,
    accent: COURSEWORK_ACCENT,
    countLabel: `${plural(CONTINUING_EDUCATION.length, "short course", "short courses")} · ${plural(
      totalUnits(CONTINUING_EDUCATION),
      "module",
      "modules",
    )}`,
    credentials: CONTINUING_EDUCATION.map(asPath),
  },
];

/** All 7 sections across the page in the owner's curated sequence:
 *  1. AI Engineering & Agentic Systems
 *  2. Leadership & Project Management
 *  3. Software Testing & Quality Engineering
 *  4. Claude Academy
 *  5. Google Skills
 *  6. Continuing Education
 *  7. Engineering Foundations
 */
export const ALL_SECTIONS: CredentialGroupDef[] = [
  CREDENTIAL_GROUPS[0], // 1. AI Engineering & Agentic Systems (group-ai)
  CREDENTIAL_GROUPS[1], // 2. Leadership & Project Management (group-leadership)
  CREDENTIAL_GROUPS[2], // 3. Software Testing & Quality Engineering (group-testing)
  COURSEWORK_GROUPS[0], // 4. Claude Academy (claude-academy)
  COURSEWORK_GROUPS[1], // 5. Google Skills (google-skills)
  COURSEWORK_GROUPS[2], // 6. Continuing Education (continuing-education)
  CREDENTIAL_GROUPS[3], // 7. Engineering Foundations (group-engineering)
];
