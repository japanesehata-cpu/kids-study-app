#!/usr/bin/env python3
"""Closed-eye frames for the mascot portraits, from pictures made in the web version of Gemini.

1. `prepare --out DIR` cuts each face out of public/images/characters/<id>.png and writes
   DIR/in_<id>.png (1024px). Give each one to Gemini and ask for the same picture with only the
   eyes closed (the prompt is PROMPT below); save the results as DIR/out_<id>.<jpg|png>.
2. `build --out DIR` lines each result up with its portrait and takes ONLY the eye areas
   (scripts/blink-eyes.json) from it, eyebrows included. Every other pixel, and the whole alpha channel, stays the
   portrait's own, so nothing but the eyes moves when the character blinks. Writes
   DIR/<id>__closed.png and DIR/sheet.png; copy them to public/images/characters/ after looking
   at the sheet.

Needs Pillow, numpy and scipy.
"""
import argparse
import glob
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from scipy.optimize import minimize

HERE = os.path.dirname(os.path.abspath(__file__))
CHARACTERS = os.path.join(HERE, "..", "public", "images", "characters")
FACE = 280  # side of the cut-out square, in the 480px portrait
GEN = 1024
PROMPT = """Edit this image: change ONLY the eyes so that both eyes are gently and happily closed.
Each closed eye is one clean, thick, smooth upward-arched curve (like a happy smile-eye, ∩ shape) in
the same dark brown as the current upper lash line, with the same two or three small lash flicks at
the outer corner, placed at the same position and with the same width as the current eye. The skin
where the open eye was must be smooth and even, matching the surrounding face color with the same
soft shading. Keep everything else pixel-identical: hair, fringe, eyebrows, nose, mouth, blush,
accessories, clothes, pose, framing, white background, 3D render style. Output a square image with
the exact same framing."""


def eyes():
    spec = json.load(open(os.path.join(HERE, "blink-eyes.json")))
    return {k: v for k, v in spec.items() if not k.startswith("_")}


def face_origin(boxes):
    cx = (boxes[0][0] + boxes[1][2]) // 2
    cy = (boxes[0][1] + boxes[0][3]) // 2
    return min(max(cx - 140, 0), 480 - FACE), min(max(cy - 150, 0), 480 - FACE)


def face_on_white(portrait, origin):
    page = Image.new("RGBA", portrait.size, "white")
    page.alpha_composite(portrait)
    x, y = origin
    return page.crop((x, y, x + FACE, y + FACE)).convert("RGB")


def eye_mask(boxes, origin, grow, feather):
    mask = Image.new("L", (FACE, FACE), 0)
    d = ImageDraw.Draw(mask)
    for x0, y0, x1, y1 in boxes:
        d.ellipse([x0 - origin[0] - grow, y0 - origin[1] - grow, x1 - origin[0] + grow, y1 - origin[1] + grow], fill=255)
    return mask.filter(ImageFilter.GaussianBlur(feather)) if feather else mask


def changed_mask(aligned, face, boxes, origin):
    """Where Gemini really changed something, around the eyes: the old eye, the new lash line and
    the eyebrows (which it moves a little) — a fixed eye shape would leave bits of either behind."""
    diff = np.abs(np.asarray(aligned, float) - np.asarray(face, float)).max(axis=2)
    diff = ndimage.gaussian_filter(diff, 0.8) > 7
    near = np.asarray(eye_mask(boxes, origin, 26, 0)) > 0
    core = np.asarray(eye_mask(boxes, origin, 0, 0)) > 0
    joined = ndimage.binary_closing((diff | core) & near, iterations=4)
    parts, n = ndimage.label(joined)
    sizes = ndimage.sum(joined, parts, range(1, n + 1))
    keep = np.isin(parts, [i + 1 for i, size in enumerate(sizes) if size > 25])
    keep = ndimage.binary_dilation(ndimage.binary_fill_holes(keep), iterations=4)
    return Image.fromarray((keep * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.5))


def align(result, face, boxes, origin):
    """Scale and shift that put `result` on top of `face`, judged outside the eyes only."""
    small = result.resize((FACE, FACE), Image.LANCZOS)
    keep = np.asarray(eye_mask(boxes, origin, 14, 0)) == 0
    target = np.asarray(face.convert("L").filter(ImageFilter.GaussianBlur(1)), float)

    def warp(img, p):
        s, dx, dy = p
        c = FACE / 2
        return img.transform((FACE, FACE), Image.AFFINE, (s, 0, c - s * c + dx, 0, s, c - s * c + dy), Image.BICUBIC)

    grey = small.convert("L").filter(ImageFilter.GaussianBlur(1))

    def cost(p):
        diff = np.abs(np.asarray(warp(grey, p), float) - target)[8:-8, 8:-8]
        return np.minimum(diff, 40)[keep[8:-8, 8:-8]].mean()

    starts = [(s, dx, dy) for s in (0.98, 1.0, 1.02) for dx in (-3, 0, 3) for dy in (-3, 0, 3)]
    best = min((minimize(cost, s, method="Nelder-Mead", options={"xatol": 1e-3, "fatol": 1e-3}) for s in sorted(starts, key=cost)[:3]), key=lambda r: r.fun)
    return warp(small, best.x), best.x, best.fun


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("step", choices=["prepare", "build"])
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    rows = []
    for cid, boxes in eyes().items():
        portrait = Image.open(os.path.join(CHARACTERS, f"{cid}.png")).convert("RGBA")
        origin = face_origin(boxes)
        face = face_on_white(portrait, origin)
        if a.step == "prepare":
            face.resize((GEN, GEN), Image.LANCZOS).save(os.path.join(a.out, f"in_{cid}.png"))
            continue
        found = sorted(glob.glob(os.path.join(a.out, f"out_{cid}.*")))
        if not found:
            print(f"{cid}: no result yet")
            continue
        aligned, params, error = align(Image.open(found[-1]).convert("RGB"), face, boxes, origin)
        mask = changed_mask(aligned, face, boxes, origin)
        # Gemini shifts the overall tone a little: match it on the skin just around the eyes.
        ring = (np.asarray(eye_mask(boxes, origin, 12, 0)) > 0) & (np.asarray(eye_mask(boxes, origin, 5, 0)) == 0)
        shift = np.median(np.asarray(face, float)[ring] - np.asarray(aligned, float)[ring], axis=0)
        aligned = Image.fromarray(np.clip(np.asarray(aligned, float) + shift, 0, 255).astype("uint8"))
        closed = portrait.copy()
        rgb = portrait.convert("RGB")
        rgb.paste(Image.composite(aligned, rgb.crop((*origin, origin[0] + FACE, origin[1] + FACE)), mask), origin)
        closed.paste(rgb, (0, 0))
        closed.putalpha(portrait.getchannel("A"))
        closed.save(os.path.join(a.out, f"{cid}__closed.png"), optimize=True)
        print(f"{cid}: scale {params[0]:.3f} shift {params[1]:.1f},{params[2]:.1f} error {error:.1f} tone {shift.round()}")
        rows.append((face, face_on_white(closed, origin)))
    if rows:
        side = 360
        sheet = Image.new("RGB", (side * 4, side * ((len(rows) + 1) // 2)), "white")
        for i, pair in enumerate(rows):
            for j, im in enumerate(pair):
                sheet.paste(im.resize((side, side), Image.LANCZOS), (((i % 2) * 2 + j) * side, i // 2 * side))
        sheet.save(os.path.join(a.out, "sheet.png"))


if __name__ == "__main__":
    main()
