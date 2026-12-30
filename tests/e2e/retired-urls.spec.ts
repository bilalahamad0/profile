import { test, expect } from '@playwright/test';
import { MOVED_URLS, REMOVED_URLS } from '../../src/lib/retired-urls';

/**
 * What Googlebot gets when it re-crawls a URL the site no longer serves
 * (GSC "Not found (404)", 2026-12). Each moved URL must answer with a single
 * permanent redirect whose target serves 200: no chains, no redirect to a 404.
 * The unit test (src/lib/retired-urls.test.ts) keeps the list complete
 * against git history; this checks the live server actually behaves that way.
 */
test.describe('retired URLs', () => {
  test('every moved URL 308s straight to a URL that serves 200', async ({ request }) => {
    for (const { source, destination } of MOVED_URLS) {
      const hop = await request.get(source, { maxRedirects: 0 });
      expect(hop.status(), source).toBe(308);
      expect(new URL(hop.headers()['location'], 'http://localhost').pathname, source).toBe(destination);

      const landed = await request.head(destination, { maxRedirects: 0 });
      expect(landed.status(), `${source} → ${destination}`).toBe(200);
    }
  });

  test('every removed URL is a plain 404', async ({ request }) => {
    for (const url of REMOVED_URLS) {
      const res = await request.get(url, { maxRedirects: 0 });
      expect(res.status(), url).toBe(404);
    }
  });
});
