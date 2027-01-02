import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import crypto from "node:crypto";
import { fetchGaMetric, fetchGaMetrics, resolveGaAccessToken } from "./ga4";

const fetchMock = vi.fn<typeof fetch>();
const originalFetch = globalThis.fetch;

describe("ga4 helper", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    delete process.env.GA_OAUTH_CLIENT_ID;
    delete process.env.GA_OAUTH_CLIENT_SECRET;
    delete process.env.GA_OAUTH_REFRESH_TOKEN;
    delete process.env.GA_SERVICE_ACCOUNT_JSON;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  it("throws when no GA credentials are configured", async () => {
    await expect(resolveGaAccessToken()).rejects.toThrow("no GA credentials configured");
  });

  it("exchanges OAuth refresh token when OAuth env vars are set", async () => {
    process.env.GA_OAUTH_CLIENT_ID = "cid";
    process.env.GA_OAUTH_CLIENT_SECRET = "csec";
    process.env.GA_OAUTH_REFRESH_TOKEN = "rtok";

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ access_token: "oauth-token-123" }), { status: 200 })
    );

    const token = await resolveGaAccessToken();
    expect(token).toBe("oauth-token-123");
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("https://oauth2.googleapis.com/token");
  });

  it("falls back to service-account JWT when only GA_SERVICE_ACCOUNT_JSON is set", async () => {
    const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ type: "pkcs8", format: "pem" }) as string;
    process.env.GA_SERVICE_ACCOUNT_JSON = Buffer.from(
      JSON.stringify({ client_email: "sa@example.iam.gserviceaccount.com", private_key: pem })
    ).toString("base64");

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ access_token: "sa-token-456" }), { status: 200 })
    );

    const token = await resolveGaAccessToken();
    expect(token).toBe("sa-token-456");
  });

  it("fetches GA4 report metrics and handles missing/failing responses", async () => {
    expect(await fetchGaMetrics({ propertyId: "", startDate: "2025-01-01", metrics: ["totalUsers"] })).toBeNull();
    expect(await fetchGaMetric(undefined, "totalUsers")).toBeNull();

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ rows: [{ metricValues: [{ value: "312" }, { value: "48" }] }] }),
        { status: 200 }
      )
    );

    const metrics = await fetchGaMetrics({
      propertyId: "532067997",
      startDate: "2025-01-01",
      metrics: ["totalUsers", "activeUsers"],
      accessToken: "pre-token",
    });
    expect(metrics).toEqual({ totalUsers: 312, activeUsers: 48 });

    fetchMock.mockResolvedValueOnce(new Response("unauthorized", { status: 403 }));
    expect(await fetchGaMetric("532067997", "totalUsers", "2025-01-01", "bad-token")).toBeNull();
  });
});
