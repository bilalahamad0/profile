import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const fetchMock = vi.fn<typeof fetch>();
const originalFetch = globalThis.fetch;

describe("GET /api/project-users", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.HOME_STRETCH_GA_PROPERTY_ID;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  it("returns consolidated live user metrics with CDN cache headers", async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("action=views")) {
        return new Response(JSON.stringify({ ok: true, count: 101 }), { status: 200 });
      }
      if (url.includes("script.google.com")) {
        return new Response(JSON.stringify({ count: 3 }), { status: 200 });
      }
      if (url.includes("chromewebstore.google.com")) {
        return new Response("<span>26</span> users", { status: 200 });
      }
      if (url.includes("addons.mozilla.org")) {
        return new Response(
          JSON.stringify({ average_daily_users: 8, current_version: { version: "2.1.6" } }),
          { status: 200 }
        );
      }
      if (url.includes("microsoftedge.microsoft.com")) {
        return new Response(
          JSON.stringify({ activeInstallCount: 16, version: "2.1.6" }),
          { status: 200 }
        );
      }
      return new Response("not found", { status: 404 });
    });

    const res = await GET(new Request("https://bilalahamad.com/api/project-users"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe(
      "public, s-maxage=3600, stale-while-revalidate=7200"
    );

    const data = await res.json();
    expect(data.warn).toMatchObject({ totalUsers: 101, secondaryCount: 3, status: "live" });
    expect(data["adhan-ce"]).toMatchObject({ activeUsers: 50, status: "live" });
    expect(data["home-stretch"]).toMatchObject({ status: "unconfigured" });
  });
});
