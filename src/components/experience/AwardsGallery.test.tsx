/* eslint-disable @next/next/no-img-element */
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AwardsGallery } from "./AwardsGallery";

vi.mock("next/image", () => ({
  default: function MockImage({
    src,
    alt,
    className,
  }: {
    src: string;
    alt: string;
    className?: string;
  }) {
    return <img src={src} alt={alt} className={className} />;
  },
}));

describe("AwardsGallery", () => {
  afterEach(() => {
    document.body.style.overflow = "";
    document.body.style.touchAction = "";
  });

  it("renders stage photo, award certificates, and descriptions", () => {
    render(<AwardsGallery />);
    expect(screen.getByAltText(/receiving Excellent Performance Award on stage/i)).toBeDefined();
    expect(screen.getByAltText(/Excellent Performance Award Certificate/i)).toBeDefined();
    expect(screen.getByAltText(/Eagle Award for Best Managed Project/i)).toBeDefined();
  });

  it("opens and closes the optical lightbox via close button, backdrop, and Escape key", () => {
    render(<AwardsGallery />);

    // Open via stage photo button
    fireEvent.click(screen.getByAltText(/receiving Excellent Performance Award on stage/i));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeDefined();

    // Close via close button
    fireEvent.click(screen.getByRole("button", { name: /Close lightbox/i }));
    expect(screen.queryByRole("dialog")).toBeNull();

    // Open via Eagle Award certificate button and close via Escape
    fireEvent.click(screen.getByAltText(/Eagle Award for Best Managed Project/i));
    expect(screen.getByRole("dialog")).toBeDefined();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    // Open via Excellent Performance Award certificate and close via backdrop click
    fireEvent.click(screen.getByAltText(/Excellent Performance Award Certificate/i));
    const dialog2 = screen.getByRole("dialog");
    fireEvent.click(dialog2);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
