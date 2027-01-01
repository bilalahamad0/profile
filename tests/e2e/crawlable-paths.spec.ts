import { test, expect } from '@playwright/test';

/**
 * Every root-relative path a page ships must resolve on this site.
 *
 * Googlebot doesn't only follow links: it also lifts URL-looking strings out
 * of each page's inline RSC payload (`self.__next_f`) and crawls them. A blog
 * post that wrote the Raspberry Pi's endpoint as `/status` in a table cell
 * reached the payload as the bare string "/status", so Google crawled
 * bilalahamad.com/status and reported a "Not found (404)" (Search Console,
 * 2026-12). Writing another host's path as prose (`GET /status`) or linking it
 * by name keeps it out of this check.
 *
 * /_next/ (build assets, always present) and /api/ (robots.txt Disallow, so
 * never crawled) are skipped.
 */

const PATH_STRING = /\\"(\/[A-Za-z0-9][A-Za-z0-9._~%/-]*)\\"/g;

test.describe('crawlable paths', () => {
  test('every path string in a page payload resolves (200 or a redirect)', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(pages.length).toBeGreaterThan(0);

    const foundOn = new Map<string, string>();
    for (const page of pages) {
      const html = await (await request.get(page)).text();
      for (const [, path] of html.matchAll(PATH_STRING)) {
        if (path.startsWith('/_next/') || path.startsWith('/api/')) continue;
        if (!foundOn.has(path)) foundOn.set(path, page);
      }
    }

    const broken: string[] = [];
    for (const [path, page] of foundOn) {
      const res = await request.head(path, { maxRedirects: 0 });
      if (![200, 301, 308].includes(res.status())) broken.push(`${path} → ${res.status()} (from ${page})`);
    }
    expect(broken, 'Reword the text, link it by name, or add a redirect in src/lib/retired-urls.ts').toEqual([]);
  });
});
