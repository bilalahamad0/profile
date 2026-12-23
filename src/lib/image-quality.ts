/**
 * `quality` for every `next/image` a visitor reads or inspects: photographs,
 * certificates, badges with small type, diagrams.
 *
 * The optimiser's default of 75 maps to AVIF quality 47, which measurably
 * softens fine detail. Encoding this site's own assets at the widths they are
 * actually served (same encoder, same settings) and comparing against a
 * lossless resize:
 *
 *                               q75            q90
 *   certificate, 750w        39.7 dB        42.8 dB   (+22% bytes)
 *   skill badge, 256w        40.8 dB        43.4 dB   (+12% bytes)
 *   stage photo, 1024w       36.7 dB        39.7 dB   (+41% bytes)
 *   I/O photo, 384w          31.0 dB        33.3 dB   (+44% bytes)
 *
 * Every q90 AVIF above is still smaller than the q75 WebP of the same image.
 *
 * The value MUST also be listed in `images.qualities` in next.config.ts. Next 16
 * coerces an unlisted quality to the nearest allowed one, silently in
 * production, so dropping it there would quietly send everything back to 75.
 * `src/data/image-manifest.test.ts` fails if the two drift.
 *
 * Decorative washes (e.g. the 20%-opacity blog hero backdrop) and icon-sized
 * logos keep the default: there is no detail there to protect.
 */
export const DETAIL_IMAGE_QUALITY = 90;
