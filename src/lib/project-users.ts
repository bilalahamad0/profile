import { fetchGaMetric, resolveGaAccessToken } from "@/lib/ga4";

export type StoreUserMetric = {
  browser: "Chrome" | "Firefox" | "Edge";
  users: number;
  unitLabel: string;
  version: string | null;
  rating?: number;
  ratingCount?: number;
};

export type ProjectUserStats = {
  projectId: "warn" | "adhan-ce" | "home-stretch";
  totalUsers: number | null;
  activeUsers: number | null;
  primaryLabel: string;
  secondaryLabel?: string;
  secondaryCount?: number | null;
  stores?: Partial<Record<StoreUserMetric["browser"], StoreUserMetric>>;
  status: "live" | "unconfigured" | "unavailable";
  fetchedAt: string;
};

const REVALIDATE_SECONDS = 3600;
const REQUEST_TIMEOUT_MS = 8000;

export const WARN_SIGNUP_ENDPOINT =
  "https://script.google.com/macros/s/AKfycbwXV4Qa8pXRuk8pB3YgESWPDuOo8GLYbXq_Hm5Ei-4aRLaejZJq_b1_X-OfDXJmWYjD/exec";

export const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/adhan-focus-muslim-prayer/jfjknglldcdminelckmmfdbnlikiogia";
export const FIREFOX_AMO_API_URL =
  "https://addons.mozilla.org/api/v5/addons/addon/adhan-caster-prayer-times/";
export const EDGE_CATALOG_API_URL =
  "https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/kapmpaofgphfbkpkmhhiooafplhckblg";

function fetchCached(url: string, headers: Record<string, string> = {}): Promise<Response> {
  return fetch(url, {
    headers: { "User-Agent": "bilal-portfolio/1.0", ...headers },
    next: { revalidate: REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetchCached(url, { Accept: "application/json" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Retrieve live visitor and email subscriber counts for the US WARN dashboard
 * from its public Google Apps Script endpoint.
 */
export async function fetchWarnUserStats(): Promise<ProjectUserStats> {
  const fetchedAt = new Date().toISOString();
  const [views, subs] = await Promise.all([
    fetchJson<{ ok?: boolean; count?: number }>(`${WARN_SIGNUP_ENDPOINT}?action=views`),
    fetchJson<{ count?: number }>(WARN_SIGNUP_ENDPOINT),
  ]);

  const totalUsers = typeof views?.count === "number" && Number.isFinite(views.count) ? views.count : null;
  const subscribers = typeof subs?.count === "number" && Number.isFinite(subs.count) ? subs.count : null;

  return {
    projectId: "warn",
    totalUsers,
    activeUsers: null,
    primaryLabel: "visitors",
    secondaryLabel: "subscribers",
    secondaryCount: subscribers,
    status: totalUsers !== null || subscribers !== null ? "live" : "unavailable",
    fetchedAt,
  };
}

/** Parse public Chrome Web Store listing HTML for bucketed user count and version. */
export function parseChromeStoreHtml(html: string): StoreUserMetric | null {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const userMatch = text.match(/\b([0-9,]+)\s+users\b/i);
  if (!userMatch) return null;

  const users = Number.parseInt(userMatch[1].replace(/,/g, ""), 10);
  if (!Number.isFinite(users)) return null;

  const versionMatch =
    html.match(/Version<\/div><div[^>]*>([0-9.]+)/i) ??
    text.match(/\bVersion\s+([0-9]+(?:\.[0-9]+)+)\b/i);

  return {
    browser: "Chrome",
    users,
    unitLabel: "users",
    version: versionMatch?.[1] ?? null,
  };
}

async function fetchChromeStoreMetric(): Promise<StoreUserMetric | null> {
  try {
    const res = await fetchCached(CHROME_STORE_URL);
    if (!res.ok) return null;
    const html = await res.text();
    return parseChromeStoreHtml(html);
  } catch {
    return null;
  }
}

async function fetchFirefoxStoreMetric(): Promise<StoreUserMetric | null> {
  const data = await fetchJson<{
    average_daily_users?: number;
    current_version?: { version?: string };
    ratings?: { average?: number; count?: number };
  }>(FIREFOX_AMO_API_URL);

  if (!data || typeof data.average_daily_users !== "number" || !Number.isFinite(data.average_daily_users)) {
    return null;
  }

  return {
    browser: "Firefox",
    users: data.average_daily_users,
    unitLabel: "daily users",
    version: data.current_version?.version ?? null,
    rating: typeof data.ratings?.average === "number" ? data.ratings.average : undefined,
    ratingCount: typeof data.ratings?.count === "number" ? data.ratings.count : undefined,
  };
}

async function fetchEdgeStoreMetric(): Promise<StoreUserMetric | null> {
  const data = await fetchJson<{
    activeInstallCount?: number;
    version?: string;
    averageRating?: number;
    ratingCount?: number;
  }>(EDGE_CATALOG_API_URL);

  if (!data || typeof data.activeInstallCount !== "number" || !Number.isFinite(data.activeInstallCount)) {
    return null;
  }

  return {
    browser: "Edge",
    users: data.activeInstallCount,
    unitLabel: "installs",
    version: data.version ?? null,
    rating: typeof data.averageRating === "number" ? data.averageRating : undefined,
    ratingCount: typeof data.ratingCount === "number" ? data.ratingCount : undefined,
  };
}

/**
 * Retrieve live active user/install counts across Chrome Web Store, Firefox Add-ons,
 * and Microsoft Edge Add-ons for Adhan Focus.
 */
export async function fetchAdhanCeUserStats(): Promise<ProjectUserStats> {
  const fetchedAt = new Date().toISOString();
  const [chrome, firefox, edge] = await Promise.all([
    fetchChromeStoreMetric(),
    fetchFirefoxStoreMetric(),
    fetchEdgeStoreMetric(),
  ]);

  const stores: Partial<Record<StoreUserMetric["browser"], StoreUserMetric>> = {};
  if (chrome) stores.Chrome = chrome;
  if (firefox) stores.Firefox = firefox;
  if (edge) stores.Edge = edge;

  const storeList = Object.values(stores);
  const activeUsers =
    storeList.length > 0 ? storeList.reduce((sum, s) => sum + (s?.users ?? 0), 0) : null;

  return {
    projectId: "adhan-ce",
    totalUsers: null,
    activeUsers,
    primaryLabel: "active users",
    stores,
    status: activeUsers !== null ? "live" : "unavailable",
    fetchedAt,
  };
}

/**
 * Retrieve all-time totalUsers and 28-day activeUsers for Home Stretch Workouts
 * via the GA4 Data API using `HOME_STRETCH_GA_PROPERTY_ID` and shared GA auth.
 */
export async function fetchHomeStretchUserStats(): Promise<ProjectUserStats> {
  const fetchedAt = new Date().toISOString();
  const propertyId = process.env.HOME_STRETCH_GA_PROPERTY_ID?.trim();
  if (!propertyId) {
    return {
      projectId: "home-stretch",
      totalUsers: null,
      activeUsers: null,
      primaryLabel: "users",
      status: "unconfigured",
      fetchedAt,
    };
  }

  let accessToken: string;
  try {
    accessToken = await resolveGaAccessToken();
  } catch {
    return {
      projectId: "home-stretch",
      totalUsers: null,
      activeUsers: null,
      primaryLabel: "users",
      status: "unconfigured",
      fetchedAt,
    };
  }

  const [totalUsers, activeUsers] = await Promise.all([
    fetchGaMetric(propertyId, "totalUsers", "2025-01-01", accessToken),
    fetchGaMetric(propertyId, "activeUsers", "28daysAgo", accessToken),
  ]);

  return {
    projectId: "home-stretch",
    totalUsers,
    activeUsers,
    primaryLabel: "users",
    secondaryLabel: "active (28d)",
    secondaryCount: activeUsers,
    status: totalUsers !== null || activeUsers !== null ? "live" : "unavailable",
    fetchedAt,
  };
}

/** Fetch live user and active-user counts for all supported public projects. */
export async function getProjectUsersMap(): Promise<Record<string, ProjectUserStats>> {
  const [warn, adhanCe, homeStretch] = await Promise.all([
    fetchWarnUserStats(),
    fetchAdhanCeUserStats(),
    fetchHomeStretchUserStats(),
  ]);

  return {
    warn,
    "adhan-ce": adhanCe,
    "home-stretch": homeStretch,
  };
}
