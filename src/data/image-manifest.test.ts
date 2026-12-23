import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { AWARDS, STAGE_PHOTO } from "@/components/experience/AwardsGallery";
import { DETAIL_IMAGE_QUALITY } from "@/lib/image-quality";
import manifestJson from "./image-manifest.json";

const manifest: Record<string, { width: number; height: number } | undefined> = manifestJson;
const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const RASTER = /\.(png|jpe?g|webp|avif|gif)$/i;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : RASTER.test(name) ? [full] : [];
  });
}

const files = walk(PUBLIC);
const urlOf = (file: string) => "/" + path.relative(PUBLIC, file).split(path.sep).join("/");

/**
 * `image-manifest.json` is what lets next/image reserve the right box for an
 * image that is only known as a string path (blog MDX figures, the awards
 * lightbox). A stale entry is worse than a missing one: the browser reserves
 * the wrong shape, then corrects it when the file arrives — a layout shift the
 * manifest exists to prevent. Regenerate with:
 *
 *   python3 scripts/optimize-images.py manifest
 */
describe("image manifest", () => {
  it("lists every raster under public/ and nothing that is not there", () => {
    expect(Object.keys(manifest).sort()).toEqual(files.map(urlOf).sort());
  });

  it("records the true intrinsic size of every file", async () => {
    const wrong: string[] = [];
    for (const file of files) {
      const meta = await sharp(file).metadata();
      // EXIF orientations 5-8 are stored rotated a quarter turn.
      const turned = (meta.orientation ?? 1) >= 5;
      const actual = turned ? { width: meta.height, height: meta.width } : { width: meta.width, height: meta.height };
      const listed = manifest[urlOf(file)];
      if (listed?.width !== actual.width || listed?.height !== actual.height) {
        wrong.push(`${urlOf(file)}: manifest ${listed?.width}x${listed?.height}, file ${actual.width}x${actual.height}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("covers every local image a blog post embeds", () => {
    const dir = path.join(ROOT, "content/blog");
    const missing: string[] = [];
    for (const name of readdirSync(dir).filter((f) => f.endsWith(".mdx"))) {
      const body = readFileSync(path.join(dir, name), "utf8");
      for (const match of body.matchAll(/!\[[^\]]*\]\((\/[^)\s]+)\)/g)) {
        if (!manifest[match[1]]) missing.push(`${name} → ${match[1]}`);
      }
    }
    // A miss still renders (16:9 letterbox fallback) but loses its true shape.
    expect(missing).toEqual([]);
  });

  it("matches the intrinsic sizes hard-coded for the awards lightbox", () => {
    for (const image of [STAGE_PHOTO, ...AWARDS]) {
      expect({ src: image.src, ...manifest[image.src] }).toEqual({
        src: image.src,
        width: image.width,
        height: image.height,
      });
    }
  });
});

describe("image files", () => {
  // /io/google-2022 and /logos/luminous were JPEGs saved as .png. Browsers sniff
  // past that, but the static file server labels the response by extension, so
  // it went out as `Content-Type: image/png` beside `X-Content-Type-Options:
  // nosniff`. Keep extensions honest.
  it("have an extension that matches their actual encoding", async () => {
    const mislabelled: string[] = [];
    for (const file of files) {
      const { format } = await sharp(file).metadata();
      const ext = path.extname(file).slice(1).toLowerCase().replace("jpg", "jpeg");
      if (format !== ext && !(format === "heif" && ext === "avif")) mislabelled.push(`${urlOf(file)} is really ${format}`);
    }
    expect(mislabelled).toEqual([]);
  });
});

describe("image quality", () => {
  it("is allow-listed in next.config.ts, or Next silently coerces it back to 75", () => {
    const config = readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
    const listed = config.match(/qualities:\s*\[([^\]]+)\]/)?.[1].split(",").map((q) => Number(q.trim()));
    expect(listed).toContain(DETAIL_IMAGE_QUALITY);
    expect(listed).toContain(75); // the default for every <Image> without a `quality`
  });
});
