import crypto from "node:crypto";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/analytics.readonly";

function base64url(input: string): string {
  return Buffer.from(input).toString("base64url");
}

async function tokenFromResponse(res: Response, label: string): Promise<string> {
  if (!res.ok) throw new Error(`${label} token exchange failed: ${res.status}`);
  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error(`${label}: no access_token in response`);
  return json.access_token;
}

/** OAuth refresh-token flow — authenticates as the GA property owner. */
async function getOAuthToken(
  clientId: string,
  clientSecret: string,
  refreshToken: string
): Promise<string> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(8000),
  });
  return tokenFromResponse(res, "oauth");
}

/** Service-account JWT flow (fallback). */
async function getServiceAccountToken(clientEmail: string, privateKey: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(
    JSON.stringify({ iss: clientEmail, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 })
  );
  const signature = crypto
    .createSign("RSA-SHA256")
    .update(`${header}.${claim}`)
    .sign(privateKey)
    .toString("base64url");

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claim}.${signature}`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  return tokenFromResponse(res, "service-account");
}

/**
 * Resolve a Google Analytics Data API access token using OAuth refresh credentials
 * first, falling back to a base64-encoded service account key.
 */
export async function resolveGaAccessToken(): Promise<string> {
  const clientId = process.env.GA_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GA_OAUTH_CLIENT_SECRET;
  const refreshToken = process.env.GA_OAUTH_REFRESH_TOKEN;
  if (clientId && clientSecret && refreshToken) {
    return getOAuthToken(clientId, clientSecret, refreshToken);
  }

  const encodedKey = process.env.GA_SERVICE_ACCOUNT_JSON;
  if (encodedKey) {
    const sa = JSON.parse(Buffer.from(encodedKey, "base64").toString("utf8")) as {
      client_email: string;
      private_key: string;
    };
    return getServiceAccountToken(sa.client_email, sa.private_key);
  }

  throw new Error("no GA credentials configured");
}

export type GaReportOptions = {
  propertyId: string;
  startDate: string;
  endDate?: string;
  metrics: string[];
  accessToken?: string;
};

/**
 * Query a single-date-range GA4 Data API `runReport` and return numeric values
 * keyed by the requested metric names, or `null` when unconfigured or failed.
 */
export async function fetchGaMetrics({
  propertyId,
  startDate,
  endDate = "today",
  metrics,
  accessToken,
}: GaReportOptions): Promise<Record<string, number> | null> {
  if (!propertyId || metrics.length === 0) return null;

  try {
    const token = accessToken ?? (await resolveGaAccessToken());
    const res = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRanges: [{ startDate, endDate }],
          metrics: metrics.map((name) => ({ name })),
        }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res.ok) {
      console.error(`ga4: runReport failed for ${propertyId}`, res.status);
      return null;
    }

    const data = (await res.json()) as {
      rows?: Array<{ metricValues?: Array<{ value?: string }> }>;
    };
    const values = data.rows?.[0]?.metricValues ?? [];
    const out: Record<string, number> = {};
    metrics.forEach((name, idx) => {
      const n = Number(values[idx]?.value ?? 0);
      if (Number.isFinite(n)) out[name] = n;
    });
    return out;
  } catch (error) {
    console.error(`ga4: fetch failed for ${propertyId}`, error);
    return null;
  }
}

/** Fetch a single numeric GA4 metric for a property, or `null` if unavailable. */
export async function fetchGaMetric(
  propertyId: string | undefined,
  metricName: string,
  startDate = "2020-01-01",
  accessToken?: string
): Promise<number | null> {
  if (!propertyId) return null;
  const result = await fetchGaMetrics({
    propertyId,
    startDate,
    metrics: [metricName],
    accessToken,
  });
  return result && typeof result[metricName] === "number" ? result[metricName] : null;
}
