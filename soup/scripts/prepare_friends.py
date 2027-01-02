#!/usr/bin/env python3
"""Turns the pictures of the special friends (see friend_prompts.py) into the ones the game uses:
one ordinary picture each. The animals are made by prepare_animals.py.

Usage: python3 soup/scripts/prepare_friends.py <folder with s-<ingredient>.png> [names]
Requires Pillow, numpy and scipy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

OUT = Path(__file__).parent.parent / 'public' / 'images'
# The frame of FriendArt.tsx: 200 x 250 units, of which the topmost 30 are for tall ears.
UNIT = 2.3
WIDTH, HEIGHT, FEET = 200, 250, 243
SPECIAL_HEIGHT = 232

# Where green belongs to the picture, with no background in sight.
LEAVES = {'strawberry': [(350, 92, 386, 122), (384, 110, 422, 142)]}
SPECIALS = {
    'strawberry': 'strawberryFairy', 'drop': 'mermaid', 'lemon': 'sunFairy', 'grape': 'grapeWitch',
    'star': 'starWizard', 'flower': 'flowerFairy', 'bubble': 'bubbleFairy', 'rainbow': 'rainbowQueen',
    'crown': 'smallPrincess', 'ribbon': 'ballerina', 'wings': 'angel', 'shoes': 'shoemaker',
}


def line_color(rgb, alpha):
    """Of the outline, just inside the edge."""
    inside = alpha > 0.9
    ring = nd.binary_erosion(inside, iterations=2) & ~nd.binary_erosion(inside, iterations=4)
    dark = rgb[ring]
    return np.median(dark[dark.sum(1) < 360], 0)


def koko_line():
    rgba = np.asarray(Image.open(OUT / 'princess.webp').convert('RGBA')).astype(float)
    return line_color(rgba[..., :3], rgba[..., 3] / 255)


def without_background(image, line, leaves=()):
    a = np.asarray(image.convert('RGB')).astype(float)
    ground = np.median(np.concatenate([a[:15].reshape(-1, 3), a[-15:].reshape(-1, 3)]), 0)
    excess = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    full = ground[1] - max(ground[0], ground[2])
    alpha = np.clip(1 - (excess - 6) / (full * 0.8), 0, 1)
    alpha[excess > full * 0.7] = 0
    leaf = np.zeros(alpha.shape, bool)
    for left, top, right, bottom in leaves:
        leaf[top:bottom, left:right] = True
    alpha[leaf] = 1
    parts, count = nd.label(alpha > 0.5)
    sizes = np.concatenate([[0], nd.sum(alpha > 0.5, parts, range(1, count + 1))])
    alpha *= nd.binary_dilation(sizes[parts] > alpha.size * 0.003, iterations=2)   # without specks
    rgb = (a - (1 - alpha[..., None]) * ground) / np.maximum(alpha[..., None], 0.05)
    rgb[..., 1] = np.where(leaf, rgb[..., 1], np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2])))
    rgb = np.clip(rgb, 0, 255)
    dark = np.clip((300 - rgb.sum(-1)) / 130, 0, 1)[..., None]
    return np.clip(rgb + (line - line_color(rgb, alpha)) * dark, 0, 255), alpha


def framed(rgba, center, feet, scale):
    """Puts the picture into the common frame, `scale` pixels of the result per source pixel."""
    image = Image.fromarray(rgba.round().astype(np.uint8)).convert('RGBa')
    size = (round(WIDTH * UNIT), round(HEIGHT * UNIT))
    left, top = center - size[0] / 2 / scale, feet - FEET * UNIT / scale
    box = (left, top, left + size[0] / scale, top + size[1] / scale)
    return image.transform(size, Image.AFFINE, (1 / scale, 0, box[0], 0, 1 / scale, box[1]), Image.BICUBIC).convert('RGBA')


def save(image, name, **options):
    path = OUT / f'{name}.webp'
    image.save(path, method=6, **options)
    print(f'{path.name}: {image.width}x{image.height}, {path.stat().st_size / 1024:.0f} KB')


def special(source, name, line, leaves):
    rgb, alpha = without_background(Image.open(source), line, leaves)
    ys, xs = np.where(alpha > 0.1)
    scale = min(SPECIAL_HEIGHT * UNIT / (ys.max() - ys.min()), (WIDTH + 8) * UNIT / (xs.max() - xs.min()))
    save(framed(np.dstack([rgb, alpha * 255]), (xs.min() + xs.max()) / 2, ys.max(), scale), f'friend-{name}', quality=78, alpha_quality=70)


def main():
    folder, only = Path(sys.argv[1]), sys.argv[2:]
    line = koko_line()
    for source, name in SPECIALS.items():
        if (not only and (folder / f's-{source}.png').exists()) or source in only:
            special(folder / f's-{source}.png', name, line, LEAVES.get(source, ()))


if __name__ == '__main__':
    main()
