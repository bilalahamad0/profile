import { test, expect } from '@playwright/test';

/**
 * Guards the /ai -> /projects merge (2026-08).
 *
 * Two things here are load-bearing and easy to break silently:
 *  1. /ai#adhan-ce was published (it was linked from
 *     content/blog/adhan-caster-extension-story.mdx and shared externally), so
 *     that URL must keep resolving to something that actually contains
 *     #adhan-ce. The post itself now links /projects#adhan-ce directly, so
 *     crawlers never follow an internal redirect.
 *  2. The AI metrics are fed by the weekly `update-ai-metrics.yml` Action, and
 *     they must stay server-rendered (ATS / crawler requirement), not fetched
 *     on the client.
 */

const AI_PROJECT_IDS = ['warn', 'adhan', 'tmo', 'adhan-ce', 'home-stretch', 'civics-128'];

test.describe('AI Lab merged into /projects', () => {
  test('/ai permanently redirects to /projects', async ({ page }) => {
    const response = await page.goto('/ai');
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe('/projects');

    // Must be a permanent redirect (Next emits 308 for `permanent: true`) so the
    // indexed /ai URL's ranking transfers rather than being treated as temporary.
    const chain = response?.request().redirectedFrom();
    expect(chain, '/ai should have been reached via a redirect').toBeTruthy();
    const redirectResponse = await chain!.response();
    expect(redirectResponse?.status()).toBe(308);
  });

  test('the published blog link /ai#adhan-ce lands on a real anchor', async ({ page }) => {
    await page.goto('/ai#adhan-ce');
    // Browsers carry the fragment across a fragment-less redirect target.
    expect(page.url()).toContain('/projects#adhan-ce');
    const target = page.locator('#adhan-ce');
    await expect(target).toBeAttached();
    await expect(target).toContainText('Adhan Focus');
  });

  test('the blog post links the project card directly, not via the /ai redirect', async ({ page }) => {
    await page.goto('/blog/adhan-caster-extension-story');
    await expect(page.getByRole('link', { name: 'AI Lab breakdown' })).toHaveAttribute(
      'href',
      'https://bilalahamad.com/projects#adhan-ce',
    );
    await expect(page.locator('a[href*="bilalahamad.com/ai#"]')).toHaveCount(0);
  });

  test('the AI Lab section and every project row are server-rendered', async ({ request }) => {
    // Read the raw HTML: no JS runs, so anything found here is in the static
    // markup a crawler or ATS parser sees.
    const html = await (await request.get('/projects')).text();

    expect(html).toContain('id="ai-lab"');
    expect(html).toContain('Metrics at a Glance');
    expect(html).toContain('AI Build Breakdown');

    for (const id of AI_PROJECT_IDS) {
      expect(html, `${id} card anchor missing from static HTML`).toContain(`id="${id}"`);
    }

    // Deprecated project "Portfolio: bilalahamad.com" (id="profile") must be absent from /projects SSR HTML & JSON-LD
    expect(html).not.toContain('id="profile"');
    expect(html).not.toContain('Portfolio: bilalahamad.com');

    // Per-project AI detail that only existed on /ai before the merge.
    expect(html).toContain('Claude Code');
    expect(html).toContain('Before AI');
    expect(html).toContain('After AI');
  });

  test('deprecates Portfolio: bilalahamad.com from Projects tab UI, filters, stats, and AI Lab', async ({ page, request }) => {
    // Navigate via the website header's Projects tab
    await page.goto('/');
    await page.locator('nav[aria-label="Main navigation"] a[href="/projects"]').click();
    await expect(page).toHaveURL(/\/projects$/);

    // Every active card is rendered; deprecated #profile card and title are absent
    for (const id of AI_PROJECT_IDS) {
      await expect(page.locator(`#${id}`)).toBeAttached();
    }
    await expect(page.locator('#profile')).toHaveCount(0);
    await expect(page.getByText('Portfolio: bilalahamad.com')).toHaveCount(0);

    // Header stats match the 6 active projects (5 with live demos)
    await expect(page.getByText('Public Repos').locator('..')).toContainText('6+');
    await expect(page.getByText('Deployed Live').locator('..')).toContainText('5');

    // Filtering "Web & DevOps" shows only Home Stretch Workouts & USCIS 128 Civics Test Master
    await page.getByRole('button', { name: 'Web & DevOps' }).click();
    await expect(page.locator('#home-stretch')).toBeVisible();
    await expect(page.locator('#civics-128')).toBeVisible();
    await expect(page.locator('#profile')).toHaveCount(0);
    await expect(page.locator('article')).toHaveCount(2);

    await page.getByRole('button', { name: 'All' }).click();
    await expect(page.locator('article')).toHaveCount(6);

    // AI Lab section reflects 6 active systems and has no broken #profile link
    const aiLab = page.locator('#ai-lab');
    await expect(aiLab).toContainText('6');
    await expect(aiLab.locator('a[href="#profile"]')).toHaveCount(0);

    // Every anchor link inside the Metrics at a Glance table points to a rendered card
    const rowLinks = aiLab.locator('table a[href^="#"]');
    const rowCount = await rowLinks.count();
    expect(rowCount).toBe(AI_PROJECT_IDS.length);
    for (let i = 0; i < rowCount; i++) {
      const href = await rowLinks.nth(i).getAttribute('href');
      expect(href).toBeTruthy();
      await expect(page.locator(href!)).toBeAttached();
    }

    // /llms.txt also omits the deprecated project
    const llmsTxt = await (await request.get('/llms.txt')).text();
    expect(llmsTxt).not.toContain('Portfolio: bilalahamad.com');
  });

  test('legacy /projects#profile and ?project=profile links load gracefully without rendering deprecated card', async ({ page }) => {
    const hashResponse = await page.goto('/projects#profile');
    expect(hashResponse?.status()).toBe(200);
    await expect(page.locator('#profile')).toHaveCount(0);
    await expect(page.getByText('Portfolio: bilalahamad.com')).toHaveCount(0);

    const queryResponse = await page.goto('/projects?project=profile');
    expect(queryResponse?.status()).toBe(200);
    await expect(page.locator('#profile')).toHaveCount(0);
    await expect(page.getByText('Portfolio: bilalahamad.com')).toHaveCount(0);
  });

  test('metrics table rows jump to their project card', async ({ page }) => {
    await page.goto('/projects');
    const row = page.locator('#ai-lab a[href="#adhan-ce"]').first();
    await expect(row).toBeAttached();
    const homeStretchRow = page.locator('#ai-lab a[href="#home-stretch"]').first();
    await expect(homeStretchRow).toBeAttached();
    const civicsRow = page.locator('#ai-lab a[href="#civics-128"]').first();
    await expect(civicsRow).toBeAttached();
  });

  test('USCIS 128 Civics Test Master card renders with live app facade, links, and AI breakdown', async ({ page }) => {
    await page.goto('/projects#civics-128');
    const card = page.locator('#civics-128');
    await expect(card).toBeVisible();
    await expect(card).toContainText('USCIS 128 Civics Test Master');
    await expect(card.locator('a[href="https://github.com/bilalahamad0/civics_128_app"]')).toBeVisible();
    await expect(card.locator('a[href="https://bilalahamad.com/architecture/civics-128.html"]')).toBeVisible();
    await expect(card.locator('a[href="https://civics-128-app.pages.dev/"]')).toBeVisible();
    await expect(card.locator('a[href="/blog/civics-128-story"]')).toBeVisible();
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator('iframe[src="https://civics-128-app.pages.dev/"]')).toBeAttached();
  });

  test('AI Lab is gone from the primary navigation', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.locator('nav[aria-label="Main navigation"] a[href="/ai"]')).toHaveCount(0);
    await expect(page.locator('footer a[href="/ai"]')).toHaveCount(0);
  });
});
