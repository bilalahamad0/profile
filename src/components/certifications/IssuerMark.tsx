import Image from "next/image";
import { Linkedin } from "lucide-react";
import type { GalleryCertificate } from "@/app/certifications/data";

type IssuerMarkProps = {
  cert: Pick<GalleryCertificate, "issuer" | "logo" | "logoWordmark" | "issuerGlyph">;
  /** Edge of the square a logo file is contained in, in CSS px. */
  box: 24 | 30;
};

/**
 * What goes inside a certificate's 40px issuer tile — the row body and the
 * lightbox both render it, so the three cases live here once:
 *
 *  - `issuerGlyph`  an icon, for an issuer with no logo file. Decorative: the
 *                   issuer's name is printed immediately beside the tile, so
 *                   announcing it again would only read the name twice.
 *  - `logoWordmark` a wide monochrome wordmark, sized by width and inverted
 *                   for the dark plate (see the field's note in data.ts).
 *  - otherwise      a square logo file, contained in `box`. `sizes` makes
 *                   next/image emit the full width ladder, so a 3x phone gets
 *                   a 3x bitmap instead of stretching the "2x" one.
 */
export function IssuerMark({ cert, box }: IssuerMarkProps) {
  if (cert.issuerGlyph === "linkedin") {
    // sky-700 / sky-400 is the site's existing LinkedIn pairing (blog category
    // chip). Pixel-measured on this tile: 4.1:1 in light, 6.0:1 in dark — a
    // graphic needs 3:1 (WCAG 1.4.11).
    return <Linkedin className="h-5 w-5 text-sky-700 dark:text-sky-400" aria-hidden />;
  }
  if (!cert.logo) return null;
  if (cert.logoWordmark) {
    return (
      <Image
        src={cert.logo}
        alt={cert.issuer}
        width={64}
        height={8}
        className="h-auto w-16 object-contain dark:invert"
      />
    );
  }
  return (
    <Image
      src={cert.logo}
      alt={cert.issuer}
      width={box}
      height={box}
      sizes={`${box}px`}
      className="object-contain"
    />
  );
}
