import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import sitemap from "@/app/sitemap";
import { MOVED_URLS, REMOVED_URLS } from "./retired-urls";

/**
 * Guards the rule in retired-urls.ts: no URL the site has ever served may turn
 * into an unexplained 404. Google re-crawls every URL it has discovered, and
 * on 2026-12-23 one renamed image and two deleted ones did exactly that
 * (Search Console "Not found (404)", reported a week later).
 *
 * The history check reads git, so it is only as complete as the clone. CI's
 * unit job checks out full history (fetch-depth: 0) for this reason.
 */

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, "src/app");
const PUBLIC_DIR = path.join(ROOT, "public");
const BLOG_DIR = path.join(ROOT, "content/blog");

/** The app lived under resume-site/ until 2026-05; same URLs, older paths. */
const HISTORY_PATHS = ["public", "src/app", "app", "content/blog"].flatMap((p) => [p, `resume-site/${p}`]);

/** Same rule as getAllPosts() in src/lib/blog.ts. */
const blogSlug = (file: string) => file.replace(/\.mdx$/, "").replace(/[^a-zA-Z0-9-]/g, "");

/**
 * The URL a page or route file is served at, or null for one with no fixed
 * URL (a dynamic `[param]` or private `_folder` segment). Route groups
 * `(name)` and parallel-route slots `@name` don't appear in the URL.
 */
function routeUrl(dirInApp: string): string | null {
  const segments = dirInApp.split("/").filter((s) => s && !/^\(.*\)$/.test(s) && !s.startsWith("@"));
  if (segments.some((s) => s.startsWith("[") || s.startsWith("_"))) return null;
  return `/${segments.join("/")}`;
}

/** Every fixed URL the App Router serves today, pages and route handlers alike. */
function currentRoutes(dir = APP_DIR): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return currentRoutes(full);
    if (!/^(page|route)\.(tsx?|jsx?|mdx)$/.test(entry.name)) return [];
    const url = routeUrl(path.relative(APP_DIR, dir).split(path.sep).join("/"));
    return url ? [url] : [];
  });
}

const ROUTES = new Set(currentRoutes());

const isFileIn = (dir: string, rel: string) => {
  const full = path.join(dir, rel);
  return full.startsWith(dir + path.sep) && existsSync(full) && statSync(full).isFile();
};

/** Whether the site answers this URL with content today (not a redirect). */
function isServed(url: string): boolean {
  if (ROUTES.has(url)) return true;
  const rel = url.slice(1);
  if (rel && isFileIn(PUBLIC_DIR, rel)) return true;
  const post = url.match(/^\/blog\/([^/]+)$/);
  if (post && readdirSync(BLOG_DIR).some((f) => f.endsWith(".mdx") && blogSlug(f) === post[1])) return true;
  // Metadata files at the app root: favicon.ico, icon.png, apple-icon.png.
  return /^\/[^/]+\.(ico|png|jpe?g|svg)$/.test(url) && isFileIn(APP_DIR, rel);
}

/** The URL a repo path was served at, or null if it never had one. */
function urlOf(repoPath: string): string | null {
  const p = repoPath.replace(/^resume-site\//, "");
  if (p.startsWith("public/")) return `/${p.slice("public/".length)}`;
  const post = p.match(/^content\/blog\/([^/]+\.mdx)$/);
  if (post) return `/blog/${blogSlug(post[1])}`;
  const route = p.match(/^(?:src\/)?app\/(?:(.*)\/)?(?:page|route)\.(?:tsx?|jsx?|mdx)$/);
  if (route) return routeUrl(route[1] ?? "");
  const metadata = p.match(/^(?:src\/)?app\/([^/]+\.(?:ico|png|jpe?g|svg))$/);
  return metadata ? `/${metadata[1]}` : null;
}

const git = (...args: string[]) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();

/** URL → the commit that removed it, for every file deleted or renamed away. */
function removedInHistory(): Map<string, string> {
  const log = git("log", "--diff-filter=DR", "-M", "--name-status", "--format=@%h", "HEAD", "--", ...HISTORY_PATHS);
  const removed = new Map<string, string>();
  let commit = "";
  for (const line of log.split("\n")) {
    if (line.startsWith("@")) {
      commit = line.slice(1);
      continue;
    }
    const [status, oldPath] = line.split("\t");
    if (!status || !oldPath) continue;
    const url = urlOf(oldPath);
    // git log is newest-first; keep the most recent removal of each URL.
    if (url && !removed.has(url)) removed.set(url, commit);
  }
  return removed;
}

const SOURCES = MOVED_URLS.map((m) => m.source);
const RETIRED = new Set([...SOURCES, ...REMOVED_URLS]);

describe("retired URLs", () => {
  it("maps repo paths to the URLs they were served at", () => {
    expect(urlOf("public/io/google-2022.png")).toBe("/io/google-2022.png");
    expect(urlOf("resume-site/public/io/badge_2024.svg")).toBe("/io/badge_2024.svg");
    expect(urlOf("content/blog/adhan-caster-story.mdx")).toBe("/blog/adhan-caster-story");
    expect(urlOf("resume-site/src/app/skills/page.tsx")).toBe("/skills");
    expect(urlOf("src/app/page.tsx")).toBe("/");
    expect(urlOf("src/app/(marketing)/about/page.tsx")).toBe("/about");
    expect(urlOf("src/app/llms.txt/route.ts")).toBe("/llms.txt");
    expect(urlOf("src/app/favicon.ico")).toBe("/favicon.ico");
    expect(urlOf("src/app/blog/[slug]/page.tsx")).toBeNull();
    expect(urlOf("src/app/certifications/data.ts")).toBeNull();
    expect(urlOf("src/components/v2/BentoGridV2.tsx")).toBeNull();
  });

  it("every URL removed in git history is served, redirected or listed as removed", () => {
    const removed = removedInHistory();
    if (git("rev-parse", "--is-shallow-repository") === "false") {
      // A full history has removals; finding none means the scan is broken,
      // not that the site is clean.
      expect(removed.size).toBeGreaterThan(0);
    }
    const unexplained = [...removed]
      .filter(([url]) => !isServed(url) && !RETIRED.has(url))
      .map(([url, commit]) => `${url} (removed in ${commit})`);
    expect(
      unexplained,
      "Add each to MOVED_URLS (with its new URL) or REMOVED_URLS in src/lib/retired-urls.ts",
    ).toEqual([]);
  });

  it("redirects land on a URL the site serves", () => {
    for (const { source, destination } of MOVED_URLS) {
      expect(isServed(destination), `${source} → ${destination}, which is not served`).toBe(true);
    }
  });

  it("no retired URL is still served", () => {
    // Redirects run before the filesystem, so a live file or page at a source
    // would become unreachable. A served REMOVED entry is simply stale.
    for (const url of RETIRED) expect(isServed(url), `${url} is listed as retired but still served`).toBe(false);
  });

  it("has exact paths, no duplicates and no redirect chains", () => {
    for (const url of [...RETIRED, ...MOVED_URLS.map((m) => m.destination)]) {
      // Path-to-regexp gives `:` `*` `?` `+` `(` `)` meaning in a source.
      expect(url, url).toMatch(/^\/[A-Za-z0-9._\/-]*$/);
    }
    expect(new Set(SOURCES).size).toBe(SOURCES.length);
    expect(RETIRED.size).toBe(SOURCES.length + REMOVED_URLS.length);
    for (const { source, destination } of MOVED_URLS) {
      expect(RETIRED.has(destination), `${source} → ${destination} is itself retired`).toBe(false);
    }
  });

  it("next.config.ts registers every move as a permanent redirect", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    for (const { source, destination } of MOVED_URLS) {
      expect(
        redirects.find((r) => r.source === source && !r.has),
        source,
      ).toMatchObject({ destination, permanent: true });
    }
  });

  it("the sitemap lists no retired URL", () => {
    const paths = sitemap().map((r) => new URL(r.url).pathname);
    for (const url of RETIRED) expect(paths).not.toContain(url);
  });
});
