import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AILabSection } from "./AILabSection";
import { AIBuildBreakdown } from "./AIBuildBreakdown";
import { STATIC_FALLBACK } from "@/lib/ai-metrics-fallback";
import { projectsData } from "@/data/portfolio";
import type { AIMetrics } from "@/lib/ai-metrics";

describe("AILabSection — Metrics at a Glance", () => {
  const aiProjects = projectsData
    .filter((p) => p.isAI)
    .map((p) => ({ id: p.id, name: p.name, aiContribution: p.aiContribution }));

  it("renders the PRs column and PR ratios for active projects and excludes deprecated profile", () => {
    render(<AILabSection projects={aiProjects} metrics={STATIC_FALLBACK} />);

    expect(screen.getByRole("columnheader", { name: /PRs/i })).toBeDefined();
    expect(screen.getAllByText("27 / 27").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("49 / 50").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("24 / 24").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("65 / 68").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("11 / 11").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("5 / 5").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("Portfolio: bilalahamad.com")).toBeNull();
    expect(screen.queryByText("285 / 364")).toBeNull();
  });

  it("handles merged-only PR counts and missing PR counts gracefully", () => {
    const partialMetrics: Record<string, AIMetrics> = {
      warn: { ...STATIC_FALLBACK.warn, mergedPRs: 12, totalPRs: undefined },
      adhan: { ...STATIC_FALLBACK.adhan, mergedPRs: undefined, totalPRs: undefined },
    };

    render(<AILabSection projects={aiProjects.slice(0, 2)} metrics={partialMetrics} />);

    expect(screen.getAllByText("12").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });
});

describe("AIBuildBreakdown — PR figure", () => {
  it("renders merged and total PRs when present", () => {
    render(
      <AIBuildBreakdown
        metrics={STATIC_FALLBACK.profile}
        accent="violet"
        projectName="Portfolio: bilalahamad.com"
      />
    );

    expect(screen.getByText("PRs")).toBeDefined();
    expect(screen.getByText("285 merged · 364 total")).toBeDefined();
  });

  it("renders merged-only PRs when totalPRs is absent", () => {
    render(
      <AIBuildBreakdown
        metrics={{ ...STATIC_FALLBACK.tmo, totalPRs: undefined }}
        accent="pink"
        projectName="tmo"
      />
    );

    expect(screen.getByText("24 merged")).toBeDefined();
  });
});
