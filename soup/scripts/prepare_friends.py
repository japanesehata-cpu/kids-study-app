#!/usr/bin/env python3
"""Turns the drawings of the guests (art/guests-*.jpeg, see picture-prompts.md) into the pictures
the game uses: one ordinary picture each. The animals are made by prepare_animals.py.

Usage: python3 soup/scripts/prepare_friends.py [output folder] [names]
Requires Pillow, numpy and scipy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

APP = Path(__file__).resolve().parent.parent
IMAGES = APP / 'public' / 'images'
# The frame of FriendArt.tsx: 200 x 250 units, of which the topmost 30 are for tall ears.
UNIT = 2.3
WIDTH, HEIGHT, FEET = 200, 250, 243
GUEST_HEIGHT = 232
# Who stands on which drawing, from left to right.
SHEETS = {
    'guests-1': ['strawberryFairy', 'flowerFairy', 'sunFairy'],
    'guests-2': ['bubbleFairy', 'mermaid', 'angel'],
    'guests-3': ['grapeWitch', 'starWizard', 'shoemaker'],
    'guests-4': ['smallPrincess', 'rainbowQueen', 'ballerina'],
}


def line_color(rgb, alpha):
    """Of the outline, just inside the edge."""
    inside = alpha > 0.9
    ring = nd.binary_erosion(inside, iterations=2) & ~nd.binary_erosion(inside, iterations=4)
    dark = rgb[ring]
    return np.median(dark[dark.sum(1) < 360], 0)


def koko_line():
    rgba = np.asarray(Image.open(IMAGES / 'princess.webp').convert('RGBA')).astype(float)
    return line_color(rgba[..., :3], rgba[..., 3] / 255)


def without_background(image, line):
    """The ground is pure green, or pure blue behind what is green itself."""
    a = np.asarray(image.convert('RGB')).astype(float)
    ground = np.median(np.concatenate([a[:15].reshape(-1, 3), a[-15:].reshape(-1, 3)]), 0)
    key = int(np.argmax(ground))
    others = np.max(np.delete(a, key, axis=-1), axis=-1)
    full = ground[key] - np.max(np.delete(ground, key))
    excess = a[..., key] - others
    alpha = np.clip(1 - (excess - full * 0.12) / (full * 0.7), 0, 1)
    # Light blue and lilac are no ground: only what touches some of the pure ground is.
    pure = nd.binary_dilation(excess > full * 0.35, iterations=4)
    alpha[~pure] = 1
    parts, count = nd.label(alpha > 0.5)
    sizes = np.concatenate([[0], nd.sum(alpha > 0.5, parts, range(1, count + 1))])
    alpha *= nd.binary_dilation(sizes[parts] > alpha.size * 0.0005, iterations=2)   # without specks
    rgb = (a - (1 - alpha[..., None]) * ground) / np.maximum(alpha[..., None], 0.05)
    # The compression bleeds the ground into the outlines, a few pixels deep.
    rim = nd.binary_dilation(alpha < 0.98, iterations=3)
    rgb[..., key] = np.where(rim, np.minimum(rgb[..., key], np.max(np.delete(rgb, key, axis=-1), axis=-1)), rgb[..., key])
    rgb = np.clip(rgb, 0, 255)
    dark = np.clip((300 - rgb.sum(-1)) / 130, 0, 1)[..., None]
    return np.clip(rgb + (line - line_color(rgb, alpha)) * dark, 0, 255), alpha


def columns(alpha, count):
    """Where one guest ends and the next begins: in the widest gaps between them."""
    empty = ~(alpha > 0.3).any(axis=0)
    gaps, n = nd.label(empty)
    inner = [(s[0].start, s[0].stop) for s in nd.find_objects(gaps) if s[0].start > 0 and s[0].stop < len(empty)]
    widest = sorted(sorted(inner, key=lambda g: g[0] - g[1])[:count - 1])
    if len(widest) < count - 1:
        raise SystemExit(f'No clear gaps between {count} guests')
    cuts = [0, *(round(sum(g) / 2) for g in widest), len(empty)]
    return list(zip(cuts, cuts[1:]))


def framed(rgba, center, feet, scale):
    """Puts the picture into the common frame, `scale` pixels of the result per source pixel."""
    image = Image.fromarray(rgba.round().astype(np.uint8)).convert('RGBa')
    size = (round(WIDTH * UNIT), round(HEIGHT * UNIT))
    left, top = center - size[0] / 2 / scale, feet - FEET * UNIT / scale
    box = (left, top, left + size[0] / scale, top + size[1] / scale)
    reach = int(max(image.size) * 2)
    wide = Image.new('RGBa', (image.width + 2 * reach, image.height + 2 * reach))
    wide.paste(image, (reach, reach))
    return wide.resize(size, Image.LANCZOS, box=tuple(v + reach for v in box)).convert('RGBA')


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else IMAGES
    only = sys.argv[2:]
    line = koko_line()
    for sheet, names in SHEETS.items():
        drawing = APP / 'art' / f'{sheet}.jpeg'
        if not drawing.exists() or (only and not set(only) & set(names)):
            continue
        rgb, alpha = without_background(Image.open(drawing), line)
        rgba = np.dstack([rgb, alpha * 255])
        for name, (left, right) in zip(names, columns(alpha, len(names))):
            if only and name not in only:
                continue
            ys, xs = np.where(alpha[:, left:right] > 0.1)
            scale = min(GUEST_HEIGHT * UNIT / (ys.max() - ys.min()), (WIDTH - 2) * UNIT / (xs.max() - xs.min()))
            picture = framed(rgba[:, left:right], (xs.min() + xs.max()) / 2, ys.max(), scale)
            path = out / f'friend-{name}.webp'
            picture.save(path, quality=78, alpha_quality=70, method=6)
            print(f'{path.name}: x{scale:.2f}, {path.stat().st_size / 1024:.0f} KB')


if __name__ == '__main__':
    main()
