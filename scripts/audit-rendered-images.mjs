#!/usr/bin/env node
/**
 * Rendered-image audit — measures what the browser actually paints.
 *
 * For every <img> on every route, at every viewport/DPR, this records the
 * candidate the browser picked from `srcset`, the box it is painted into and
 * the object-fit in force, then answers three questions per image:
 *
 *   1. UPSCALED?   device pixels per image pixel > 1  → the browser is
 *                  interpolating, i.e. the image is soft on that display.
 *                  Split into two causes that need opposite fixes:
 *                    - "under-fetched": a bigger candidate exists (the master
 *                      has the pixels) but `sizes` / the width ladder kept the
 *                      browser from asking for it  → fix the markup.
 *                    - "master too small": even the full-resolution master
 *                      cannot cover the box → needs a better source file.
 *   2. STRETCHED?  object-fit: fill with a box whose aspect ratio differs from
 *                  the image's → visible distortion.
 *   3. SHIFTS?     no reserved space (no width/height attrs, no aspect-ratio,
 *                  not absolutely positioned), or width/height attrs whose
 *                  ratio disagrees with the file's → the browser reserves the
 *                  wrong box and re-flows when the image arrives. Also records
 *                  real CLS from a PerformanceObserver.
 *
 * Usage (needs a production build):
 *   npm run build
 *   node scripts/audit-rendered-images.mjs [--out report.json] [--port 3111]
 *        [--base http://localhost:3000]   # reuse a running server instead
 *        [--quick]                        # one desktop + one mobile profile
 *
 * Exit code is 1 when any image is stretched, shifts layout, or is
 * under-fetched — the three defects that are fixable in code — so it can gate
 * CI. "Master too small" is reported but never fails the run: no code change
 * can add pixels to a source file. Exit code 3 means nothing was found wrong
 * but the run was INCOMPLETE: a page was blocked/errored or an image failed to
 * load, so it is not a pass either (a remote host may rate-limit or challenge
 * a headless browser — that once produced a clean-looking run that had
 * measured almost nothing).
 */
import { spawn } from "node:child_process";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const QUICK = args.includes("--quick");
const PORT = Number(flag("port", "3111"));
const EXTERNAL_BASE = flag("base", null);
const BASE = EXTERNAL_BASE ?? `http://localhost:${PORT}`;
const OUT = flag("out", null);

/** Tolerance before an upscale counts: 1 device px ≈ 1.00, allow 5% slack. */
const UPSCALE_TOLERANCE = 1.05;

const PROFILES = QUICK
  ? [
      { name: "mobile-390@3x", width: 390, height: 844, dpr: 3, mobile: true },
      { name: "desktop-1440@2x", width: 1440, height: 900, dpr: 2 },
    ]
  : [
      { name: "mobile-390@3x", width: 390, height: 844, dpr: 3, mobile: true },
      { name: "tablet-820@2x", width: 820, height: 1180, dpr: 2, mobile: true },
      { name: "desktop-1280@1x", width: 1280, height: 800, dpr: 1 },
      { name: "desktop-1280@2x", width: 1280, height: 800, dpr: 2 },
      { name: "desktop-1440@1x", width: 1440, height: 900, dpr: 1 },
      { name: "desktop-1440@2x", width: 1440, height: 900, dpr: 2 },
      { name: "desktop-1920@1x", width: 1920, height: 1080, dpr: 1 },
      // 1920 CSS px at 2x is a 3840-wide framebuffer: the 4K case.
      { name: "desktop-1920@2x (4K)", width: 1920, height: 1080, dpr: 2 },
    ];

function routes() {
  const posts = readdirSync(path.join(ROOT, "content/blog"))
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => `/blog/${f.replace(/\.mdx$/, "")}`);
  return ["/", "/experience", "/projects", "/blog", ...posts, "/certifications", "/contact", "/resume", "/privacy"];
}

async function waitForServer(url, timeoutMs = 60_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`server at ${url} did not come up in ${timeoutMs}ms`);
}

const masterCache = new Map();
/** Intrinsic size of the file a URL ultimately resolves to, or null if remote. */
async function masterSize(src) {
  if (!src || !src.startsWith("/") || src.startsWith("//")) return null;
  if (masterCache.has(src)) return masterCache.get(src);
  const file = path.join(ROOT, "public", decodeURIComponent(src.split("?")[0]));
  let size = null;
  if (existsSync(file) && !file.endsWith(".svg")) {
    try {
      const meta = await sharp(file).metadata();
      size = { width: meta.width, height: meta.height };
    } catch {
      size = null;
    }
  }
  masterCache.set(src, size);
  return size;
}

/** Runs in the page: reveal lazy content, then describe every painted <img>. */
async function collect(page) {
  // Open every collapsed disclosure so images inside accordions are measured.
  for (let pass = 0; pass < 3; pass++) {
    const opened = await page.evaluate(() => {
      const closed = [...document.querySelectorAll('button[aria-expanded="false"]')].filter(
        (b) => !b.closest("nav") && !b.closest("header") && b.offsetParent !== null,
      );
      closed.forEach((b) => b.click());
      return closed.length;
    });
    if (!opened) break;
    await page.waitForTimeout(350);
  }
  // Step-scroll the whole document so loading="lazy" images and in-view
  // animations all fire.
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight * 0.6));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((r) => setTimeout(r, 200));
  });
  await page
    .waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 20_000 })
    .catch(() => {});
  await page.waitForTimeout(250);

  return page.evaluate(async () => {
    // `naturalWidth` on a srcset image is density-corrected (it reports the
    // `sizes` length, not the bitmap). Re-decode the chosen URL on its own to
    // read the true pixel dimensions of what was delivered.
    const realSize = async (url) => {
      if (!url) return null;
      try {
        const probe = new Image();
        probe.src = url;
        await probe.decode();
        return { w: probe.naturalWidth, h: probe.naturalHeight };
      } catch {
        return null;
      }
    };
    // Opacity compounds down the tree; a wash at 20% hides softness entirely.
    const effectiveOpacity = (el) => {
      let o = 1;
      let blurred = false;
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
        const s = getComputedStyle(n);
        o *= Number(s.opacity);
        if (s.filter && s.filter.includes("blur")) blurred = true;
      }
      return { opacity: Math.round(o * 100) / 100, blurred };
    };
    const describe = async (img) => {
      const rect = img.getBoundingClientRect();
      const cs = getComputedStyle(img);
      const real = await realSize(img.currentSrc || img.src);
      const fx = effectiveOpacity(img);
      // Layout box, unaffected by hover/entrance transforms.
      const boxW = img.clientWidth || rect.width;
      const boxH = img.clientHeight || rect.height;
      let original = img.currentSrc || img.src;
      let optimised = false;
      let requestedWidth = null;
      try {
        const u = new URL(original, location.href);
        if (u.pathname === "/_next/image") {
          original = u.searchParams.get("url");
          requestedWidth = Number(u.searchParams.get("w"));
          optimised = true;
        } else if (u.origin === location.origin) {
          original = u.pathname;
        }
      } catch {
        /* keep raw */
      }
      const parent = img.parentElement;
      const pcs = parent ? getComputedStyle(parent) : null;
      const reserved =
        (img.hasAttribute("width") && img.hasAttribute("height")) ||
        cs.position === "absolute" ||
        cs.position === "fixed" ||
        (cs.aspectRatio && cs.aspectRatio !== "auto") ||
        (cs.height !== "auto" && !cs.height.endsWith("%") && img.style.height !== "auto" && cs.width !== "auto" && boxH > 0 && img.getAttribute("height") !== null);
      return {
        original,
        optimised,
        currentSrc: img.currentSrc,
        alt: img.alt,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        // complete + zero natural size = the request failed. Chrome then lays
        // the element out as its alt TEXT, so its box says nothing about the
        // image and must not be judged as one.
        failed: img.complete && img.naturalWidth === 0,
        pending: !img.complete,
        realWidth: real?.w ?? img.naturalWidth,
        realHeight: real?.h ?? img.naturalHeight,
        requestedWidth,
        effectiveOpacity: fx.opacity,
        blurred: fx.blurred,
        boxW: Math.round(boxW * 100) / 100,
        boxH: Math.round(boxH * 100) / 100,
        objectFit: cs.objectFit,
        objectPosition: cs.objectPosition,
        imageRendering: cs.imageRendering,
        willChange: cs.willChange,
        transitionProperty: cs.transitionProperty,
        position: cs.position,
        attrWidth: img.getAttribute("width"),
        attrHeight: img.getAttribute("height"),
        sizes: img.getAttribute("sizes"),
        hasSrcset: img.hasAttribute("srcset"),
        srcsetWidths: (img.getAttribute("srcset") || "")
          .split(",")
          .map((s) => s.trim().split(/\s+/)[1])
          .filter(Boolean),
        loading: img.getAttribute("loading"),
        reserved: Boolean(reserved),
        parentOverflow: pcs ? pcs.overflow : null,
        visible: rect.width > 0 && rect.height > 0 && cs.visibility !== "hidden" && cs.display !== "none",
        selector:
          img.closest("[data-testid]")?.getAttribute("data-testid") ||
          img.closest("section,article,nav,header,footer,main")?.tagName.toLowerCase() ||
          "",
      };
    };
    return Promise.all([...document.images].map(describe));
  });
}

function analyse(raw, dpr, master) {
  const { realWidth: rw, realHeight: rh, boxW, boxH, objectFit } = raw;
  if (raw.failed || raw.pending) return { ...raw, skipped: raw.failed ? "failed to load" : "still loading" };
  if (!rw || !rh || !boxW || !boxH) return { ...raw, skipped: "not painted" };
  const vector = Boolean(raw.original?.split("?")[0].endsWith(".svg"));
  const sx = boxW / rw;
  const sy = boxH / rh;
  let scale;
  let stretched = false;
  switch (objectFit) {
    case "cover":
      scale = Math.max(sx, sy);
      break;
    case "contain":
      scale = Math.min(sx, sy);
      break;
    case "scale-down":
      scale = Math.min(1, sx, sy);
      break;
    case "none":
      scale = 1;
      break;
    default: {
      // fill: each axis scales independently.
      scale = Math.max(sx, sy);
      stretched = Math.abs(sx / sy - 1) > 0.02;
    }
  }
  const devicePxPerImagePx = scale * dpr;
  // Bitmap width this placement needs for a 1:1 device-pixel paint.
  const neededWidth = Math.ceil(rw * devicePxPerImagePx);
  // A wash under 50% opacity, or under a blur filter, cannot look soft.
  const decorative = raw.effectiveOpacity < 0.5 || raw.blurred;
  const upscaled = !vector && devicePxPerImagePx > UPSCALE_TOLERANCE;
  // In-flow images size their placeholder from the width/height attributes.
  // If the painted box ended up a different shape, a CSS `auto` dimension let
  // the file's own ratio take over once it loaded — i.e. the box changed shape
  // on load. (A box pinned by CSS on both axes keeps the declared shape and is
  // correctly not flagged, whatever the file's ratio.)
  const attrRatio = Number(raw.attrWidth) / Number(raw.attrHeight);
  const inFlow = raw.position !== "absolute" && raw.position !== "fixed";
  const wrongShape = inFlow && Number.isFinite(attrRatio) && Math.abs(attrRatio / (boxW / boxH) - 1) > 0.03;
  let cause = null;
  if (upscaled) {
    const cappedByMaster = raw.optimised && raw.requestedWidth && rw < raw.requestedWidth * 0.98;
    const masterHasMore = master && master.width > rw * 1.02;
    if (raw.optimised && !cappedByMaster && (masterHasMore || !master)) cause = "under-fetched";
    else cause = "master too small";
  }
  return {
    ...raw,
    vector,
    decorative,
    masterWidth: master?.width ?? null,
    masterHeight: master?.height ?? null,
    devicePxPerImagePx: Math.round(devicePxPerImagePx * 100) / 100,
    neededWidth,
    upscaled,
    cause,
    stretched,
    stretchRatio: stretched ? Math.round((sx / sy) * 100) / 100 : null,
    wrongShape,
    declaredRatio: wrongShape ? `${raw.attrWidth}x${raw.attrHeight} declared, painted ${boxW}x${boxH} (file is ${master ? `${master.width}x${master.height}` : `${rw}x${rh}`})` : null,
  };
}

async function main() {
  let server = null;
  if (!EXTERNAL_BASE) {
    if (!existsSync(path.join(ROOT, ".next/BUILD_ID"))) {
      console.error("No production build found. Run `npm run build` first.");
      process.exit(2);
    }
    // Something already answering on the port would be measured instead of
    // this build, silently — the spawn below fails with EADDRINUSE and its
    // output is discarded. Refuse rather than report on the wrong server.
    const occupied = await fetch(BASE).then(
      () => true,
      () => false,
    );
    if (occupied) {
      console.error(`Port ${PORT} is already serving something. Stop it, pick another with --port, or pass --base ${BASE} to measure it on purpose.`);
      process.exit(2);
    }
    server = spawn("npx", ["next", "start", "-p", String(PORT)], { cwd: ROOT, stdio: "ignore", detached: true });
  }
  const results = [];
  const cls = [];
  // Pages that could not be measured. A run with any of these proves nothing
  // about them, so it must never exit 0.
  const unmeasured = [];
  let browser;
  try {
    await waitForServer(BASE);
    browser = await chromium.launch();
    for (const profile of PROFILES) {
      const context = await browser.newContext({
        viewport: { width: profile.width, height: profile.height },
        deviceScaleFactor: profile.dpr,
        isMobile: Boolean(profile.mobile),
        hasTouch: Boolean(profile.mobile),
        reducedMotion: "reduce",
      });
      await context.addInitScript(() => {
        window.__cls = 0;
        window.__clsImages = [];
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.hadRecentInput) continue;
            window.__cls += entry.value;
            for (const s of entry.sources || []) {
              const n = s.node;
              if (n && n.nodeType === 1 && (n.tagName === "IMG" || n.querySelector?.("img"))) {
                window.__clsImages.push({ value: entry.value, tag: n.tagName, cls: String(n.className).slice(0, 80) });
              }
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      for (const route of routes()) {
        const page = await context.newPage();
        try {
          const response = await page.goto(BASE + route, { waitUntil: "load", timeout: 60_000 });
          const status = response?.status() ?? 0;
          // A 200 can still be a bot challenge or an error shell: every real
          // route on this site renders the primary <nav>.
          const isSite = status >= 200 && status < 300 && (await page.locator("nav").count()) > 0;
          if (!isSite) {
            unmeasured.push(`${profile.name} ${route}: HTTP ${status}, title "${(await page.title()).slice(0, 60)}"`);
            continue;
          }
          // CLS is read before the audit starts clicking disclosures open —
          // those are user-initiated in real life and would not count.
          await page.waitForTimeout(600);
          const loadCls = await page.evaluate(() => ({ cls: window.__cls, images: window.__clsImages }));
          cls.push({ profile: profile.name, route, cls: Math.round(loadCls.cls * 10000) / 10000, imageSources: loadCls.images.length });
          const imgs = await collect(page);
          for (const raw of imgs) {
            if (!raw.visible) continue;
            const master = await masterSize(raw.original);
            results.push({ profile: profile.name, dpr: profile.dpr, route, ...analyse(raw, profile.dpr, master) });
          }
        } catch (err) {
          unmeasured.push(`${profile.name} ${route}: ${err.message.split("\n")[0]}`);
        } finally {
          await page.close();
        }
      }
      await context.close();
      console.error(`· measured ${profile.name}`);
    }
  } finally {
    if (browser) await browser.close();
    if (server) {
      try {
        process.kill(-server.pid, "SIGTERM");
      } catch {
        /* already gone */
      }
    }
  }

  // ── Roll up: worst case per source image ────────────────────────────────
  const byImage = new Map();
  for (const r of results) {
    if (r.skipped) continue;
    const key = r.original;
    const cur = byImage.get(key) ?? {
      image: key,
      master: r.masterWidth ? `${r.masterWidth}x${r.masterHeight}` : r.vector ? "svg" : "remote",
      placements: 0,
      routes: new Set(),
      maxNeededWidth: 0,
      worstRatio: 0,
      worstAt: "",
      causes: new Set(),
      stretched: false,
      unreserved: false,
      unoptimised: false,
      objectFits: new Set(),
    };
    cur.placements += 1;
    cur.routes.add(r.route);
    cur.objectFits.add(r.objectFit);
    if (r.decorative) {
      // Counted, but never allowed to raise a defect.
      cur.decorativeOnly = cur.decorativeOnly ?? true;
      if (r.upscaled) cur.decorativeUpscale = Math.max(cur.decorativeUpscale ?? 0, r.devicePxPerImagePx);
      byImage.set(key, cur);
      continue;
    }
    cur.decorativeOnly = false;
    if (!r.vector && r.neededWidth > cur.maxNeededWidth) cur.maxNeededWidth = r.neededWidth;
    if (r.upscaled && r.devicePxPerImagePx > cur.worstRatio) {
      cur.worstRatio = r.devicePxPerImagePx;
      cur.worstAt = `${r.profile} ${r.route} (${r.boxW}x${r.boxH} css ${r.objectFit}, delivered ${r.realWidth}x${r.realHeight}${r.sizes ? `, sizes="${r.sizes}"` : ""})`;
    }
    if (r.cause) cur.causes.add(r.cause);
    if (r.stretched) cur.stretched = true;
    if (r.wrongShape) cur.wrongShape = `${r.route}: ${r.declaredRatio}`;
    if (!r.reserved) cur.unreserved = true;
    if (!r.optimised && !r.vector && r.masterWidth) cur.unoptimised = true;
    byImage.set(key, cur);
  }
  const rollup = [...byImage.values()].map((v) => ({
    ...v,
    routes: [...v.routes],
    causes: [...v.causes],
    objectFits: [...v.objectFits],
  }));

  const washes = rollup.filter((r) => r.decorativeOnly && r.decorativeUpscale);
  const failedLoads = results.filter((r) => r.skipped === "failed to load" || r.skipped === "still loading");
  const stretched = rollup.filter((r) => r.stretched);
  const unreserved = rollup.filter((r) => r.unreserved);
  const wrongShape = rollup.filter((r) => r.wrongShape);
  const underFetched = rollup.filter((r) => r.causes.includes("under-fetched"));
  const tooSmall = rollup.filter((r) => r.causes.includes("master too small"));
  const unoptimised = rollup.filter((r) => r.unoptimised);
  const worstCls = [...cls].sort((a, b) => b.cls - a.cls).slice(0, 8);

  const line = (r) =>
    `  ${r.image}  [master ${r.master}]  worst ${r.worstRatio || "-"}x  needs ≥${r.maxNeededWidth}w  ${r.worstAt}`;
  const section = (title, rows) => {
    console.log(`\n${title}: ${rows.length}`);
    rows.sort((a, b) => b.worstRatio - a.worstRatio).forEach((r) => console.log(line(r)));
  };
  console.log(`Measured ${results.length} painted <img> placements, ${rollup.length} distinct images, ${PROFILES.length} profiles.`);
  console.log(`\nPAGES NOT MEASURED (blocked, errored or challenged): ${unmeasured.length}`);
  unmeasured.forEach((u) => console.log(`  ${u}`));
  console.log(`\nIMAGES THAT DID NOT LOAD (not judged — their box is alt text, not the image): ${failedLoads.length}`);
  failedLoads.slice(0, 12).forEach((r) => console.log(`  ${r.skipped}: ${r.original}  ${r.profile} ${r.route}`));
  section("STRETCHED (object-fit: fill on a mismatched box)", stretched);
  section("NO RESERVED SPACE (layout-shift risk)", unreserved);
  console.log(`\nWRONG RESERVED SHAPE (width/height attributes disagree with the file): ${wrongShape.length}`);
  wrongShape.forEach((r) => console.log(`  ${r.image}  ${r.wrongShape}`));
  section("NOT ROUTED THROUGH THE OPTIMISER (raw file served, no srcset)", unoptimised);
  section("UNDER-FETCHED (master has the pixels; sizes/ladder withheld them)", underFetched);
  section("MASTER TOO SMALL (needs a higher-resolution source)", tooSmall);
  console.log(`\nDECORATIVE WASHES (<50% opacity or blurred — softness not perceptible, informational): ${washes.length}`);
  washes.forEach((r) => console.log(`  ${r.image}  [master ${r.master}]  ${r.decorativeUpscale}x`));
  console.log(`\nWorst load-time CLS:`);
  worstCls.forEach((c) => console.log(`  ${c.cls.toFixed(4)}  ${c.profile}  ${c.route}  (image-related shifts: ${c.imageSources})`));

  if (OUT) {
    writeFileSync(OUT, JSON.stringify({ profiles: PROFILES, rollup, cls, placements: results }, null, 2));
    console.log(`\nFull report → ${OUT}`);
  }
  const failing = stretched.length + unreserved.length + wrongShape.length + underFetched.length;
  if (unmeasured.length || failedLoads.length) {
    console.log(`\nINCOMPLETE: ${unmeasured.length} page(s) and ${failedLoads.length} image(s) could not be measured. This run is not a pass.`);
    process.exit(failing ? 1 : 3);
  }
  process.exit(failing ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
