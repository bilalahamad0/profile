import { NextResponse } from 'next/server';
import { rateLimit, getClientIp } from '@/lib/security/ratelimit';
import { fetchGaMetric } from '@/lib/ga4';

/**
 * shields.io endpoint badge: historical, monotonic visitor count.
 *
 * Reads all-time totalUsers from the GA4 Data API and serves max(stored, live),
 * persisting the high-water mark in a KV store. The number therefore only ever
 * grows — it never resets, survives GA data-retention aging-out old users, and
 * keeps showing the last known value if GA/OAuth is temporarily unavailable.
 *
 * Auth (priority): OAuth refresh token (GA_OAUTH_CLIENT_ID / _SECRET /
 * _REFRESH_TOKEN) -> service-account JWT (GA_SERVICE_ACCOUNT_JSON). Always needs
 * GA_PROPERTY_ID. Optional persistence: KV_REST_API_URL + KV_REST_API_TOKEN
 * (Vercel's Upstash Redis integration) — without it the badge still works but is
 * just the live value, not persisted/monotonic. CDN-cached 1h via next.config.ts.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ShieldsBadge = { schemaVersion: 1; label: string; message: string; color: string };

const FALLBACK: ShieldsBadge = { schemaVersion: 1, label: 'visitors', message: 'n/a', color: 'lightgrey' };

const COUNT_KEY = 'visitors_total';

const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return `${n}`;
}

/** Read the persisted high-water mark from KV, or null if unavailable. */
async function kvGet(key: string): Promise<number | null> {
  if (!KV_URL || !KV_TOKEN) return null;
  try {
    const res = await fetch(`${KV_URL}/get/${key}`, {
      headers: { Authorization: `Bearer ${KV_TOKEN}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string | null };
    if (json.result == null) return null;
    const n = Number(json.result);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/** Persist a new high-water mark to KV (best-effort). */
async function kvSet(key: string, value: number): Promise<void> {
  if (!KV_URL || !KV_TOKEN) return;
  try {
    await fetch(`${KV_URL}/set/${key}/${value}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${KV_TOKEN}` },
      cache: 'no-store',
    });
  } catch {
    /* best-effort — a failed write just means we retry next request */
  }
}

export async function GET(req: Request) {
  const rl = await rateLimit(`read:visitors:${getClientIp(req)}`, 60, 60);
  if (!rl.ok) return NextResponse.json(FALLBACK, { status: 429 });

  const [live, stored] = await Promise.all([
    fetchGaMetric(process.env.GA_PROPERTY_ID, 'totalUsers', '2020-01-01'),
    kvGet(COUNT_KEY),
  ]);

  // No data from either source → graceful placeholder (never "0").
  if (live == null && stored == null) return NextResponse.json(FALLBACK);

  // Monotonic: serve the high-water mark; never drop below what we've recorded.
  const best = Math.max(live ?? 0, stored ?? 0);

  // Persist a new high (also seeds the store on first run).
  if (live != null && live > (stored ?? -1)) await kvSet(COUNT_KEY, live);

  const badge: ShieldsBadge = {
    schemaVersion: 1,
    label: 'visitors',
    message: formatCount(best),
    color: 'blue',
  };
  return NextResponse.json(badge);
}
