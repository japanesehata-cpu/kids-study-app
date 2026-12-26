#!/usr/bin/env python3
"""Draws the pieces of the rainbow (public/images/piece-*.webp). They have to meet exactly, so
they are computed and not painted. The colours are the same from both edges to the middle: a
piece can come to lie either way round.

Usage: python3 rainbow-path/scripts/draw_pieces.py
Requires Pillow + numpy.
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'public' / 'images'
SIZE, FINE = 256, 4
LINE = (123, 84, 68)
# Distance from the middle of the road, in parts of the cell, and the colour up to there.
BANDS = [(0.055, (190, 215, 245)), (0.115, (184, 222, 196)), (0.18, (253, 231, 160)), (0.262, (250, 184, 200))]
EDGE = 0.285
SHADE = 0.93


def painted(across):
    """`across`: distance from the middle of the road. Light and shadow are the same on both
    sides too, or they would jump from one side to the other where two pieces meet."""
    far = np.abs(across)
    rgb = np.zeros((*far.shape, 3)) + LINE
    for limit, colour in reversed(BANDS):
        rgb[far <= limit] = colour
    shaded = (far > 0.232) & (far <= BANDS[-1][0])
    rgb[shaded] *= SHADE
    glow = far <= 0.018
    rgb[glow] = 0.5 * rgb[glow] + 0.5 * 255
    alpha = far <= EDGE
    return np.dstack([rgb, alpha * 255.0])


def save(name, rgba):
    alpha = rgba[..., 3:] / 255
    small = (rgba[..., :3] * alpha).reshape(SIZE, FINE, SIZE, FINE, 3).mean((1, 3))
    cover = alpha.reshape(SIZE, FINE, SIZE, FINE, 1).mean((1, 3))
    rgb = small / np.maximum(cover, 1e-6)
    Image.fromarray(np.dstack([rgb, cover * 255]).round().astype(np.uint8)).save(OUT / f'piece-{name}.webp', lossless=True, method=6)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    at = (np.arange(SIZE * FINE) + 0.5) / (SIZE * FINE)
    x, y = np.meshgrid(at, at)
    save('straight', painted(x - 0.5))
    # From the top to the right, around the corner between them.
    save('curve', painted(np.hypot(1 - x, y) - 0.5))
    # A drawn road that goes no further: from the top to the middle, with a round end.
    end = np.where(y < 0.5, x - 0.5, np.hypot(x - 0.5, y - 0.5))
    save('end', painted(end))


if __name__ == '__main__':
    main()
