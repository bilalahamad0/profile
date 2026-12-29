#!/usr/bin/env python3
"""Image audit + enhancement pipeline for bilalahamad.com.

    python3 scripts/optimize-images.py audit              # read-only metrics for every raster
    python3 scripts/optimize-images.py enhance            # back up, then fix soft / flat photos
    python3 scripts/optimize-images.py enhance --dry-run  # show what would change, write nothing
    python3 scripts/optimize-images.py restore            # put every original back
    python3 scripts/optimize-images.py manifest           # refresh src/data/image-manifest.json

    pip install -r scripts/requirements-images.txt

What it does, and — just as deliberately — what it refuses to do
----------------------------------------------------------------
Only PHOTOGRAPHS are ever enhanced. Badges, certificates, logos, screenshots and
illustrations are rendered artwork: their edges are already mathematically
crisp, so "sharpening" them can only add ringing around type, and denoising them
smears flat colour. They are measured and reported, never rewritten.

A photograph is only touched when a measurement says it needs it:

  soft          edge spread (the blur radius of its in-focus edges) is at or
                above SOFT_EDGE_SIGMA px. The estimate is the re-blur ratio of
                Zhuo & Sim (2011): blur the image by a known sigma, and the
                amount each edge's gradient drops reveals how blurred it
                already was.
  low-contrast  the L* tonal span between the 0.5th and 99.5th percentile is
                under LOW_CONTRAST_SPAN — the histogram does not reach both
                ends, so the picture reads grey / hazy.

Each stage is conditional, and every write is verified:

  1. denoise    light non-local means, mainly to stop the sharpen step
                amplifying JPEG mosquito noise and 8x8 blocking.
  2. tone       percentile levels stretch with a capped gain and a soft
                shoulder, plus a low-strength CLAHE blend for local contrast.
                Luminance only, so hue is preserved.
  3. sharpen    Richardson-Lucy deconvolution with a Gaussian PSF sized from
                the measured blur when there is a real PSF to undo; a small
                unsharp mask when the softness is slight. L* channel only (no
                colour fringing), gated by an edge mask (flat areas, where
                only noise lives, are left alone).
  4. de-halo    every sharpened pixel is clamped to the min/max of its 5x5
                neighbourhood in the un-sharpened image. A halo is by
                definition an overshoot past the local extremes, so this
                removes them by construction rather than by tuning.
  5. verify     re-measure the result. If it over-sharpened, added noise, lost
                structure (SSIM), clipped tones or left any overshoot, the
                strength is backed off and the stage re-run; if it still fails
                the file is left untouched.

One other write is made, and it is lossless: a file whose extension says PNG but
whose bytes are JPEG is re-encoded as a real PNG, so the URL keeps working and
the server stops labelling JPEG data `image/png`. (A mislabelled *photograph*
is only reported — the right fix there is a rename to .jpg, which touches the
code that references it.)

Originals are copied to `_originals/<same path>` before the first write and are
never overwritten. Every later run starts again from that backup, so running
the script twice can never compound the processing.

Not done here on purpose: upscaling. Interpolation cannot add detail, so a
master that is too small for its slot is reported (see
`scripts/audit-rendered-images.mjs`, which measures real rendered sizes) rather
than disguised. Responsive AVIF/WebP variants are not pre-rendered either:
`next/image` already generates them per request from these masters, at every
width in the `deviceSizes`/`imageSizes` ladder, negotiated on `Accept`.
"""

from __future__ import annotations

import argparse
import fnmatch
import hashlib
import json
import shutil
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageOps
from skimage.metrics import structural_similarity
from skimage.restoration import richardson_lucy

ROOT = Path(__file__).resolve().parent.parent
SEARCH_ROOTS = ("public", "src", "assets")
RASTER_EXT = {".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif"}
BACKUP_DIR = ROOT / "_originals"
BACKUP_LEDGER = BACKUP_DIR / "ledger.json"
MANIFEST_PATH = ROOT / "src" / "data" / "image-manifest.json"

# ── Policy ────────────────────────────────────────────────────────────────
# Never enhanced, whatever they measure. Reason is printed in the audit.
NEVER_ENHANCE = {
    "public/videos/posters/*": "video poster — must match the video's first frame exactly",
    "public/images/adhan-ce-poster.jpg": "video poster — must match the video's first frame exactly",
    "public/icon-*.png": "app icon",
    "public/og-image.png": "social card artwork",
    "src/app/*": "favicon / app icon",
}

# Edge spread (px) of the in-focus edges. The sharp photos in this repo measure
# 0.39-0.45; synthetic tests show the estimate rises ~0.2 for every 0.4-0.6 px
# of Gaussian blur added, so 0.55 is roughly "0.6 px of blur worth undoing".
SHARP_REFERENCE_SIGMA = 0.42
SOFT_EDGE_SIGMA = 0.55
# Below this PSF there is nothing for deconvolution to invert: use unsharp mask.
DECONVOLUTION_MIN_PSF = 0.45
MAX_PSF = 1.10

# L* units between the 0.5th and 99.5th percentile. A full-range photo spans
# 90-100; the hazy ones in this repo span 75-80.
LOW_CONTRAST_SPAN = 88.0
# Deliberately short of full range: a photo of paper under glass should end up
# light, not paper-white — pushing it to 97+ lifts the JPEG's low-frequency
# mottling in the paper into visible blotches (measured, then backed off).
TONE_TARGET = (3.0, 95.0)
TONE_STRENGTH = 0.70
MAX_TONE_GAIN = 1.30
MAX_CLAHE_BLEND = 0.15

# Acceptance gates for a finished file (see `verify`).
MIN_EDGE_SIGMA_AFTER = 0.36  # sharper than a real lens resolves = over-sharpened
MAX_GRADIENT_GAIN = 1.60
MIN_SSIM = 0.90
MAX_HALO_PIXELS_PCT = 0.05
HALO_TOLERANCE_L = 1.5  # L* units; ~1 just-noticeable difference
MAX_NEW_CLIPPING_PCT = 0.30

JPEG_SAVE = dict(quality=95, subsampling=0, optimize=True, progressive=True)


# ── Measurement ───────────────────────────────────────────────────────────
@dataclass
class Metrics:
    width: int
    height: int
    true_format: str
    mode: str
    has_alpha: bool
    unique_colour_pct: float
    flat_pct: float
    edge_sigma: float | None
    tone_lo: float
    tone_hi: float
    noise: float
    blockiness: float | None
    jpeg_quality: int | None

    @property
    def tone_span(self) -> float:
        return self.tone_hi - self.tone_lo


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def find_rasters() -> list[Path]:
    found: list[Path] = []
    for root in SEARCH_ROOTS:
        base = ROOT / root
        if base.is_dir():
            found += [p for p in base.rglob("*") if p.suffix.lower() in RASTER_EXT and p.is_file()]
    return sorted(found)


def load_rgb(path: Path) -> tuple[np.ndarray, Image.Image]:
    """Decoded, orientation-corrected RGB pixels plus the opened image (for metadata)."""
    im = Image.open(path)
    im.load()
    upright = ImageOps.exif_transpose(im)
    if upright.mode == "P" and "transparency" in upright.info:
        upright = upright.convert("RGBA")  # the documented route for palette + tRNS
    return np.asarray(upright.convert("RGB")), im


def to_lab(rgb8: np.ndarray) -> np.ndarray:
    """float32 CIELAB: L* in 0..100."""
    return cv2.cvtColor(rgb8.astype(np.float32) / 255.0, cv2.COLOR_RGB2Lab)


def from_lab(lab: np.ndarray) -> np.ndarray:
    rgb = cv2.cvtColor(lab.astype(np.float32), cv2.COLOR_Lab2RGB)
    return np.clip(rgb * 255.0 + 0.5, 0, 255).astype(np.uint8)


def gradient_magnitude(channel: np.ndarray) -> np.ndarray:
    gx = cv2.Sobel(channel, cv2.CV_32F, 1, 0, ksize=3, scale=1 / 8)
    gy = cv2.Sobel(channel, cv2.CV_32F, 0, 1, ksize=3, scale=1 / 8)
    return np.hypot(gx, gy)


def edge_sigma(lightness: np.ndarray) -> float | None:
    """Blur radius (px) of the image's sharpest quartile of edges, or None if it has too few.

    Re-blur ratio: for a step edge blurred by sigma, re-blurring by sigma0
    lowers the peak gradient by R = sqrt((sigma^2 + sigma0^2) / sigma^2), so
    sigma = sigma0 / sqrt(R^2 - 1). The 25th percentile is used because the
    in-focus subject sets a photo's perceived sharpness; a median would be
    dragged up by an intentionally defocused background.
    """
    unit = (lightness / 100.0).astype(np.float32)
    sigma0 = 1.0
    grad = gradient_magnitude(unit)
    grad_reblurred = gradient_magnitude(cv2.GaussianBlur(unit, (0, 0), sigma0))
    edges = cv2.Canny((unit * 255).astype(np.uint8), 60, 150) > 0
    if edges.sum() < 200:
        return None
    ratio = grad[edges] / np.maximum(grad_reblurred[edges], 1e-6)
    ratio = ratio[(ratio > 1.02) & (ratio < 20)]
    if ratio.size < 200:
        return None
    return float(np.percentile(sigma0 / np.sqrt(ratio**2 - 1), 25))


def noise_floor(lightness: np.ndarray) -> float:
    """Noise sigma in 8-bit units (Immerkaer 1996), read from the quietest blocks.

    The Laplacian-difference kernel cancels image structure up to second order,
    leaving noise. Texture still leaks through, so the estimate is taken from
    the lower quartile of 32x32 blocks, skipping clipped ones (which are
    artificially noise-free).
    """
    grey = lightness * 2.55
    kernel = np.array([[1, -2, 1], [-2, 4, -2], [1, -2, 1]], np.float32)
    response = np.abs(cv2.filter2D(grey, cv2.CV_32F, kernel))
    block = 32
    h, w = response.shape
    if h < block * 2 or w < block * 2:
        return float(response.mean() * np.sqrt(np.pi / 2) / 6)
    trim = (slice(0, h // block * block), slice(0, w // block * block))
    blocks = response[trim].reshape(h // block, block, w // block, block).mean(axis=(1, 3))
    means = grey[trim].reshape(h // block, block, w // block, block).mean(axis=(1, 3))
    usable = blocks[(means > 12) & (means < 243)]
    if usable.size < 8:
        usable = blocks.ravel()
    return float(np.percentile(usable, 25) * np.sqrt(np.pi / 2) / 6)


def jpeg_blockiness(lightness: np.ndarray) -> float:
    """Mean luminance step across 8px block seams relative to steps elsewhere (1.0 = none)."""
    ratios = []
    for axis in (0, 1):
        step = np.abs(np.diff(lightness, axis=axis))
        index = np.arange(step.shape[axis])
        seam = np.take(step, index[index % 8 == 7], axis=axis).mean()
        inner = np.take(step, index[index % 8 != 7], axis=axis).mean()
        ratios.append(seam / max(inner, 1e-6))
    return float(np.mean(ratios))


_IJG_LUMA = np.array(
    [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56,
     14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92,
     49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99], dtype=np.float64)  # fmt: skip


def estimate_jpeg_quality(im: Image.Image) -> int | None:
    """Invert the IJG quality scaling from the luma quantisation table."""
    tables = getattr(im, "quantization", None)
    if im.format != "JPEG" or not tables:
        return None
    scale = (np.array(tables[0], dtype=np.float64) * 100.0 / _IJG_LUMA).mean()
    quality = (200 - scale) / 2 if scale <= 100 else 5000 / scale
    return int(round(float(np.clip(quality, 1, 100))))


def measure(path: Path) -> Metrics:
    rgb, im = load_rgb(path)
    h, w = rgb.shape[:2]
    lab = to_lab(rgb)
    lightness = lab[..., 0]
    has_alpha = im.mode in ("RGBA", "LA", "PA") or "transparency" in im.info
    unique = len(np.unique(rgb.reshape(-1, 3), axis=0)) / (w * h) * 100
    grey = lightness * 2.55
    mean = cv2.blur(grey, (3, 3))
    local_std = np.sqrt(np.maximum(cv2.blur(grey * grey, (3, 3)) - mean * mean, 0))
    lo, hi = np.percentile(lightness, [0.5, 99.5])
    is_jpeg = im.format == "JPEG"
    return Metrics(
        width=w,
        height=h,
        true_format=im.format or "?",
        mode=im.mode,
        has_alpha=bool(has_alpha),
        unique_colour_pct=round(unique, 2),
        flat_pct=round(float((local_std < 0.5).mean() * 100), 1),
        edge_sigma=None if min(w, h) < 96 else (lambda s: None if s is None else round(s, 3))(edge_sigma(lightness)),
        tone_lo=round(float(lo), 1),
        tone_hi=round(float(hi), 1),
        noise=round(noise_floor(lightness), 2),
        blockiness=round(jpeg_blockiness(lightness), 3) if is_jpeg else None,
        jpeg_quality=estimate_jpeg_quality(im),
    )


EXPECTED_FORMAT = {".png": "PNG", ".jpg": "JPEG", ".jpeg": "JPEG", ".webp": "WEBP", ".avif": "AVIF", ".gif": "GIF"}


def classify(path: Path, m: Metrics) -> tuple[str, str]:
    """('photo' | 'graphic', why). Conservative: anything doubtful is a graphic and is left alone."""
    if m.mode in ("P", "1", "PA"):
        return "graphic", "palette image"
    if m.has_alpha:
        return "graphic", "has transparency"
    if min(m.width, m.height) < 256:
        return "graphic", "icon-sized"
    if m.unique_colour_pct < 1.5:
        return "graphic", f"only {m.unique_colour_pct}% distinct colours"
    if m.flat_pct >= 45:
        return "graphic", f"{m.flat_pct}% perfectly flat area"
    return "photo", "continuous tone"


def excluded_reason(path: Path) -> str | None:
    key = rel(path)
    for pattern, reason in NEVER_ENHANCE.items():
        if fnmatch.fnmatch(key, pattern):
            return reason
    return None


@dataclass
class Plan:
    sharpen: bool = False
    tone: bool = False
    psf_sigma: float = 0.0
    method: str = ""
    reasons: list[str] = field(default_factory=list)

    @property
    def needed(self) -> bool:
        return self.sharpen or self.tone


def plan_for(m: Metrics) -> Plan:
    plan = Plan()
    if m.edge_sigma is not None and m.edge_sigma >= SOFT_EDGE_SIGMA:
        # The estimator reads low on added blur (see module docstring), hence the 1.15.
        psf = float(np.sqrt(max(m.edge_sigma**2 - SHARP_REFERENCE_SIGMA**2, 0.0)) * 1.15)
        plan.sharpen = True
        plan.psf_sigma = round(min(psf, MAX_PSF), 3)
        plan.method = "deconvolution" if plan.psf_sigma >= DECONVOLUTION_MIN_PSF else "unsharp mask"
        plan.reasons.append(f"soft: edge spread {m.edge_sigma:.2f}px ≥ {SOFT_EDGE_SIGMA}")
    if m.tone_span < LOW_CONTRAST_SPAN:
        plan.tone = True
        plan.reasons.append(f"low contrast: L* span {m.tone_span:.0f} < {LOW_CONTRAST_SPAN:.0f}")
    return plan


# ── Processing ────────────────────────────────────────────────────────────
def denoise(rgb8: np.ndarray, m: Metrics) -> tuple[np.ndarray, float]:
    """Light non-local means. Strength follows measured noise; JPEG seams raise the floor."""
    floor = 2.0 if (m.blockiness or 1.0) > 1.08 else 1.5
    h = float(np.clip(max(1.2 * m.noise, floor), 1.5, 4.0))
    bgr = cv2.cvtColor(rgb8, cv2.COLOR_RGB2BGR)
    out = cv2.fastNlMeansDenoisingColored(bgr, None, h, min(h * 1.5, 6.0), 5, 15)
    return cv2.cvtColor(out, cv2.COLOR_BGR2RGB), h


def soft_clip(lightness: np.ndarray, knee: float = 5.0) -> np.ndarray:
    """Roll the last `knee` L* at each end off through tanh instead of hard-clipping."""
    out = lightness.copy()
    high = out > 100 - knee
    out[high] = (100 - knee) + knee * np.tanh((out[high] - (100 - knee)) / knee)
    low = out < knee
    out[low] = knee - knee * np.tanh((knee - out[low]) / knee)
    return out


def tone_balance(lab: np.ndarray, m: Metrics, strength: float) -> tuple[np.ndarray, dict]:
    lightness = lab[..., 0]
    lo, hi = m.tone_lo, m.tone_hi
    amount = TONE_STRENGTH * strength
    new_lo = lo + amount * (TONE_TARGET[0] - lo)
    new_hi = hi + amount * (TONE_TARGET[1] - hi)
    gain = (new_hi - new_lo) / max(hi - lo, 1e-3)
    if gain > MAX_TONE_GAIN:
        # Keep the stretch centred if the cap bites.
        mid_old, mid_new = (lo + hi) / 2, (new_lo + new_hi) / 2
        gain = MAX_TONE_GAIN
        new_lo = mid_new - (mid_old - lo) * gain
    stretched = soft_clip((lightness - lo) * gain + new_lo)

    # Local contrast: CLAHE at a low clip limit, blended in proportionally to
    # how flat the picture measured.
    blend = float(np.clip((LOW_CONTRAST_SPAN - m.tone_span) / 40.0, 0.0, MAX_CLAHE_BLEND)) * strength
    if blend > 0.01:
        clahe = cv2.createCLAHE(clipLimit=1.6, tileGridSize=(8, 8))
        as16 = np.clip(stretched / 100.0 * 65535.0, 0, 65535).astype(np.uint16)
        local = clahe.apply(as16).astype(np.float32) / 65535.0 * 100.0
        stretched = stretched * (1 - blend) + local * blend

    # a* and b* are left exactly as they were: scaling chroma along with the
    # stretch would also amplify whatever colour cast the photo carries.
    out = lab.copy()
    out[..., 0] = np.clip(stretched, 0, 100)
    return out, {"gain": round(float(gain), 3), "clahe_blend": round(blend, 3)}


def edge_mask(lightness: np.ndarray) -> np.ndarray:
    """0..1 — where there is real structure to sharpen. Flat regions hold only noise."""
    grad = gradient_magnitude(cv2.GaussianBlur(lightness, (0, 0), 1.0))
    t = np.clip((grad - 0.6) / (3.0 - 0.6), 0, 1)
    return cv2.GaussianBlur(t * t * (3 - 2 * t), (0, 0), 1.5)


def deconvolve(lightness: np.ndarray, psf_sigma: float) -> tuple[np.ndarray, int]:
    radius = max(2, int(np.ceil(3 * psf_sigma)))
    axis = np.arange(-radius, radius + 1, dtype=np.float64)
    psf = np.exp(-(axis[:, None] ** 2 + axis[None, :] ** 2) / (2 * psf_sigma**2))
    psf /= psf.sum()
    iterations = int(round(4 + 8 * psf_sigma))
    pad = 4 * radius + 4  # reflect-pad so the FFT's wrap-around cannot ring at the borders
    padded = np.pad(lightness.astype(np.float64) / 100.0 + 1e-4, pad, mode="reflect")
    restored = richardson_lucy(padded, psf, num_iter=iterations, clip=False)
    return ((restored[pad:-pad, pad:-pad] - 1e-4) * 100.0).astype(np.float32), iterations


def unsharp(lightness: np.ndarray, psf_sigma: float) -> tuple[np.ndarray, float]:
    amount = float(np.clip(2.0 * psf_sigma, 0.25, 0.8))
    detail = lightness - cv2.GaussianBlur(lightness, (0, 0), 0.8)
    return lightness + amount * detail, amount


HALO_KERNEL = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))


def sharpen(lab: np.ndarray, plan: Plan, strength: float) -> tuple[np.ndarray, dict]:
    base = lab[..., 0]
    if plan.method == "deconvolution":
        candidate, iterations = deconvolve(base, plan.psf_sigma)
        info = {"method": "richardson-lucy", "psf_sigma": plan.psf_sigma, "iterations": iterations}
    else:
        candidate, amount = unsharp(base, plan.psf_sigma)
        info = {"method": "unsharp-mask", "radius": 0.8, "amount": round(amount, 2)}
    sharpened = base + edge_mask(base) * strength * (candidate - base)
    # De-halo: no pixel may leave the range its 5x5 neighbourhood already spanned.
    sharpened = np.clip(sharpened, cv2.erode(base, HALO_KERNEL), cv2.dilate(base, HALO_KERNEL))
    out = lab.copy()
    out[..., 0] = sharpened
    return out, info


def halo_pixels_pct(reference: np.ndarray, result: np.ndarray) -> tuple[float, float]:
    """% of pixels overshooting the reference's local 5x5 range by more than the tolerance, and the worst excess."""
    over = result - cv2.dilate(reference, HALO_KERNEL)
    under = cv2.erode(reference, HALO_KERNEL) - result
    excess = np.maximum(over, under)
    return float((excess > HALO_TOLERANCE_L).mean() * 100), float(max(excess.max(), 0.0))


def clipped_pct(lightness: np.ndarray) -> float:
    return float(((lightness <= 0.5) | (lightness >= 99.5)).mean() * 100)


def encode(rgb8: np.ndarray, original: Image.Image, path: Path) -> None:
    out = Image.fromarray(rgb8)
    icc = original.info.get("icc_profile")
    extra = {"icc_profile": icc} if icc else {}
    fmt = original.format
    if fmt == "JPEG":
        out.save(path, "JPEG", **JPEG_SAVE, **extra)
    elif fmt == "WEBP":
        out.save(path, "WEBP", quality=95, method=6, **extra)
    elif fmt == "PNG":
        out.save(path, "PNG", optimize=True, **extra)
    else:
        raise ValueError(f"unsupported photo container {fmt}")


def enhance_one(source: Path, m: Metrics, plan: Plan) -> tuple[np.ndarray | None, dict]:
    """Returns (pixels, report). pixels is None when no strength passed verification."""
    original_rgb, _ = load_rgb(source)
    original_l = to_lab(original_rgb)[..., 0]
    grad_before = gradient_magnitude(original_l)
    edges = grad_before > np.percentile(grad_before, 90)
    attempts = []
    for strength in (1.0, 0.7, 0.5):
        steps: dict = {"strength": strength}
        rgb, h = denoise(original_rgb, m)
        steps["denoise_h"] = round(h, 2)
        lab = to_lab(rgb)
        if plan.tone:
            lab, steps["tone"] = tone_balance(lab, m, strength)
        pre_sharpen_l = lab[..., 0].copy()
        if plan.sharpen:
            lab, steps["sharpen"] = sharpen(lab, plan, strength)
        result_rgb = from_lab(lab)

        # Verify on the pixels that will actually be stored (8-bit, post round-trip).
        result_l = to_lab(result_rgb)[..., 0]
        halo_pct, halo_max = halo_pixels_pct(pre_sharpen_l, result_l)
        sigma_after = edge_sigma(result_l)
        checks = {
            "edge_sigma_after": None if sigma_after is None else round(sigma_after, 3),
            "gradient_gain": round(float(gradient_magnitude(result_l)[edges].mean() / max(grad_before[edges].mean(), 1e-6)), 3),
            "noise_after": round(noise_floor(result_l), 2),
            "ssim": round(float(structural_similarity(original_l, result_l, data_range=100.0)), 4),
            "halo_pixels_pct": round(halo_pct, 4),
            "halo_max_excess_L": round(halo_max, 2),
            "new_clipping_pct": round(clipped_pct(result_l) - clipped_pct(original_l), 3),
        }
        failures = []
        if plan.sharpen and sigma_after is not None and sigma_after < MIN_EDGE_SIGMA_AFTER:
            failures.append("over-sharpened")
        # A tonal stretch legitimately raises gradients and noise by its gain.
        allowed = steps.get("tone", {}).get("gain", 1.0)
        if checks["gradient_gain"] > MAX_GRADIENT_GAIN * allowed:
            failures.append("edge contrast gain too high")
        if checks["noise_after"] > m.noise * 1.15 * allowed + 0.15:
            failures.append("noise amplified")
        if checks["ssim"] < (MIN_SSIM - (0.08 if plan.tone else 0.0)):
            failures.append("structure changed")
        if checks["halo_pixels_pct"] > MAX_HALO_PIXELS_PCT:
            failures.append("halo overshoot")
        if checks["new_clipping_pct"] > MAX_NEW_CLIPPING_PCT:
            failures.append("tones clipped")
        attempts.append({**steps, **checks, "failures": failures})
        if not failures:
            return result_rgb, attempts[-1]
    return None, {"rejected": attempts}


def write_preview(before: np.ndarray, after: np.ndarray, target: Path) -> None:
    """Side-by-side 100% crop (before | after) of the busiest 640x480 region, for eyeballing."""
    h, w = before.shape[:2]
    cw, ch = min(640, w), min(480, h)
    energy = cv2.boxFilter(gradient_magnitude(to_lab(before)[..., 0]), -1, (cw, ch), normalize=True)
    cy, cx = np.unravel_index(int(np.argmax(energy[ch // 2 : h - ch // 2 + 1, cw // 2 : w - cw // 2 + 1])), (h - ch + 1, w - cw + 1))
    crop = (slice(cy, cy + ch), slice(cx, cx + cw))
    gap = np.full((ch, 8, 3), 255, np.uint8)
    target.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.hstack([before[crop], gap, after[crop]])).save(target)


# ── Backup ledger ─────────────────────────────────────────────────────────
def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_ledger() -> dict:
    return json.loads(BACKUP_LEDGER.read_text()) if BACKUP_LEDGER.exists() else {}


def write_ledger(ledger: dict) -> None:
    BACKUP_DIR.mkdir(exist_ok=True)
    BACKUP_LEDGER.write_text(json.dumps(dict(sorted(ledger.items())), indent=2) + "\n")


def backup_path(path: Path) -> Path:
    return BACKUP_DIR / path.relative_to(ROOT)


# ── Commands ──────────────────────────────────────────────────────────────
def selected(paths: list[Path], only: str | None) -> list[Path]:
    return [p for p in paths if not only or fnmatch.fnmatch(rel(p), only)]


def cmd_audit(args: argparse.Namespace) -> int:
    rows = []
    for path in selected(find_rasters(), args.only):
        # Always describe the pristine original when one has been backed up.
        source = backup_path(path) if backup_path(path).exists() else path
        try:
            m = measure(source)
        except Exception as exc:  # unreadable / unsupported file
            rows.append({"file": rel(path), "error": str(exc)})
            continue
        kind, why = classify(path, m)
        excluded = excluded_reason(path)
        plan = plan_for(m) if kind == "photo" and not excluded else Plan()
        notes = []
        expected = EXPECTED_FORMAT.get(path.suffix.lower())
        with Image.open(path) as current:
            on_disk = current.format
        if expected and expected != on_disk:
            notes.append(f"MISLABELLED: {path.suffix} file holds {on_disk} data")
        if max(m.width, m.height) < 96:
            notes.append("TINY: under 96px — cannot be sharp above ~32 css px on a 3x phone")
        if kind == "photo" and excluded:
            notes.append(f"excluded: {excluded}")
        if plan.needed:
            notes.append("ENHANCE → " + "; ".join(plan.reasons))
        elif kind == "photo" and not excluded:
            notes.append("ok: already sharp and full-range — left untouched")
        rows.append({"file": rel(path), "kind": kind, "why": why, "enhanced": backup_path(path).exists(), **asdict(m), "notes": notes})

    if args.json:
        Path(args.json).write_text(json.dumps(rows, indent=2) + "\n")
    fmt = "{:<62} {:>11} {:<5} {:<8} {:>6} {:>9} {:>6} {:>5}  {}"
    print(fmt.format("file", "size", "fmt", "kind", "edgeσ", "L* span", "noise", "jpgQ", "notes"))
    counts: dict[str, int] = {}
    for r in rows:
        if "error" in r:
            print(f"{r['file']:<62} ERROR {r['error']}")
            continue
        counts[r["kind"]] = counts.get(r["kind"], 0) + 1
        if not args.all and r["kind"] == "graphic" and not r["notes"]:
            continue
        print(
            fmt.format(
                r["file"][-62:],
                f"{r['width']}x{r['height']}",
                r["true_format"],
                r["kind"],
                "-" if r["edge_sigma"] is None else f"{r['edge_sigma']:.2f}",
                f"{r['tone_lo']:.0f}-{r['tone_hi']:.0f}",
                f"{r['noise']:.2f}",
                r["jpeg_quality"] or "-",
                " | ".join(r["notes"]) + ("  [enhanced; backup kept]" if r["enhanced"] else ""),
            )
        )
    print(f"\n{len(rows)} rasters: " + ", ".join(f"{v} {k}s" for k, v in sorted(counts.items())) + ("" if args.all else "  (graphics without findings hidden; --all shows them)"))
    return 0


def cmd_enhance(args: argparse.Namespace) -> int:
    ledger = read_ledger()
    changed, relabelled, skipped, rejected = [], [], [], []
    for path in selected(find_rasters(), args.only):
        backup = backup_path(path)
        source = backup if backup.exists() else path  # always work from the true original
        m = measure(source)
        kind, _ = classify(path, m)
        if kind == "graphic" and path.suffix.lower() == ".png" and m.true_format == "JPEG":
            reason = "JPEG data in a .png file — re-encoded losslessly as a real PNG"
            if args.dry_run:
                print(f"would relabel  {rel(path)}: {reason}")
                continue
            if not backup.exists():
                backup.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(path, backup)
            pixels = load_rgb(source)[0]
            Image.fromarray(pixels).save(path, "PNG", optimize=True)
            assert np.array_equal(load_rgb(path)[0], pixels), "PNG round-trip changed pixels"
            ledger[rel(path)] = {
                "original_sha256": sha256(backup),
                "enhanced_sha256": sha256(path),
                "original_bytes": backup.stat().st_size,
                "enhanced_bytes": path.stat().st_size,
                "reasons": [reason],
            }
            relabelled.append(rel(path))
            print(f"relabelled  {rel(path)}: {reason} (pixels identical, backup → {rel(backup)})")
            continue
        if kind != "photo" or excluded_reason(path):
            continue
        plan = plan_for(m)
        if not plan.needed:
            skipped.append(rel(path))
            continue
        pixels, report = enhance_one(source, m, plan)
        if pixels is None:
            rejected.append((rel(path), report))
            continue
        line = f"{rel(path)}: {'; '.join(plan.reasons)}"
        if args.preview:
            write_preview(load_rgb(source)[0], pixels, Path(args.preview) / (rel(path).replace("/", "__") + ".before-after.png"))
        if args.dry_run:
            print(f"would enhance  {line}")
            print(f"               {json.dumps({k: v for k, v in report.items() if k != 'failures'})}")
            continue
        if not backup.exists():
            backup.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, backup)
        with Image.open(source) as original:
            encode(pixels, original, path)
        after = measure(path)
        ledger[rel(path)] = {
            "original_sha256": sha256(backup),
            "enhanced_sha256": sha256(path),
            "original_bytes": backup.stat().st_size,
            "enhanced_bytes": path.stat().st_size,
            "reasons": plan.reasons,
            "before": {"edge_sigma": m.edge_sigma, "tone": [m.tone_lo, m.tone_hi], "noise": m.noise, "jpeg_quality": m.jpeg_quality},
            "after": {"edge_sigma": after.edge_sigma, "tone": [after.tone_lo, after.tone_hi], "noise": after.noise, "jpeg_quality": after.jpeg_quality},
            "pipeline": report,
        }
        changed.append(rel(path))
        print(f"enhanced  {line}")
        print(f"          edge spread {m.edge_sigma} → {after.edge_sigma}px, L* {m.tone_lo:.0f}-{m.tone_hi:.0f} → {after.tone_lo:.0f}-{after.tone_hi:.0f}, "
              f"SSIM {report['ssim']}, halo px {report['halo_pixels_pct']}%, backup → {rel(backup)}")
    if not args.dry_run and (changed or relabelled):
        write_ledger(ledger)
    for name, report in rejected:
        print(f"REJECTED  {name}: no strength passed verification — left untouched")
        for attempt in report["rejected"]:
            print(f"          strength {attempt['strength']}: {', '.join(attempt['failures'])}")
    print(f"\n{len(changed)} enhanced, {len(relabelled)} relabelled, {len(skipped)} photos already fine, {len(rejected)} rejected by verification.")
    return 1 if rejected else 0


def cmd_restore(args: argparse.Namespace) -> int:
    ledger = read_ledger()
    restored = 0
    for key in sorted(ledger):
        if args.only and not fnmatch.fnmatch(key, args.only):
            continue
        backup = BACKUP_DIR / key
        if backup.exists():
            shutil.copy2(backup, ROOT / key)
            print(f"restored  {key}")
            restored += 1
    print(f"{restored} file(s) restored from {rel(BACKUP_DIR)}/. Backups are kept; delete the folder to discard them.")
    return 0


def cmd_manifest(args: argparse.Namespace) -> int:
    """Intrinsic sizes for every raster under public/, keyed by its URL path.

    Server components read this to give `next/image` a width and height for
    paths that only exist as strings (e.g. images referenced from MDX), which
    is what reserves the box and prevents layout shift.
    """
    manifest = {}
    public = ROOT / "public"
    for path in find_rasters():
        if public not in path.parents:
            continue
        with Image.open(path) as im:
            width, height = ImageOps.exif_transpose(im).size
        manifest["/" + path.relative_to(public).as_posix()] = {"width": width, "height": height}
    text = json.dumps(dict(sorted(manifest.items())), indent=2) + "\n"
    if args.check:
        if not MANIFEST_PATH.exists() or MANIFEST_PATH.read_text() != text:
            print(f"{rel(MANIFEST_PATH)} is stale — run: python3 scripts/optimize-images.py manifest")
            return 1
        print(f"{rel(MANIFEST_PATH)} is up to date ({len(manifest)} images).")
        return 0
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(text)
    print(f"wrote {rel(MANIFEST_PATH)} ({len(manifest)} images)")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0], formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    audit = sub.add_parser("audit", help="measure every raster; writes nothing")
    audit.add_argument("--json", help="also write the full metrics to this file")
    audit.add_argument("--all", action="store_true", help="list graphics that have no findings too")
    enhance = sub.add_parser("enhance", help="back up, then enhance soft / low-contrast photos")
    enhance.add_argument("--dry-run", action="store_true", help="run the full pipeline and verification but write nothing")
    enhance.add_argument("--preview", metavar="DIR", help="write a before|after 100%% crop of each enhanced photo into DIR")
    sub.add_parser("restore", help="copy every backed-up original over its enhanced version")
    manifest = sub.add_parser("manifest", help="write src/data/image-manifest.json")
    manifest.add_argument("--check", action="store_true", help="exit 1 if the manifest on disk is stale")
    for p in (audit, enhance, sub.choices["restore"]):
        p.add_argument("--only", help="glob on the repo-relative path, e.g. 'public/awards/*'")
    args = parser.parse_args()
    return {"audit": cmd_audit, "enhance": cmd_enhance, "restore": cmd_restore, "manifest": cmd_manifest}[args.command](args)


if __name__ == "__main__":
    sys.exit(main())
