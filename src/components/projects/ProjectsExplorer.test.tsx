import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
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

  it("filters projects by category and opens/closes the video lightbox", async () => {
    render(<ProjectsExplorer metrics={STATIC_FALLBACK} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    // Filter to Web & DevOps
    const webBtn = screen.getByRole("button", { name: "Web & DevOps" });
    fireEvent.click(webBtn);
    expect(webBtn.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("heading", { name: "Home Stretch Workouts" })).toBeDefined();
    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "Monthly Phone Bill Split & Autopay E2E Automation" })).toBeNull();
    });

    // Reset back to All
    const allBtn = screen.getByRole("button", { name: "All" });
    fireEvent.click(allBtn);
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Monthly Phone Bill Split & Autopay E2E Automation" })).toBeDefined();
    });

    // Open YouTube video lightbox and close via Escape & close button
    const playTriggers = screen.getAllByText(/Play Full Video/i);
    fireEvent.click(playTriggers[0]);
    expect(screen.getByRole("dialog", { name: /Project video preview/i })).toBeDefined();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: /Project video preview/i })).toBeNull();

    fireEvent.click(playTriggers[0]);
    expect(screen.getByRole("dialog", { name: /Project video preview/i })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Close video preview/i }));
    expect(screen.queryByRole("dialog", { name: /Project video preview/i })).toBeNull();
  });

  it("loads DashboardFacade iframe on demand when clicked", async () => {
    render(<ProjectsExplorer metrics={STATIC_FALLBACK} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    const facadeBtn = screen.getByRole("button", { name: /Load live dashboard — US Live Layoff Monitoring Dashboard/i });
    fireEvent.click(facadeBtn);
    expect(screen.getByTitle("US Live Layoff Monitoring Dashboard live dashboard")).toBeDefined();
  });

  it("handles hash deep-links, ?play= query param, and IntersectionObserver playback/facade triggers", async () => {
    const playSpy = vi.fn().mockResolvedValue(undefined);
    const pauseSpy = vi.fn();
    Object.defineProperty(HTMLMediaElement.prototype, "play", { value: playSpy, configurable: true });
    Object.defineProperty(HTMLMediaElement.prototype, "pause", { value: pauseSpy, configurable: true });

    const callbacks: IntersectionObserverCallback[] = [];
    class MockIO {
      constructor(cb: IntersectionObserverCallback) {
        callbacks.push(cb);
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    }
    const origIO = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = MockIO as unknown as typeof IntersectionObserver;

    const origLocation = window.location.href;
    window.history.replaceState({}, "", "/projects?play=tmo#adhan-ce");
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/project-users") {
        return new Response(JSON.stringify({
          warn: {
            projectId: "warn",
            totalUsers: 200,
            activeUsers: null,
            primaryLabel: "visitors",
            status: "live",
            fetchedAt: "2027-01-02T00:00:00.000Z",
          },
        }), { status: 200 });
      }
      return new Response(JSON.stringify([{ name: "warn", stargazers_count: 10, forks_count: 2 }]), { status: 200 });
    });

    try {
      render(<ProjectsExplorer metrics={STATIC_FALLBACK} />);
      await waitFor(() => expect(screen.getByText("200 visitors")).toBeDefined());

      // Trigger IntersectionObserver entries for LazyLoopVideo & DashboardFacade
      callbacks.forEach((cb) => {
        cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
        cb([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
      });
      expect(playSpy).toHaveBeenCalled();
      expect(pauseSpy).toHaveBeenCalled();

      // Wait for ?play=tmo delayed modal open (500ms)
      await waitFor(
        () => expect(screen.getByRole("dialog", { name: /Project video preview/i })).toBeDefined(),
        { timeout: 1500 },
      );
      fireEvent.keyDown(window, { key: "Escape" });
    } finally {
      globalThis.IntersectionObserver = origIO;
      window.history.replaceState({}, "", origLocation);
    }
  });
});
