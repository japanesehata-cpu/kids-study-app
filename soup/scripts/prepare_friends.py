#!/usr/bin/env python3
"""Turns the pictures of the friends (see friend_prompts.py) into the ones the game uses.

An animal becomes two files, so that the game can paint it in the colours of the soup:
  friend-<name>.webp        lines, shadows and face, see-through where there is only plain colour
  friend-<name>-areas.webp  three masks side by side: the whole animal, body, belly. What is in
                            the first only are the limbs: ears, arms, feet, tail.
A special friend is one ordinary picture.

Usage: python3 soup/scripts/prepare_friends.py <folder with a-<animal>.png and s-<ingredient>.png> [names]
Requires Pillow, numpy and scipy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import ConvexHull

OUT = Path(__file__).parent.parent / 'public' / 'images'
# The frame of FriendArt.tsx: 200 x 250 units, of which the topmost 30 are for tall ears.
UNIT = 2.3
WIDTH, HEIGHT, FEET, HEAD = 200, 250, 243, 112
SPECIAL_HEIGHT = 232
SHADOW = np.array([104.0, 66, 92])
WHITE = np.array([255.0, 255, 255])
PINK = np.array([250.0, 230, 226])
BLUSH = np.array([255.0, 128, 150])

# In the source picture: middle of the body, soles of the feet, width of the head without ears.
ANIMALS = {
    'rabbit': (287, 726, 330),
    'penguin': (288, 702, 414),
    'chick': (288, 730, 436),
    'bear': (288, 728, 421),
    'owl': (288, 723, 436),
    'squirrel': (226, 692, 373),
    'sheep': (274, 715, 372),
    'unicorn': (280, 729, 362),
    'lion': (274, 717, 410),
    'kitten': (288, 721, 437),
    'dragon': (288, 738, 424),
    'puppy': (270, 698, 352),
}
# Stray strokes on plain white, painted over: left, top, right, bottom.
STRAY = {'owl': [(232, 484, 268, 526), (224, 278, 246, 334), (290, 278, 312, 336)]}
# Animals drawn without the whites of the eyes get the eyes of another: whose, and how large.
EYES = {'bear': ('squirrel', 0.98), 'penguin': ('rabbit', 1.02), 'lion': ('rabbit', 1)}
# A body paler than the head: a spot on each, the top of the body, and the belly to paint (middle, radii).
PALE = {'penguin': ((288, 100), (288, 560), 432, (288, 556, 100, 88))}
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


def pieces(mask, least):
    """Connected parts of the mask: the large ones, and all the small ones."""
    parts, count = nd.label(mask)
    if count == 0:
        return mask, mask
    sizes = np.concatenate([[0], nd.sum(mask, parts, range(1, count + 1))])
    return mask & (sizes[parts] >= least), mask & (sizes[parts] < least)


def around_eyes(rgb, inside):
    """The two large dark spots with all that lies in and right around them."""
    dark = nd.binary_opening((rgb.sum(-1) < 200) & inside, iterations=5)
    parts, count = nd.label(dark)
    largest = 1 + np.argsort(nd.sum(dark, parts, range(1, count + 1)))[-2:]
    return nd.binary_dilation(nd.binary_fill_holes(nd.binary_closing(np.pad(np.isin(parts, largest), 40), iterations=20)), iterations=9)[40:-40, 40:-40]


def eyes(a):
    """Of a picture as it was drawn: the middle of each eye, and its shape with lashes and white."""
    dark = nd.binary_opening(a.sum(-1) < 200, iterations=5)
    parts, count = nd.label(dark)
    largest = 1 + np.argsort(nd.sum(dark, parts, range(1, count + 1)))[-2:]
    found = []
    for down, across in (nd.find_objects(parts)[i - 1] for i in largest):
        core = (slice(down.start, down.stop), slice(across.start, across.stop))
        near = np.zeros(dark.shape, bool)
        near[down.start - 30:down.stop + 25, across.start - 35:across.stop + 35] = True
        # Everything drawn that touches the pupil, or nearly: lashes, rims, the fold above.
        strokes, _ = nd.label(nd.binary_dilation(a.sum(-1) < 440, iterations=3) & near)
        ys, xs = np.where((strokes == np.bincount(strokes[core].ravel())[1:].argmax() + 1) & (a.sum(-1) < 440))
        points = np.stack([xs, ys], 1)
        shape = Image.new('L', (a.shape[1], a.shape[0]))
        ImageDraw.Draw(shape).polygon([tuple(map(int, points[i])) for i in ConvexHull(points).vertices], fill=255)
        middle = ((across.start + across.stop) / 2, (down.start + down.stop) / 2)
        found.append((middle, nd.binary_dilation(np.asarray(shape) > 0, iterations=2)))
    return sorted(found, key=lambda eye: eye[0][0])


def with_eyes_of(image, other, scale):
    a, b = (np.asarray(i.convert('RGB')).astype(float) for i in (image, other))
    result = a.copy()
    ours, theirs = eyes(a), eyes(b)
    # One height for both, so that they stay as level as they were.
    y, v = (sum(middle[1] for middle, _ in pair) / 2 for pair in (ours, theirs))
    for ((x, _), old), ((u, _), new) in zip(ours, theirs):
        nearest = nd.distance_transform_edt(nd.binary_dilation(old, iterations=3), return_distances=False, return_indices=True)
        skin = nd.gaussian_filter(a[tuple(nearest)], (3, 3, 0))
        result = np.where(nd.binary_dilation(old, iterations=2)[..., None], skin, result)
        place = (1 / scale, 0, u - x / scale, 0, 1 / scale, v - y / scale)
        size = (a.shape[1], a.shape[0])
        eye = np.asarray(other.convert('RGB').transform(size, Image.AFFINE, place, Image.BICUBIC)).astype(float)
        mask = np.asarray(Image.fromarray((nd.gaussian_filter(new.astype(float), 1) * 255).astype(np.uint8)).transform(size, Image.AFFINE, place, Image.BILINEAR)) / 255
        result = result * (1 - mask[..., None]) + eye * mask[..., None]
    return Image.fromarray(result.round().astype(np.uint8))


def split(rgb, alpha, neck, eye_shapes=None):
    """Returns the drawing without its plain colours (RGBA) and where they were (three masks)."""
    height, width = alpha.shape
    inside = alpha > 0.5
    r, g, b = (rgb[..., i] for i in range(3))
    low, spread = rgb.min(-1), rgb.max(-1) - rgb.min(-1)
    ys = np.arange(height)[:, None] * np.ones((1, width))
    blue = inside & (b - r > 18) & (low > 95) & (b >= g)
    # A narrow blue rim is a shadow on the head and not a limb.
    blue &= nd.binary_dilation(nd.binary_opening(blue, iterations=6), iterations=8)
    # Neither is a small spot far from every limb, such as an eyebrow or the shade of the chin.
    limbs, spots = pieces(blue, height * width * 0.004)
    blue = limbs | (spots & (nd.binary_dilation(limbs, iterations=12) | (ys > neck + 40)))
    white = inside & (low > 222) & (spread < 17)
    white, specks = pieces(white, height * width * 0.006)
    eye_zone = around_eyes(rgb, inside)
    whites = specks & eye_zone
    if eye_shapes is not None:
        # Highlights, and the white between the pupil and the rim, even where it is open below.
        drawn = (rgb.sum(-1) < 440) & eye_shapes
        thick = nd.binary_opening(nd.binary_fill_holes(drawn), iterations=3)   # not the lashes
        beside, _ = pieces((low > 150) & eye_shapes & nd.binary_closing(thick, iterations=10), 130)
        whites = beside | ((low > 150) & nd.binary_fill_holes(drawn))
        eye_zone |= eye_shapes
        white &= ~whites
    white |= specks & ~whites   # between toes, in an ear
    pink, _ = pieces(inside & (r - b > 12) & (low > 195) & (ys > neck), height * width * 0.008)
    pink = nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(pink, iterations=2), iterations=4))

    kinds = np.zeros((height, width), int)
    for kind, where in ((1, blue), (2, white), (3, pink)):
        kinds[where] = kind
    nearest = nd.distance_transform_edt(kinds == 0, return_distances=False, return_indices=True)
    kinds = np.where(nd.binary_dilation(alpha > 0.02, iterations=1), kinds[tuple(nearest)], 0)

    plain = {1: np.median(rgb[blue], 0) if blue.any() else WHITE, 2: WHITE, 3: np.median(rgb[pink], 0) if pink.any() else WHITE}
    ground = np.ones_like(rgb) * 255
    for kind, color in plain.items():
        ground[kinds == kind] = color
    # The most see-through ink that gives the picture back when it lies on the plain colours.
    ink_alpha = np.where(rgb < ground, (ground - rgb) / ground, (rgb - ground) / np.maximum(255 - ground, 1)).max(-1).clip(0, 1)
    ink = (rgb - ground * (1 - ink_alpha[..., None])) / np.maximum(ink_alpha[..., None], 0.02)
    # A bluish shadow must also suit a pink animal.
    light, plain_light = rgb @ [0.3, 0.6, 0.1], ground @ [0.3, 0.6, 0.1]
    cool = (b - r > 5) & (light > 90)
    shade = np.clip((plain_light - light) / (plain_light - SHADOW @ [0.3, 0.6, 0.1]), 0, 1)
    shine = np.clip((light - plain_light) / np.maximum(255 - plain_light, 1), 0, 1)
    # Not where a pale rim follows a line, which would look like a halo.
    shine = np.minimum(shine, nd.grey_opening(shine, 9))
    ink = np.where(cool[..., None], np.where((shade > 0)[..., None], SHADOW, WHITE), ink)
    ink_alpha = np.where(cool, np.maximum(shade, shine * 0.7), ink_alpha)
    blush = (kinds == 2) & (ys < neck) & (r - b > 6) & (g - b < 22) & (light > 185) & ~cool
    ink = np.where(blush[..., None], BLUSH, ink)
    ink_alpha = np.where(blush, (spread / 105).clip(0, 0.85), ink_alpha)
    # The belly is one plain colour, whatever its texture.
    ink_alpha[(kinds == 3) & (light > 200)] = 0
    # Lines, eyes and mouth keep their own colours on every animal.
    own = np.where(cool, 0, np.maximum((spread - 62) / 30, (370 - rgb.sum(-1)) / 60)).clip(0, 1) * inside
    own = np.where(blush, 0, own)
    own = np.where(eye_zone & ((light < 200) | whites), 1, own)
    ink = ink * (1 - own[..., None]) + rgb * own[..., None]
    ink_alpha = np.maximum(ink_alpha, own)
    # Where two plain colours meet without a line there is nothing to draw.
    seam = nd.maximum_filter(kinds, 5) != nd.minimum_filter(np.where(kinds == 0, 9, kinds), 5)
    ink_alpha[seam & (light > 185) & ~eye_zone & ~blush] = 0
    ink_alpha[ink_alpha < 0.06] = 0
    ink[ink_alpha == 0] = SHADOW
    drawing = np.dstack([ink.clip(0, 255), ink_alpha * alpha * 255])
    # A little smaller than the outline, which covers the rim.
    whole = np.minimum(alpha, nd.gaussian_filter(nd.binary_erosion(inside, iterations=1).astype(float), 0.6))
    soft = lambda kind: np.minimum(nd.gaussian_filter((kinds == kind).astype(float), 0.9), whole)
    return drawing, (whole, np.minimum(soft(2) + soft(3), 1), np.minimum(nd.gaussian_filter((kinds == 3).astype(float), 1.6), whole))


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


def animal(source, name, line):
    center, feet, head = ANIMALS[name]
    image = Image.open(source)
    eye_shapes = None
    if name in EYES:
        other, size = EYES[name]
        image = with_eyes_of(image, Image.open(source.with_name(f'a-{other}.png')), size)
        eye_shapes = np.any([shape for _, shape in eyes(np.asarray(image).astype(float))], axis=0)
    rgb, alpha = without_background(image, line)
    for left, top, right, bottom in STRAY.get(name, []):
        box = rgb[top:bottom, left:right]
        box[np.ptp(box, axis=-1) < 90] = WHITE   # but not the beak
    if name in PALE:
        (hx, hy), (bx, by), top, (x, y, rx, ry) = PALE[name]
        ys, xs = np.mgrid[:rgb.shape[0], :rgb.shape[1]]
        body = (ys > top) & (rgb.min(-1) > 150) & (rgb[..., 2] >= rgb[..., 0])
        belly = body & (((xs - x) / rx) ** 2 + ((ys - y) / ry) ** 2 < 1)
        rgb[body] = (rgb[body] * rgb[hy, hx] / rgb[by, bx]).clip(0, 255)
        rgb[belly] = PINK
    scale = HEAD * UNIT / head
    drawing, masks = split(rgb, alpha, feet - head * 0.7, eye_shapes)
    save(framed(drawing, center, feet, scale), f'friend-{name}', quality=78, alpha_quality=70)
    cells = [framed(np.dstack([np.zeros((*m.shape, 3)), m * 255]), center, feet, scale) for m in masks]
    sheet = Image.new('RGBA', (cells[0].width * 3, cells[0].height))
    for i, cell in enumerate(cells):
        sheet.paste(cell, (i * cell.width, 0))
    save(sheet, f'friend-{name}-areas', quality=10, alpha_quality=80)


def special(source, name, line, leaves):
    rgb, alpha = without_background(Image.open(source), line, leaves)
    ys, xs = np.where(alpha > 0.1)
    scale = min(SPECIAL_HEIGHT * UNIT / (ys.max() - ys.min()), (WIDTH + 8) * UNIT / (xs.max() - xs.min()))
    save(framed(np.dstack([rgb, alpha * 255]), (xs.min() + xs.max()) / 2, ys.max(), scale), f'friend-{name}', quality=78, alpha_quality=70)


def main():
    folder, only = Path(sys.argv[1]), sys.argv[2:]
    line = koko_line()
    for name in ANIMALS:
        if not only or name in only:
            animal(folder / f'a-{name}.png', name, line)
    for source, name in SPECIALS.items():
        if (not only and (folder / f's-{source}.png').exists()) or source in only:
            special(folder / f's-{source}.png', name, line, LEAVES.get(source, ()))


if __name__ == '__main__':
    main()
