"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ChevronUp } from "lucide-react";
import { DETAIL_IMAGE_QUALITY } from "@/lib/image-quality";

/** An image the lightbox can open. `width`/`height` are the file's intrinsic
 *  pixels: next/image needs them to reserve the right box for an image whose
 *  height is `auto`. `src/data/image-manifest.test.ts` checks them against the
 *  files, so swapping a photo for one of a different shape fails CI rather
 *  than silently distorting. */
type AwardImage = { src: string; alt: string; width: number; height: number };

export const STAGE_PHOTO: AwardImage = {
  src: "/awards/award_stage.jpg",
  alt: "Bilal Ahamad receiving Excellent Performance Award on stage at L&T Infotech",
  width: 1024,
  height: 684,
};

export const AWARDS = [
  {
    src: "/awards/performance_award.jpeg",
    width: 1356,
    height: 1920,
    alt: "Excellent Performance Award Certificate",
    label: "Annual Best Performer",
    sublabel: "Excellent Performance Award",
    borderColor: "border-emerald-500/20",
    hoverBorderColor: "hover:border-emerald-500/40",
    textColor: "text-emerald-400",
  },
  {
    src: "/awards/eagle_award.jpeg",
    width: 1360,
    height: 1920,
    alt: "Eagle Award for Best Managed Project",
    label: "Annual Best Managed Project",
    sublabel: "Eagle Award",
    borderColor: "border-blue-500/20",
    hoverBorderColor: "hover:border-blue-500/40",
    textColor: "text-blue-400",
  },
];

const DESCRIPTIONS = [
  {
    bg: "bg-yellow-500/5 border-yellow-500/20",
    hover: "hover:border-yellow-500/40 hover:bg-ink/5",
    iconColor: "text-yellow-700 dark:text-yellow-400",
    title: "Annual Best Performer · Excellent Performance Award · L&T Infotech 2010–11",
    body: "Architected test automation infrastructure for Motorola ODC, validating multiple mobile platforms. Reduced man-hours by 25% through innovative automation of cumbersome stability testing procedures.",
  },
  {
    bg: "bg-blue-500/5 border-blue-500/20",
    hover: "hover:border-blue-500/40 hover:bg-ink/5",
    iconColor: "text-blue-700 dark:text-blue-400",
    title: "Annual Best Managed Project · Eagle Award · L&T Infotech 2010–11",
    body: "Led the Development project for Motorola Mobility System Testing, achieving remarkable productivity growth.",
  },
];

export function AwardsGallery() {
  const [lightbox, setLightbox] = useState<AwardImage | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (lightbox) {
      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";
    } else {
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
    }
    return () => {
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
    };
  }, [lightbox]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    if (lightbox) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightbox]);

  const lightboxPortal =
    mounted && lightbox
      ? createPortal(
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 99999,
              backgroundColor: "rgba(0,0,0,0.95)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              backdropFilter: "blur(4px)",
              WebkitBackdropFilter: "blur(4px)",
              touchAction: "none",
            }}
            onClick={() => setLightbox(null)}
          >
            <div
              style={{
                position: "relative",
                width: "100%",
                maxWidth: "900px",
                maxHeight: "90vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* The expanded view is where the certificate text gets read, so
                  it goes through the optimiser like every other image: AVIF or
                  WebP at the width this screen needs, instead of the full JPEG
                  master. `sizes` is the wrapper's width (900px cap, 16px
                  padding each side). */}
              <Image
                src={lightbox.src}
                alt={lightbox.alt}
                width={lightbox.width}
                height={lightbox.height}
                sizes="(min-width: 932px) 900px, calc(100vw - 2rem)"
                quality={DETAIL_IMAGE_QUALITY}
                loading="eager"
                className="block h-auto max-h-[85vh] w-full rounded-2xl border border-white/10 object-contain shadow-[0_25px_50px_rgba(0,0,0,0.5)]"
              />
              <button
                style={{
                  position: "absolute",
                  top: "-48px",
                  right: 0,
                  background: "rgba(255,255,255,0.1)",
                  border: "none",
                  borderRadius: "50%",
                  padding: "8px",
                  cursor: "pointer",
                  color: "rgba(255,255,255,0.7)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onClick={() => setLightbox(null)}
                aria-label="Close lightbox"
              >
                <ChevronUp style={{ width: 24, height: 24, transform: "rotate(180deg)" }} />
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {lightboxPortal}

      {/* Stage photo */}
      <button
        className="relative w-full mb-6 rounded-2xl overflow-hidden border border-line/10 bg-zinc-900 dark:bg-transparent cursor-zoom-in group text-left block"
        onClick={() => setLightbox(STAGE_PHOTO)}
      >
        <div className="relative w-full h-52">
          <Image
            src={STAGE_PHOTO.src}
            alt={STAGE_PHOTO.alt}
            fill
            className="object-cover object-top transition-[scale] duration-700 ease-(--ease-out) motion-safe:group-hover:scale-[1.03]"
            sizes="(min-width: 1024px) 640px, 100vw"
            quality={DETAIL_IMAGE_QUALITY}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
        <div className="absolute bottom-0 left-0 p-4 pointer-events-none">
          <span className="text-white font-bold text-sm block">Annual Best Performer · 2010–11</span>
          <span className="text-zinc-300 text-xs mt-0.5 block">L&amp;T Infotech · Receiving Award on Stage</span>
        </div>
        <span className="absolute top-2 right-2 px-2 py-1 rounded-full bg-black/50 border border-white/20 t-label font-bold text-white/70 uppercase tracking-wider pointer-events-none">
          Click to expand
        </span>
      </button>

      {/* Performance + Eagle grid */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {AWARDS.map((award) => (
          <button
            key={award.src}
            className={`group relative rounded-2xl overflow-hidden border bg-zinc-900 dark:bg-transparent ${award.borderColor} ${award.hoverBorderColor} ui-transition cursor-zoom-in text-left`}
            onClick={() => setLightbox(award)}
          >
            <div className="relative w-full h-52">
              <Image
                src={award.src}
                alt={award.alt}
                fill
                className="object-cover object-top transition-[scale] duration-700 ease-(--ease-out) motion-safe:group-hover:scale-[1.03]"
                sizes="(min-width: 1024px) 320px, 50vw"
                quality={DETAIL_IMAGE_QUALITY}
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" />
            <div className="absolute bottom-0 left-0 p-3 pointer-events-none">
              <span className="text-white t-label font-black uppercase tracking-wider block">{award.label}</span>
              <span className={`${award.textColor} t-label font-semibold`}>{award.sublabel}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Descriptions */}
      <div className="space-y-3">
        {DESCRIPTIONS.map((d) => (
          <div key={d.title} className={`p-4 rounded-2xl ${d.bg} ${d.hover} border ui-transition duration-200 cursor-default`}>
            <div className="flex items-start gap-3">
              <span className={`${d.iconColor} text-lg shrink-0`} aria-hidden="true">⭐</span>
              <div>
                <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">{d.title}</p>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">{d.body}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
