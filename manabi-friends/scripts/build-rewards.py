#!/usr/bin/env python3
"""Turns the drawing of the rewards (artwork/rewards.jpeg, made in the web version of Gemini with
the prompt below) into the pictures of the results screen (StampReward.tsx).

Usage: python3 manabi-friends/scripts/build-rewards.py [output folder]
Requires Pillow, numpy and scipy.

The prompt, sent with a picture of Momo, Koko and Sora side by side:

Create an image. Four separate celebratory reward objects for a children's app, arranged in a 2
x 2 grid with very wide gaps between them, each one large, centered in its own quarter and
complete. They belong to the same world as the three attached characters: polished soft pastel
3D-animation rendering, smooth rounded chubby shapes, gentle studio light from the upper front,
clean highlights, warm candy colors. TOP LEFT, a medal seen exactly from the front: a thick
round golden medal with a softly raised plump star in the middle and a scalloped rounded rim,
hanging from a short wide V-shaped ribbon in pastel pink with a cream stripe, the ribbon
complete with its two rounded upper ends joined. TOP RIGHT, a plump glossy heart in strawberry-
milk pink. BOTTOM LEFT, a plump four-pointed sparkle with softly rounded tips and curved sides,
in pale shining gold. BOTTOM RIGHT, a plump five-pointed star with well rounded tips in warm
golden yellow. All four objects are solid and opaque. No faces, no eyes, no characters, no
letters, no numbers, no text, no small extra sparkles, no glow around the objects, no shadows on
the ground. Flat solid pure blue #0000FF background, no blue on the objects. Landscape format.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

APP = Path(__file__).resolve().parent.parent
# What lies where on the drawing. A device keeps a picture under its name for good, so a new
# drawing needs new names, here and in StampReward.tsx.
NAMES = [['medal-gold', 'heart-pink'], ['sparkle-gold', 'star-gold']]
SIZE, MARGIN = 320, 6


def cut_out(image):
    """The ground is pure green, or pure blue behind what is green itself."""
    a = np.asarray(image.convert('RGB')).astype(float)
    ground = np.median(np.concatenate([a[:15].reshape(-1, 3), a[-15:].reshape(-1, 3)]), 0)
    key = int(np.argmax(ground))
    excess = a[..., key] - np.max(np.delete(a, key, axis=-1), axis=-1)
    full = ground[key] - np.max(np.delete(ground, key))
    alpha = np.clip(1 - (excess - full * 0.12) / (full * 0.7), 0, 1)
    # Light blue is no ground: only what touches some of the pure ground is.
    alpha[~nd.binary_dilation(excess > full * 0.7, iterations=4)] = 1
    rgb = (a - (1 - alpha[..., None]) * ground) / np.maximum(alpha[..., None], 0.05)
    # The compression bleeds the ground into the outlines, a few pixels deep.
    rim = nd.binary_dilation(alpha < 0.98, iterations=3)
    rgb[..., key] = np.where(rim, np.minimum(rgb[..., key], np.max(np.delete(rgb, key, axis=-1), axis=-1)), rgb[..., key])
    return np.dstack([np.clip(rgb, 0, 255), alpha * 255])


def cells(rgba, rows, columns):
    """Every connected piece belongs to the cell its middle lies in."""
    solid = rgba[..., 3] > 128
    parts, count = nd.label(solid)
    sizes = nd.sum(solid, parts, range(1, count + 1))
    middles = nd.center_of_mass(solid, parts, range(1, count + 1))
    for row in range(rows):
        for column in range(columns):
            own = [i + 1 for i, (y, x) in enumerate(middles)
                   if sizes[i] > solid.size * 0.0002 and int(y * rows / solid.shape[0]) == row and int(x * columns / solid.shape[1]) == column]
            item = rgba.copy()
            item[..., 3] *= nd.binary_dilation(np.isin(parts, own), iterations=2)
            yield row, column, Image.fromarray(item.round().astype(np.uint8))


def framed(image):
    image = image.crop(image.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox())
    scale = (SIZE - 2 * MARGIN) / max(image.size)
    # Premultiplied, or the hidden ground would bleed back in while shrinking.
    image = image.convert('RGBa').resize([round(n * scale) for n in image.size], Image.LANCZOS).convert('RGBA')
    frame = Image.new('RGBA', (SIZE, SIZE))
    frame.paste(image, [(SIZE - n) // 2 for n in image.size])
    return frame


out = Path(sys.argv[1]) if len(sys.argv) > 1 else APP / 'public' / 'images' / 'rewards'
for row, column, item in cells(cut_out(Image.open(APP / 'artwork' / 'rewards.jpeg')), len(NAMES), len(NAMES[0])):
    path = out / f'{NAMES[row][column]}.png'
    framed(item).save(path, optimize=True)
    print(path.name, path.stat().st_size)
