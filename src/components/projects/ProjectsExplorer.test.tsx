import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import { ProjectsExplorer } from "./ProjectsExplorer";
import { STATIC_FALLBACK } from "@/lib/ai-metrics-fallback";
import type { ProjectUserStats } from "@/lib/project-users";

const fetchMock = vi.fn<typeof fetch>();
const originalFetch = globalThis.fetch;

describe("ProjectsExplorer — live project user metrics", () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true;
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/project-users") {
        return new Response(JSON.stringify({}), { status: 200 });
      }
      return new Response("[]", { status: 200 });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = false;
    globalThis.fetch = originalFetch;
  });

  it("renders live user pills for warn, adhan-ce (with per-store counts), and home-stretch", async () => {
    const userStats: Record<string, ProjectUserStats> = {
      warn: {
        projectId: "warn",
        totalUsers: 101,
        activeUsers: null,
        primaryLabel: "visitors",
        secondaryLabel: "subscribers",
        secondaryCount: 3,
        status: "live",
        fetchedAt: "2027-01-02T00:00:00.000Z",
      },
      "adhan-ce": {
        projectId: "adhan-ce",
        totalUsers: null,
        activeUsers: 50,
        primaryLabel: "active users",
        stores: {
          Chrome: { browser: "Chrome", users: 26, unitLabel: "users", version: "2.1.6" },
          Firefox: { browser: "Firefox", users: 8, unitLabel: "daily users", version: "2.1.6" },
          Edge: { browser: "Edge", users: 16, unitLabel: "installs", version: "2.1.6" },
        },
        status: "live",
        fetchedAt: "2027-01-02T00:00:00.000Z",
      },
      "home-stretch": {
        projectId: "home-stretch",
        totalUsers: 140,
        activeUsers: 32,
        primaryLabel: "users",
        secondaryLabel: "active (28d)",
        secondaryCount: 32,
        status: "live",
        fetchedAt: "2027-01-02T00:00:00.000Z",
      },
    };

    render(<ProjectsExplorer metrics={STATIC_FALLBACK} userStats={userStats} />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    expect(screen.getByText("101 visitors · 3 subscribers")).toBeDefined();
    expect(screen.getByText("50 active users")).toBeDefined();
    expect(screen.getByText("26 users")).toBeDefined();
    expect(screen.getByText("8 daily users")).toBeDefined();
    expect(screen.getByText("16 installs")).toBeDefined();
    expect(screen.getByText("140 users · 32 active (28d)")).toBeDefined();
  });

  it("omits user badges when stats are unconfigured or unavailable", async () => {
    const userStats: Record<string, ProjectUserStats> = {
      "home-stretch": {
        projectId: "home-stretch",
        totalUsers: null,
        activeUsers: null,
        primaryLabel: "users",
        status: "unconfigured",
        fetchedAt: "2027-01-02T00:00:00.000Z",
      },
    };

    render(<ProjectsExplorer metrics={STATIC_FALLBACK} userStats={userStats} />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    expect(screen.queryByText(/active users/)).toBeNull();
    expect(screen.queryByText(/visitors/)).toBeNull();
    expect(screen.queryByText(/active \(28d\)/)).toBeNull();
  });
});
