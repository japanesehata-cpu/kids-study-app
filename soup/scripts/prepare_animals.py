#!/usr/bin/env python3
"""Turns the pictures of the animals (art/, see picture-prompts.md) into the ones the game uses.

An animal becomes two files, so that the game can paint it in the colours of the soup:
  friend-<name>.webp        lines, shadows and face, see-through where there is only plain colour
  friend-<name>-areas.webp  three masks side by side: the whole animal, body, belly. What is in
                            the first only are the limbs: ears, arms, feet, tail.
Each was drawn twice, with the lines in the same places: in flat colours, which tell the areas
apart, and with shadows.

Usage: python3 soup/scripts/prepare_animals.py [names]
Requires Pillow, numpy and scipy.
"""
import sys
from itertools import combinations
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import ConvexHull

from prepare_friends import HEIGHT, OUT, UNIT, WIDTH, framed, koko_line, save, without_background

ART = Path(__file__).parent.parent / 'art'
SHADOW = np.array([104.0, 66, 92])
BLUSH = np.array([255.0, 128, 150])
LIGHT = np.array([0.3, 0.6, 0.1])

# Flat colours, shadows, and which of the two has the better lines.
SHEETS = {
    'a': ('animals-1-flat', 'animals-1-shaded', 'flat'),
    'b': ('animals-2-flat', 'animals-2-shaded', 'shaded'),
    'c': ('animals-3-flat', 'animals-3-shaded', 'shaded'),
    'd': ('animals-4-shaded', 'animals-4-shaded', 'shaded'),
}
# Sheet, left and right edge, middle of the body, soles, and units of the game per pixel.
ANIMALS = {
    'rabbit': ('a', 50, 420, 237, 681, 0.394),
    'bear': ('a', 462, 850, 672, 681, 0.41),
    'penguin': ('a', 885, 1310, 1098, 681, 0.43),
    'chick': ('b', 50, 430, 238, 681, 0.42),
    'kitten': ('b', 478, 890, 672, 681, 0.41),
    'puppy': ('b', 900, 1310, 1099, 681, 0.43),
    'squirrel': ('c', 80, 482, 238, 681, 0.41),
    'sheep': ('c', 455, 890, 672, 681, 0.42),
    'lion': ('c', 905, 1310, 1099, 681, 0.42),
    'owl': ('d', 15, 485, 252, 681, 0.43),
    'unicorn': ('d', 510, 865, 672, 681, 0.394),
    'dragon': ('d', 905, 1330, 1098, 681, 0.43),
}
# The flat picture has the shadow of the chin in the colour of the limbs: outline of what is body.
BODY = {'bear': [(530, 340), (820, 340), (762, 410), (752, 434), (602, 434), (588, 412)]}
# Drawn without lashes: whose to add.
LASHES = {'puppy': 'kitten', 'dragon': 'unicorn'}
NUDE, LIMB, TRUNK, BELLY = range(4)


def eyes(rgb):
    """Of each of the two eyes: the iris, and the white beside it."""
    dark = nd.binary_opening(rgb.sum(-1) < 260, iterations=6)
    parts, count = nd.label(dark)
    spots = [(i, (parts == i).sum(), nd.center_of_mass(parts == i)[0]) for i in range(1, count + 1)]
    # Two of one size on one level, unlike nose and mouth.
    pairs = [(abs(a[1] - b[1]) / 50 + abs(a[2] - b[2]), a[0], b[0]) for a, b in combinations(spots, 2) if 350 < min(a[1], b[1]) < 900]
    found = []
    for i in min(pairs)[1:]:
        down, across = nd.find_objects(parts)[i - 1]
        near = np.zeros(dark.shape, bool)
        near[down.start - 12:down.stop + 22, across.start - 26:across.stop + 26] = True
        drawn = (rgb.sum(-1) < 470) & near
        strokes, _ = nd.label(drawn)
        own = strokes == np.bincount(strokes[parts == i])[1:].argmax() + 1
        # The outer rim hangs on the lid, so that iris, rim and lashes are one piece.
        ys, xs = np.where(own)
        points = np.stack([xs, ys], 1)
        hull = Image.new('L', (dark.shape[1], dark.shape[0]))
        ImageDraw.Draw(hull).polygon([tuple(map(int, points[j])) for j in ConvexHull(points).vertices], fill=255)
        hull = np.asarray(hull) > 0
        iris = nd.binary_fill_holes(nd.binary_opening(nd.binary_fill_holes(own), iterations=5))
        light, _ = nd.label(hull & ~own & ~iris)
        beside = np.unique(light[nd.binary_dilation(iris, iterations=4)])
        sizes = np.bincount(light.ravel())
        white = np.isin(light, [k for k in beside if k and sizes[k] > 40])
        found.append((iris, white, hull))
    return sorted(found, key=lambda eye: np.where(eye[0])[1].mean())


def with_lashes(rgb, other):
    """Copies the lashes, the dark strokes outside the rim, from one pair of eyes to another."""
    result = rgb.copy()
    for side, (ours, theirs) in enumerate(zip(eyes(rgb), eyes(other))):
        (y, x), (v, u) = ([w.mean() for w in np.where(eye[0])] for eye in (ours, theirs))
        ys, xs = np.where(nd.binary_dilation(theirs[2], iterations=3))
        left, right = (xs.min(), int(u) - 24) if side == 0 else (int(u) + 24, xs.max())
        top, bottom = ys.min() - 2, int(v) + 8
        down, over = round(y - v), round(x - u)
        place = (slice(top + down, bottom + down), slice(left + over, right + over))
        result[place] = np.minimum(result[place], other[top:bottom, left:right])
    return result


def split(lines, flat, shaded, alpha, ink_color, same, body=None):
    """Returns the drawing without its plain colours (RGBA) and where they were (three masks)."""
    height, width = alpha.shape
    inside = alpha > 0.5
    ys, xs = np.mgrid[:height, :width]
    pair = eyes(lines)
    eye_y = np.mean([np.where(iris)[0].mean() for iris, _, _ in pair])
    left, right = (np.where(iris)[1].mean() for iris, _, _ in pair)
    apart = right - left
    neck = eye_y + apart

    r, g, b = (flat[..., i] for i in range(3))
    low, spread = flat.min(-1), np.ptp(flat, axis=-1)
    kinds = np.zeros((height, width), int)
    kinds[inside & (b - r > 42) & (low > 130) & (b >= g)] = LIMB
    kinds[inside & (low > 196) & (spread < 24)] = TRUNK
    pink = nd.binary_opening(inside & (r - g > 22) & (low > 185) & (ys > neck), iterations=3)
    kinds[pink] = BELLY
    if body:
        area = Image.new('L', (width, height))
        ImageDraw.Draw(area).polygon(body, fill=255)
        kinds[(np.asarray(area) > 0) & (kinds == LIMB)] = TRUNK
    # Without specks, which are blends on the edge of something else.
    for kind in (LIMB, TRUNK, BELLY):
        parts, count = nd.label(kinds == kind)
        sizes = np.bincount(parts.ravel())
        kinds[(kinds == kind) & (sizes[parts] < 60)] = NUDE
    nearest = nd.distance_transform_edt(kinds == NUDE, return_distances=False, return_indices=True)
    kinds = np.where(nd.binary_dilation(alpha > 0.02), kinds[tuple(nearest)], NUDE)

    # Smooth borders where no line hides them.
    counts = [nd.gaussian_filter((kinds == kind).astype(float), 2) for kind in (LIMB, TRUNK, BELLY)]
    kinds = np.where(kinds == NUDE, NUDE, np.argmax(counts, 0) + 1)

    light, own_light = lines @ LIGHT, shaded @ LIGHT
    r, g, b = (lines[..., i] for i in range(3))
    cheek = (ys > eye_y + 8) & (ys < eye_y + apart * 0.62) & (np.abs(xs - (left + right) / 2) > apart * 0.45) & (kinds == TRUNK)
    # What keeps its colour on every animal: lines, and the pinks and oranges of face and paws.
    vivid = inside & (np.maximum(r - b, r - g) > 45) & (kinds != BELLY) & ~(cheek & (light > 165))
    vivid |= inside & (r - g > 25) & (light > 148) & (kinds == LIMB)
    core = inside & (light < 148) | vivid
    zone = nd.binary_dilation(core, iterations=3)
    seam = nd.maximum_filter(kinds, 7) != nd.minimum_filter(np.where(kinds == NUDE, 9, kinds), 7)
    plain = inside & ~zone & ~seam & nd.binary_erosion(inside, iterations=3)
    spot = nd.distance_transform_edt(~plain, return_distances=False, return_indices=True)

    # Shadows, as seen where nothing is drawn.
    base = np.full(own_light.shape, 255.0)
    limb = own_light[plain & (kinds == LIMB)]
    base[kinds == LIMB] = np.percentile(limb[limb < 232], 70) if (limb < 232).any() else 228
    belly = own_light[plain & (kinds == BELLY)]
    base[kinds == BELLY] = np.median(belly) if belly.size else 222
    shade = np.clip((base - own_light - 5) / (base - SHADOW @ LIGHT), 0, 0.42)
    shine = np.clip((own_light - base - 6) / (255 - base + 1), 0, 1) * (kinds == LIMB) * same * 0.75
    redness = shaded[..., 0] - shaded[..., 1]
    # One clear oval of one tone on each cheek, with the little strokes where there are any.
    oval = nd.binary_opening(cheek & (redness > 20), iterations=4)
    blush = np.where(oval, np.where(redness > 72, 0.75, 0.42), 0)
    shade = np.where(cheek & (redness > 12) | (shaded[..., 0] - shaded[..., 2] > 28) & (kinds == TRUNK), 0, shade)
    shade, shine, blush = (m[tuple(spot)] for m in (shade, shine, blush))
    shade = nd.median_filter(nd.grey_opening(shade, 5), 5)   # without the lines of the other picture
    shade[shade < 0.05] = 0
    shade, shine, blush = (nd.gaussian_filter(m, 0.8) for m in (shade, shine, blush))

    # Lines are one colour, more or less see-through; only what is vivid keeps its own.
    ground = (nd.gaussian_filter(light, 2))[tuple(spot)]
    drawn = zone | ~nd.binary_erosion(inside, iterations=3)
    ink_alpha = np.where(drawn, ((ground - light - 4) / (ground - ink_color @ LIGHT - 12)).clip(0, 1), 0)
    cool = (b - r > 5) & (light > 105)
    ink_alpha[cool] *= 0.6
    own = nd.gaussian_filter(vivid.astype(float), 0.5)
    # White that belongs to eyes and teeth, and claws.
    whites = np.zeros(inside.shape, bool)
    for iris, white, _ in pair:
        whites |= iris | white
    parts, _ = nd.label(inside & (light > 200) & ~vivid & (ys > eye_y))
    sizes = np.bincount(parts.ravel())
    small = (parts > 0) & (sizes[parts] < 330) & (kinds == TRUNK)
    mouth = (ys < neck) & (np.abs(xs - (left + right) / 2) < apart * 0.45)
    whites |= nd.binary_dilation(small & mouth, iterations=1)
    own = np.maximum(own, nd.gaussian_filter(whites.astype(float), 0.6))
    ink = ink_color * (1 - own[..., None]) + lines * own[..., None]
    ink_alpha = np.maximum(ink_alpha, own)
    ink_alpha[ink_alpha < 0.08] = 0

    # Blush under shadow and shine, all of them under the lines.
    color, total = np.zeros(lines.shape), np.zeros(alpha.shape)
    for layer, amount in ((BLUSH, blush), (SHADOW, shade), (np.array([255.0] * 3), shine), (ink, ink_alpha)):
        rest = total * (1 - amount)
        color = (layer * amount[..., None] + color * rest[..., None]) / np.maximum(amount + rest, 1e-6)[..., None]
        total = amount + rest
    total[total < 0.03] = 0
    color[total == 0] = SHADOW
    drawing = np.dstack([color.clip(0, 255), total * alpha * 255])
    # A little smaller than the outline, which covers the rim.
    whole = np.minimum(alpha, nd.gaussian_filter(nd.binary_erosion(inside, iterations=1).astype(float), 0.6))
    soft = lambda *wanted: np.minimum(nd.gaussian_filter(np.isin(kinds, wanted).astype(float), 0.9), whole)
    return drawing, (whole, soft(TRUNK, BELLY), soft(BELLY))


def sheet(name, left, right):
    return np.asarray(Image.open(ART / f'{name}.jpeg').convert('RGB').crop((left, 0, right, 756)))


def picture(name, line):
    """Lines, flat colours and shadows of one animal without the background, and its shape."""
    key, left, right, *_ = ANIMALS[name]
    flat, shaded, better = SHEETS[key]
    result = []
    for source in (flat, shaded):
        rgb, alpha = without_background(Image.fromarray(sheet(source, left, right)), line)
        # Without a piece of the neighbour.
        parts, _ = nd.label(alpha > 0.02)
        alpha = np.where(parts == np.bincount(parts.ravel())[1:].argmax() + 1, alpha, 0)
        rgb[alpha < 0.02] = 255
        result.append((rgb, alpha))
    (flat_rgb, flat_alpha), (shaded_rgb, shaded_alpha) = result
    return (flat_rgb, flat_rgb, shaded_rgb, flat_alpha) if better == 'flat' else (shaded_rgb, flat_rgb, shaded_rgb, shaded_alpha)


def animal(name, line):
    key, left, _, center, feet, scale = ANIMALS[name]
    lines, flat, shaded, alpha = picture(name, line)
    if name in LASHES:
        lines = with_lashes(lines, picture(LASHES[name], line)[0])
    body = [(x - left, y) for x, y in BODY[name]] if name in BODY else None
    drawing, masks = split(lines, flat, shaded, alpha, line, SHEETS[key][0] == SHEETS[key][1], body)
    center, scale = center - left, scale * UNIT
    save(framed(drawing, center, feet, scale), f'friend-{name}', quality=70, alpha_quality=36)
    cells = [framed(np.dstack([np.zeros((*m.shape, 3)), m * 255]), center, feet, scale) for m in masks]
    areas = Image.new('RGBA', (cells[0].width * 3, cells[0].height))
    for i, cell in enumerate(cells):
        areas.paste(cell, (i * cell.width, 0))
    save(areas, f'friend-{name}-areas', quality=10, alpha_quality=20)


if __name__ == '__main__':
    line = koko_line()
    for name in ANIMALS:
        if not sys.argv[1:] or name in sys.argv[1:]:
            animal(name, line)
