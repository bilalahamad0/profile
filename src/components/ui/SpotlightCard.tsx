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
      // `glass-card` is the one raised surface (fill, hairline, blur, edge
      // highlight and shadow — all theme tokens). Callers add radius, padding
      // and, for cards that link somewhere, `card-hover`; they no longer each
      // restate their own background and border.
      className={cn("relative overflow-hidden rounded-2xl glass-card", className)}
      {...props}
    >
      {/* Ambient Spotlight Layer */}
      {coords && (
        <div
          className={cn(
            "pointer-events-none absolute -inset-px z-0 transition-opacity duration-300",
            isHovered ? "opacity-100" : "opacity-0",
          )}
          style={{
            background: `radial-gradient(400px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 70%)`,
          }}
          aria-hidden="true"
        />
      )}
      {/* A flex column, so a card's footer can pin itself to the bottom with
          `mt-auto` and footers line up across a row of unequal cards. */}
      <div className="relative z-10 flex h-full w-full flex-col">{children}</div>
    </div>
  );
}
