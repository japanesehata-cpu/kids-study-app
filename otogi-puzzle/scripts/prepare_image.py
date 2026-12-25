#!/usr/bin/env python3
"""Turns a picture made in Gemini into one the games can use: the flat backdrop becomes
transparent, the margins are trimmed, and it is shrunk to the size it is shown at.

Unlike scripts/remove_bg.py this keys on how much of the backdrop is mixed into each pixel,
so small enclosed gaps (between a neck and the hair) clear too and no coloured rim is left.
It needs a backdrop of pure blue, green or magenta that the character itself does not use.

Usage: python3 otogi-puzzle/scripts/prepare_image.py <input> <output.png> <longest side> [x0,y0,x1,y1]
The optional box (pixels of the input) keeps only that part, e.g. the head.
Requires Pillow + numpy.
"""
import sys
import numpy as np
from PIL import Image

BACKDROPS = {'blue': (0, 0, 1), 'green': (0, 1, 0), 'magenta': (1, 0, 1)}
# How strongly the backdrop's own channels stand out: pastels stay below CLEAR_FROM.
CLEAR_FROM, CLEAR_AT = 0.22, 0.80


def key(rgb: np.ndarray) -> np.ndarray:
    corners = np.concatenate([rgb[:40, :40], rgb[:40, -40:], rgb[-40:, :40], rgb[-40:, -40:]]).reshape(-1, 3)
    backdrop = np.median(corners, axis=0)
    name, on = min(BACKDROPS.items(), key=lambda b: np.abs(backdrop - b[1]).sum())
    if np.abs(backdrop - on).sum() > 0.3:
        sys.exit(f'the backdrop {backdrop.round(2)} is not pure blue, green or magenta')
    on = np.array(on, dtype=bool)
    excess = rgb[..., on].min(axis=-1) - rgb[..., ~on].max(axis=-1)
    alpha = 1 - np.clip((excess - CLEAR_FROM) / (CLEAR_AT - CLEAR_FROM), 0, 1)
    # Take the backdrop's share back out of the half-transparent edge.
    color = (rgb - (1 - alpha[..., None]) * backdrop) / np.maximum(alpha[..., None], 0.05)
    # Whatever tint remains there is the backdrop's, never the character's.
    limit = color[..., ~on].max(axis=-1, keepdims=True) + CLEAR_FROM * 0.6
    edge = alpha < 1
    color[edge] = np.where(on, np.minimum(color, limit), color)[edge]
    print(f'{name} backdrop, {(alpha == 0).mean():.0%} cleared')
    return np.dstack([np.clip(color, 0, 1), alpha])


def main() -> None:
    source, target, longest = sys.argv[1], sys.argv[2], int(sys.argv[3])
    rgba = key(np.asarray(Image.open(source).convert('RGB'), dtype=np.float32) / 255)
    image = Image.fromarray((rgba * 255).round().astype(np.uint8), 'RGBA')
    if len(sys.argv) > 4:
        image = image.crop(tuple(int(n) for n in sys.argv[4].split(',')))
    else:
        image = image.crop(image.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
    scale = min(1, longest / max(image.size))
    # Premultiplied, or the hidden backdrop colour would bleed back in while shrinking.
    image = image.convert('RGBa').resize([round(n * scale) for n in image.size], Image.LANCZOS).convert('RGBA')
    image.save(target, optimize=True)
    print(f'{target}: {image.size[0]}x{image.size[1]}')


main()
