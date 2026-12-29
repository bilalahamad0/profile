"use client";

import { motion } from "framer-motion";

/** `--ease-out` from globals.css, for Framer Motion (which cannot read a CSS variable). */
export const REVEAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface AnimatedSectionProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

/**
 * The site's one scroll reveal: a block fades in and rises 12px, once, as it
 * enters the viewport.
 *
 * Restrained on purpose — 12px and 450ms on the shared `--ease-out` curve. The
 * home sections used to each define their own (40px of travel, 500ms, a
 * different easing), so the page lurched rather than settled.
 *
 * Reduced motion: the root `<MotionConfig reducedMotion="user">` drops the
 * rise for visitors who ask for less motion and leaves only the fade, which
 * the global CSS kill switch then makes effectively instant.
 */
export function AnimatedSection({ children, delay = 0, className }: AnimatedSectionProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.45, delay, ease: REVEAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
