import { NextResponse } from "next/server";
import { getProjectUsersMap } from "@/lib/project-users";
import { rateLimit, getClientIp } from "@/lib/security/ratelimit";

export type { ProjectUserStats, StoreUserMetric } from "@/lib/project-users";

export const revalidate = 3600;

export async function GET(req: Request) {
  const rl = await rateLimit(`read:project-users:${getClientIp(req)}`, 60, 60);
  if (!rl.ok) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const statsMap = await getProjectUsersMap();

  return NextResponse.json(statsMap, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
    },
  });
}
