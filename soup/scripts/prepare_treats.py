#!/usr/bin/env python3
"""Turns the pictures of what the animals like (see friend_prompts.py) into the ones the game uses.

Usage: python3 soup/scripts/prepare_treats.py <folder with t-<name>.png> [names]
Requires Pillow, numpy and scipy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

OUT = Path(__file__).parent.parent / 'public' / 'images'
TREATS = ['carrot', 'egg', 'honey', 'fish', 'bone', 'acorn', 'ice', 'yarn', 'meat', 'moon', 'candy', 'flame']
SIZE, MARGIN = 256, 8


def cut_out(image):
    """Ice may be a little green inside: only what is connected to the edge, or as green as the
    ground (in the loop of the yarn), is background."""
    a = np.asarray(image.convert('RGB')).astype(float)
    ground = np.median(np.concatenate([a[:15].reshape(-1, 3), a[-15:].reshape(-1, 3)]), 0)
    red, green, blue = np.moveaxis(a, -1, 0)
    # The ground is green, or magenta behind what is green itself.
    if ground[1] > ground[0]:
        excess, full = green - np.maximum(red, blue), ground[1] - max(ground[0], ground[2])
    else:
        excess, full = np.minimum(red, blue) - green, min(ground[0], ground[2]) - ground[1]
    parts, count = nd.label(excess > full * 0.5)
    greenest = np.concatenate([[0], nd.median(excess, parts, range(1, count + 1))])
    edge = np.concatenate([parts[0], parts[-1], parts[:, 0], parts[:, -1]])
    outside = (np.isin(parts, edge) | (greenest[parts] > full * 0.8)) & (parts > 0)
    solid, count = nd.label(~outside)
    solid = solid == 1 + np.argmax(nd.sum(~outside, solid, range(1, count + 1)))
    alpha = np.clip(1 - excess / (full * 0.8), 0, 1) * nd.binary_dilation(solid, iterations=2)
    alpha[nd.binary_erosion(solid, iterations=3)] = 1
    rgb = (a - (1 - alpha[..., None]) * ground) / np.maximum(alpha[..., None], 0.05)
    if ground[1] > ground[0]:
        rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]))
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha * 255]).round().astype(np.uint8), 'RGBA')


def framed(image):
    image = image.crop(image.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox())
    scale = (SIZE - 2 * MARGIN) / max(image.size)
    image = image.resize([round(n * scale) for n in image.size], Image.LANCZOS)
    frame = Image.new('RGBA', (SIZE, SIZE))
    frame.paste(image, [(SIZE - n) // 2 for n in image.size])
    return frame


source = Path(sys.argv[1])
for name in sys.argv[2:] or TREATS:
    framed(cut_out(Image.open(source / f't-{name}.png'))).save(OUT / f'{name}.webp', quality=74, method=6)
    print(name, (OUT / f'{name}.webp').stat().st_size)
