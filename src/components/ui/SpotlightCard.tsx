"use client";

import React, { useRef, useState, useCallback } from "react";
import { cn } from "@/lib/utils";

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
}

export function SpotlightCard({
  children,
  className,
  spotlightColor = "rgba(139, 92, 246, 0.15)",
  ...props
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  }, []);

  const handleMouseEnter = useCallback(() => setIsHovered(true), []);
  // Keep the last pointer position on leave: the glow then fades out where the
  // pointer left the card instead of vanishing in a single frame.
  const handleMouseLeave = useCallback(() => setIsHovered(false), []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      // `glass-card` is the one raised optical surface (multi-layer frosted
      // substrate, directional specular rim, hairline and elevation tokens).
      // Callers add radius, padding and, for interactive cards, `card-hover`.
      className={cn("relative isolate overflow-hidden rounded-3xl glass-card", className)}
      {...props}
    >
      {/* Optics Intelligence Layer 1: Internal ambient caustic refraction */}
      {coords && (
        <div
          className={cn(
            "pointer-events-none absolute -inset-px z-0 transition-opacity duration-300 ease-(--ease-out)",
            isHovered ? "opacity-100" : "opacity-0",
          )}
          style={{
            background: `radial-gradient(460px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 68%)`,
          }}
          aria-hidden="true"
        />
      )}
      {/* Optics Intelligence Layer 2: Directional specular border catch */}
      {coords && (
        <div
          className={cn(
            "pointer-events-none absolute inset-0 z-1 rounded-[inherit] p-px transition-opacity duration-300 ease-(--ease-out)",
            isHovered ? "opacity-100" : "opacity-0",
          )}
          style={{
            background: `radial-gradient(280px circle at ${coords.x}px ${coords.y}px, rgb(var(--line) / 0.34), transparent 70%)`,
            WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
          aria-hidden="true"
        />
      )}
      {/* Flex column so a card's footer can pin to the bottom with `mt-auto`
          and footers line up across a row of unequal cards. */}
      <div className="relative z-10 flex h-full w-full flex-col">{children}</div>
    </div>
  );
}
