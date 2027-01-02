import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHROME_STORE_URL,
  EDGE_CATALOG_API_URL,
  FIREFOX_AMO_API_URL,
  WARN_SIGNUP_ENDPOINT,
  fetchAdhanCeUserStats,
  fetchHomeStretchUserStats,
  fetchWarnUserStats,
  getProjectUsersMap,
  parseChromeStoreHtml,
} from "./project-users";

const fetchMock = vi.fn<typeof fetch>();
const originalFetch = globalThis.fetch;

describe("project-users", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    delete process.env.HOME_STRETCH_GA_PROPERTY_ID;
    delete process.env.GA_OAUTH_CLIENT_ID;
    delete process.env.GA_OAUTH_CLIENT_SECRET;
    delete process.env.GA_OAUTH_REFRESH_TOKEN;
    delete process.env.GA_SERVICE_ACCOUNT_JSON;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  it("parses Chrome Web Store HTML with nested tags", () => {
    const html = `
      <div>Adhan Focus: Muslim Prayer Times &amp; Auto-Pause</div>
      <div><span>26</span> users</div>
      <div>Version</div><div>2.1.6</div>
    `;
    expect(parseChromeStoreHtml(html)).toEqual({
      browser: "Chrome",
      users: 26,
      unitLabel: "users",
      version: "2.1.6",
    });

    expect(parseChromeStoreHtml("<div>No user count here</div>")).toBeNull();
  });

  it("fetches WARN visitors and email subscribers", async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === `${WARN_SIGNUP_ENDPOINT}?action=views`) {
        return new Response(JSON.stringify({ ok: true, count: 101 }), { status: 200 });
      }
      if (url === WARN_SIGNUP_ENDPOINT) {
        return new Response(JSON.stringify({ count: 3 }), { status: 200 });
      }
      return new Response("not found", { status: 404 });
    });

    const stats = await fetchWarnUserStats();
    expect(stats).toMatchObject({
      projectId: "warn",
      totalUsers: 101,
      activeUsers: null,
      primaryLabel: "visitors",
      secondaryLabel: "subscribers",
      secondaryCount: 3,
      status: "live",
    });
  });

  it("aggregates live user counts across Chrome, Firefox, and Edge for adhan-ce", async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === CHROME_STORE_URL) {
        return new Response("<div>26 users</div><div>Version</div><div>2.1.6</div>", { status: 200 });
      }
      if (url === FIREFOX_AMO_API_URL) {
        return new Response(
          JSON.stringify({ average_daily_users: 8, current_version: { version: "2.1.6" } }),
          { status: 200 }
        );
      }
      if (url === EDGE_CATALOG_API_URL) {
        return new Response(
          JSON.stringify({ activeInstallCount: 16, version: "2.1.6", averageRating: 5, ratingCount: 1 }),
          { status: 200 }
        );
      }
      return new Response("not found", { status: 404 });
    });

    const stats = await fetchAdhanCeUserStats();
    expect(stats.status).toBe("live");
    expect(stats.activeUsers).toBe(50);
    expect(stats.stores?.Chrome?.users).toBe(26);
    expect(stats.stores?.Firefox?.users).toBe(8);
    expect(stats.stores?.Edge?.users).toBe(16);
  });

  it("returns unconfigured for home-stretch without HOME_STRETCH_GA_PROPERTY_ID and queries GA4 when configured", async () => {
    expect(await fetchHomeStretchUserStats()).toMatchObject({
      projectId: "home-stretch",
      totalUsers: null,
      activeUsers: null,
      status: "unconfigured",
    });

    process.env.HOME_STRETCH_GA_PROPERTY_ID = "999888777";
    process.env.GA_OAUTH_CLIENT_ID = "cid";
    process.env.GA_OAUTH_CLIENT_SECRET = "csec";
    process.env.GA_OAUTH_REFRESH_TOKEN = "rtok";

    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "https://oauth2.googleapis.com/token") {
        return new Response(JSON.stringify({ access_token: "tok" }), { status: 200 });
      }
      if (url.includes("/properties/999888777:runReport")) {
        return new Response(JSON.stringify({ rows: [{ metricValues: [{ value: "42" }] }] }), {
          status: 200,
        });
      }
      return new Response("not found", { status: 404 });
    });

    const live = await fetchHomeStretchUserStats();
    expect(live).toMatchObject({
      projectId: "home-stretch",
      totalUsers: 42,
      activeUsers: 42,
      status: "live",
    });
  });

  it("handles upstream outages gracefully in getProjectUsersMap", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    const map = await getProjectUsersMap();
    expect(map.warn.status).toBe("unavailable");
    expect(map["adhan-ce"].status).toBe("unavailable");
    expect(map["home-stretch"].status).toBe("unconfigured");
  });
});
