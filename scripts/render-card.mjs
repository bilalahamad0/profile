#!/usr/bin/env node
// Render a brand-styled infographic card (HTML/CSS → PNG via Playwright) for use
// as a blog thumbnail / LinkedIn image. Generalises the WARN-layoffs infographic.
//
// Two modes:
//   --spec spec.json   build the card from a JSON spec (templated, on-brand)
//   --html card.html   render an arbitrary HTML file (full control)
//   --out  path.png    (required) output PNG
//   --width / --height (default 1200x585 = 2.05:1, the crop-safe ratio for blog cards)
//   --scale            device scale factor (default 2; use 1 for exact-size OG cards)
//   --optimize         re-encode as a palette PNG (flat brand art: ~5x smaller, no visible loss)
//
// Crop-safety lessons baked in (see memory: the blog card object-covers the
// thumbnail, overlays a LinkedIn badge top-right, and fades the bottom):
//   • 2.05:1 ratio minimises side/top crop across desktop+mobile
//   • date sits TOP-LEFT (top-right is hidden by the card's badge)
//   • generous padding keeps labels/numbers inside the safe zone
//
// Spec shape:
//   { pill, date, title, titleHighlight, subtitle, footer,
//     rows: [{label, value, suffix?}], width?, height? }

import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const argv = process.argv;

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}

const esc = (s) =>
  String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

const BOLT =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>';
const CAL =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';

function titleHtml(title, highlight) {
  const t = esc(title);
  if (highlight && t.includes(esc(highlight))) {
    return t.replace(esc(highlight), `<span class="hl">${esc(highlight)}</span>`);
  }
  return t;
}

function rowsHtml(rows = []) {
  if (!rows.length) return "";
  const max = Math.max(...rows.map((r) => Number(r.value) || 0), 1);
  const bars = rows
    .map((r) => {
      const w = Math.max(4, Math.round(((Number(r.value) || 0) / max) * 1000) / 10);
      const num = `${esc(r.value)}${r.suffix ? esc(r.suffix) : ""}`;
      return `<div class="row"><div class="co">${esc(r.label)}</div><div class="track"><div class="fill" style="width:${w}%"></div></div><div class="num">${num}</div></div>`;
    })
    .join("");
  return `<div class="bars">${bars}</div>`;
}

function buildHtml(spec) {
  const width = Number(spec.width) || 1200;
  const height = Number(spec.height) || 585;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box;}
html,body{width:${width}px;height:${height}px;}
body{font-family:-apple-system,"SF Pro Display","Inter","Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  -webkit-font-smoothing:antialiased;color:#f5f5f7;width:${width}px;height:${height}px;
  padding:42px 96px 52px;position:relative;overflow:hidden;
  background:
    radial-gradient(900px 520px at 6% -16%, rgba(147,180,255,.16), transparent 60%),
    radial-gradient(820px 560px at 114% 130%, rgba(129,140,248,.14), transparent 58%),
    linear-gradient(145deg,#0c101b 0%,#09090b 58%,#111114 100%);}
.grid{position:absolute;inset:0;
  background-image:linear-gradient(rgba(255,255,255,.03) 1px,transparent 1px),
    linear-gradient(90deg,rgba(255,255,255,.03) 1px,transparent 1px);
  background-size:48px 48px;-webkit-mask-image:radial-gradient(ellipse 80% 65% at 50% 25%,black,transparent 80%);}
.edge{position:absolute;top:0;left:0;right:0;height:2px;
  background:linear-gradient(90deg,rgba(147,180,255,.8),rgba(167,139,250,.85) 50%,rgba(56,189,248,.8));}
.z{position:relative;z-index:2;border-radius:28px;padding:30px 36px 28px;
  background:rgba(24,24,27,.64);
  background-image:linear-gradient(180deg,rgba(255,255,255,.06) 0%,rgba(255,255,255,0) 32%);
  border:1px solid rgba(255,255,255,.12);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 24px 48px -20px rgba(0,0,0,.75);}
.head{display:flex;align-items:center;gap:16px;}
.pill{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border-radius:999px;
  background:rgba(147,180,255,.12);border:1px solid rgba(147,180,255,.35);color:#93b4ff;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.14);
  font-weight:700;font-size:12.5px;letter-spacing:.14em;text-transform:uppercase;}
.pill svg{color:#93b4ff;}
.date{display:inline-flex;align-items:center;gap:7px;font-size:13.5px;font-weight:600;color:#a1a1aa;
  letter-spacing:.05em;text-transform:uppercase;}
.date b{color:#f5f5f7;font-weight:700;}
h1{margin-top:20px;font-size:44px;line-height:1.08;font-weight:800;letter-spacing:-.022em;color:#f5f5f7;}
.hl{color:#93b4ff;font-style:italic;}
.sub{margin-top:10px;font-size:15.5px;font-weight:400;color:#a1a1aa;max-width:92%;}
.bars{margin-top:22px;display:flex;flex-direction:column;gap:12px;}
.row{display:flex;align-items:center;gap:16px;}
.co{width:158px;text-align:right;font-size:15px;font-weight:600;color:#e4e4e7;white-space:nowrap;}
.track{flex:1;height:20px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,.35);}
.fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#60a5fa,#93b4ff);box-shadow:0 0 14px rgba(147,180,255,.35);}
.num{width:64px;font-size:16px;font-weight:700;color:#f5f5f7;font-variant-numeric:tabular-nums;}
.footer{position:absolute;left:96px;bottom:18px;font-size:12.5px;color:#86868b;z-index:2;}
</style></head><body>
<div class="grid"></div><div class="edge"></div>
<div class="z">
  <div class="head">
    ${spec.pill ? `<span class="pill">${BOLT} ${esc(spec.pill)}</span>` : ""}
    ${spec.date ? `<span class="date">${CAL} <b>${esc(spec.date)}</b></span>` : ""}
  </div>
  ${spec.title ? `<h1>${titleHtml(spec.title, spec.titleHighlight)}</h1>` : ""}
  ${spec.subtitle ? `<div class="sub">${esc(spec.subtitle)}</div>` : ""}
  ${rowsHtml(spec.rows)}
</div>
${spec.footer ? `<div class="footer">${esc(spec.footer)}</div>` : ""}
</body></html>`;
}

async function main() {
  const out = arg("out");
  if (!out) {
    console.error("Missing --out <path.png>");
    process.exit(2);
  }

  let html;
  let width = Number(arg("width", 1200));
  let height = Number(arg("height", 585));
  // Blog thumbnails want the 2x retina asset; an OG card must be exactly
  // 1200x630, so it renders at scale 1 rather than being downsampled later.
  const scale = Number(arg("scale", 2));
  const htmlFile = arg("html");
  const specFile = arg("spec");

  if (htmlFile) {
    html = await readFile(htmlFile, "utf-8");
  } else if (specFile) {
    const spec = JSON.parse(await readFile(specFile, "utf-8"));
    width = Number(spec.width) || width;
    height = Number(spec.height) || height;
    html = buildHtml(spec);
  } else {
    console.error("Provide --spec <spec.json> or --html <card.html>");
    process.exit(2);
  }

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.screenshot({ path: out });
  await browser.close();

  // These cards are flat vector art on a dark ground — a 256-colour palette is
  // lossless to the eye and turns a 724KB truecolour PNG into ~129KB. Skipped
  // silently if sharp is unavailable, since it is a transitive dependency.
  if (argv.includes("--optimize")) {
    try {
      const { default: sharp } = await import("sharp");
      const buf = await sharp(out).png({ palette: true, quality: 92, effort: 10 }).toBuffer();
      await writeFile(out, buf);
      console.log(`Optimised to ${Math.round(buf.length / 1024)}KB (palette PNG)`);
    } catch (err) {
      console.warn(`⚠ Skipped --optimize: ${err.message}`);
    }
  }
  console.log(`Rendered ${out} (${width * scale}x${height * scale})`);
}

main().catch((err) => {
  console.error(`\n❌ ${err.message}`);
  process.exit(1);
});

export { buildHtml }; // exported for potential reuse/testing
