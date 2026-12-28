#!/usr/bin/env python3
"""Cuts the mascots out of their one-colour backdrop.

Reads artwork/characters/<id>.png (the picture as generated, backdrop included, 480px) and
writes public/images/portraits/<id>.png. If the character already has a closed-eye frame
(<id>__closed.png, see build-blink-portraits.py), its eyes are carried over to the new cut-out.
After generating a new picture of a character, make its closed-eye frame again.

    python3 scripts/build-portraits.py [--only momo,sora] [--sheet FILE]

--sheet writes every portrait on white, pink and dark blue, which is how to look for holes and
rims: on white alone they hide.

How: the backdrop is measured from the outer frame and only what matches it AND is connected to
the frame (or is almost exactly the backdrop's colour, like the gap between an arm and the body)
is removed. The few pixels next to it are a mix of both, so for each one the share of backdrop is
worked out and taken out of its colour, which leaves a soft edge without a coloured or white rim.

Needs Pillow, numpy and scipy.
"""
import argparse
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

from remove_bg import verify_cutout

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCES = os.path.join(HERE, "..", "artwork", "characters")
PORTRAITS = os.path.join(HERE, "..", "public", "images", "portraits")
BACKDROP = 20  # RGB distance that still counts as the backdrop (its own noise stays under 10)
SHADED_BACKDROP = 42  # ...for the darker backdrop deep in a narrow gap, reached from the backdrop itself
EDGE = 4.5  # pixels from the backdrop within which a pixel may be a mix of both

# Light the artist drew over the backdrop, which is neither character nor backdrop. Measured on
# the current artwork: redo it when a portrait is generated again.
# centre x, y, radius, radius of the solid part, first row below it, colour of the light
GLOW = {
    "koko": [(239.3, 57.5, 44, 26, 82, (235, 255, 240))],  # the light bulb
    "toki": [(297, 73, 11, 0, 76, (255, 253, 235))],  # the glint on the clock
}


def measure_backdrop(rgb):
    """The backdrop's colour at every pixel: a smooth surface through the outer frame."""
    h, w, _ = rgb.shape
    y, x = np.mgrid[0:h, 0:w] / h - 0.5
    terms = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1)
    known = np.ones((h, w), bool)
    known[24:-24, 24:-24] = False
    for _ in range(4):
        fit = np.linalg.lstsq(terms[known], rgb[known], rcond=None)[0]
        surface = np.einsum("hwt,tc->hwc", terms, fit)
        known = np.linalg.norm(rgb - surface, axis=2) < 12
    return surface


def find_backdrop(distance):
    parts, n = ndimage.label(distance < BACKDROP)
    frame = np.unique(np.concatenate([parts[0], parts[-1], parts[:, 0], parts[:, -1]]))
    backdrop = np.isin(parts, frame[frame > 0])
    # Gaps closed in by the character. The colour has to match closely: aru's gems come near.
    gaps, n = ndimage.label((distance < 45) & ~ndimage.binary_dilation(backdrop, iterations=3))
    for i in range(1, n + 1):
        gap = gaps == i
        if gap.sum() > 3 and distance[gap].min() < 10:
            backdrop |= gap & (distance < BACKDROP)
    reached = ndimage.binary_propagation(backdrop, mask=distance < SHADED_BACKDROP)
    return backdrop | (reached & (ndimage.distance_transform_edt(~backdrop) > 2))


def inside_colour(rgb, core):
    """For every pixel, the character's colour at the nearest place that is surely character."""
    weight = np.maximum(ndimage.gaussian_filter(core.astype(float), 1.5), 1e-9)
    smooth = np.stack([ndimage.gaussian_filter(rgb[..., k] * core, 1.5) / weight for k in range(3)], -1)
    y, x = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
    return smooth[y, x]


def cut_out(rgb, glows):
    surface = measure_backdrop(rgb)
    backdrop = find_backdrop(np.linalg.norm(rgb - surface, axis=2))
    away = ndimage.distance_transform_edt(~backdrop)
    core = away > EDGE

    glow = np.zeros_like(backdrop)
    glow_alpha = np.zeros(backdrop.shape)
    glow_colour = np.zeros_like(rgb)
    yy, xx = np.mgrid[0 : rgb.shape[0], 0 : rgb.shape[1]]
    for x, y, radius, body, below, colour in glows:
        r = np.hypot(xx - x, yy - y)
        ring = (r < radius) & (r >= body) & (yy < below)
        towards = np.array(colour, float) - surface
        share = ((rgb - surface) * towards).sum(2) / (towards * towards).sum(2)
        share = np.clip((share - 0.05) / 0.95, 0, 1) * np.clip((radius - r) / 6, 0, 1)
        glow_alpha[ring], glow_colour[ring] = share[ring], colour
        glow |= ring
        core |= (r < body) & (yy < below)
    core &= ~glow

    inside = inside_colour(rgb, core)
    towards = inside - surface
    share = ((rgb - surface) * towards).sum(2) / np.maximum((towards * towards).sum(2), 1)
    alpha = np.where(core, 1, np.where(backdrop, 0, np.clip(share, 0, 1)))
    # Take the backdrop out of the mixed pixels; where little of the character is left in one,
    # lean on the colour just inside instead of blowing up what remains.
    unmixed = (rgb - (1 - alpha[..., None]) * surface) / np.maximum(alpha, 0.05)[..., None]
    trust = np.clip((alpha - 0.5) / 0.5, 0, 1)[..., None]
    mixed = (~core & ~backdrop)[..., None]
    colour = np.where(mixed, np.clip(trust * unmixed + (1 - trust) * inside, 0, 255), rgb)
    # The backdrop's light reflected on the rim: remove only what exceeds the colour inside.
    tint = surface - surface.mean(2, keepdims=True)
    tint /= np.linalg.norm(tint, axis=2, keepdims=True)
    excess = np.maximum(((colour - inside) * tint).sum(2), 0) * np.clip((7 - away) / 3, 0, 1) * 0.8
    colour = np.clip(colour - excess[..., None] * tint, 0, 255)

    colour = np.where(backdrop[..., None], inside, colour)
    alpha = np.where(glow, glow_alpha, alpha)
    colour = np.where(glow[..., None], glow_colour, colour)
    # Fully transparent pixels keep a colour only next to the edge, so scaling can't darken it.
    colour[ndimage.distance_transform_edt(alpha == 0) > 4] = 0
    return Image.fromarray(np.dstack([colour, alpha * 255]).round().astype("uint8"))


def carry_eyes(old_open, old_closed, portrait):
    """The new portrait with the closed eyes of the old pair: whatever differs between the two."""
    before, eyes = (np.asarray(im.convert("RGBA"), int)[..., :3] for im in (old_open, old_closed))
    out = np.asarray(portrait).copy()
    changed = np.abs(eyes - before).max(2) > 0
    out[changed, :3] = eyes[changed]
    return Image.fromarray(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only")
    ap.add_argument("--sheet")
    a = ap.parse_args()
    names = sorted(f[:-4] for f in os.listdir(SOURCES) if f.endswith(".png"))
    if a.only:
        names = [n for n in names if n in a.only.split(",")]
    frames, flagged = [], False
    for name in names:
        source = Image.open(os.path.join(SOURCES, f"{name}.png")).convert("RGB")
        portrait = cut_out(np.asarray(source, float), GLOW.get(name, []))
        path, closed_path = (os.path.join(PORTRAITS, f"{name}{end}.png") for end in ("", "__closed"))
        frames.append(portrait)
        if os.path.exists(closed_path):
            closed = carry_eyes(Image.open(path), Image.open(closed_path), portrait)
            closed.save(closed_path, optimize=True)
            frames.append(closed)
        portrait.save(path, optimize=True)
        warnings = verify_cutout(np.asarray(portrait)[..., 3].astype(float))
        flagged |= bool(warnings)
        for w in warnings:
            print(f"WARN: {name}: {w}")
        print(f"done: {name}")
    if a.sheet:
        side, across = 480, 4
        rows = -(-len(frames) // across)
        sheet = Image.new("RGB", (side * across, side * rows * 3))
        for k, colour in enumerate(("white", "#ffd9e4", "#2d3a66")):
            sheet.paste(colour, (0, k * rows * side, side * across, (k + 1) * rows * side))
            for i, frame in enumerate(frames):
                sheet.paste(frame, (i % across * side, (k * rows + i // across) * side), frame)
        sheet.save(a.sheet)
    sys.exit(1 if flagged else 0)


if __name__ == "__main__":
    main()
