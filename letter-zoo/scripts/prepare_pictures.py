#!/usr/bin/env python3
"""Turns the drawings in art/ (see picture_prompts.py) and the animals of the soup shop into the
pictures the game uses (public/images/), and into the icon for the home screen.

Usage: python3 letter-zoo/scripts/prepare_pictures.py [folder with the drawings]
Requires Pillow, numpy and scipy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
from scipy.spatial import ConvexHull

APP = Path(__file__).resolve().parent.parent
OUT = APP / 'public' / 'images'
SOUP = APP.parent / 'soup' / 'public' / 'images'
PLACES = ['garden', 'farm', 'forest', 'water', 'savanna']
# Width of the head in the drawing, without ears and horns: it is made the same for all.
HEADS = {'pig': 424, 'cow': 350, 'fox': 400, 'bee': 406, 'hen': 380, 'duck': 414, 'deer': 320, 'goat': 312, 'seal': 430,
         'crab': 420, 'panda': 446, 'koala': 326, 'tiger': 410, 'zebra': 344, 'frog': 430}
HEAD = 258
# From the soup shop, in the colours they wear at the tea party: limbs, body, belly.
FROM_SOUP = {
    'cat': ('kitten', '#f7b36b', '#ffe6c4', '#fffaf0'), 'dog': ('puppy', '#b98a63', '#f8e6cf', '#fffaf2'),
    'rabbit': ('rabbit', '#ff9dc0', '#ffd3e2', '#fff6f8'), 'chick': ('chick', '#ffce3d', '#fff0a0', '#fffbe0'),
    'sheep': ('sheep', '#ffb6cd', '#fffaf4', '#fff0f4'), 'bear': ('bear', '#d09a68', '#edc9a0', '#fff0dc'),
    'owl': ('owl', '#a98be0', '#ddcff8', '#f7f1ff'), 'penguin': ('penguin', '#6fb7e6', '#bfe2f7', '#ffffff'),
    'lion': ('lion', '#f2a03d', '#ffe09a', '#fff6da'),
}

# Drawn without the whites of the eyes (or with a line of their own), these get the eyes of the
# pig: middle of the left and of the right eye, radii of what has to go, size of the new ones,
# and a spot with the colour to put behind them where the skin around is not all of one.
EYES = {
    'koala': ((199, 326), (368, 325), (38, 41), 0.84, None),
    'frog': ((151, 174), (419, 168), (54, 52), 1.0, None),
    'panda': ((188, 278), (388, 278), (38, 41), 0.8, (165, 312)),
    'seal': ((160, 268), (391, 268), (60, 62), 1.1, None),
}


def eyes_of(image):
    """The middle of each eye, and its shape with lashes and white. Works where nothing else in
    the drawing is as dark."""
    a = np.asarray(image.convert('RGB')).astype(float)
    dark = nd.binary_opening(a.sum(-1) < 200, iterations=5)
    parts, count = nd.label(dark)
    largest = 1 + np.argsort(nd.sum(dark, parts, range(1, count + 1)))[-2:]
    found = []
    for down, across in (nd.find_objects(parts)[i - 1] for i in largest):
        near = np.zeros(dark.shape, bool)
        near[down.start - 22:down.stop + 16, across.start - 30:across.stop + 30] = True
        strokes, _ = nd.label(nd.binary_dilation(a.sum(-1) < 440, iterations=2) & near)
        ys, xs = np.where((strokes == np.bincount(strokes[down, across].ravel())[1:].argmax() + 1) & (a.sum(-1) < 440))
        points = np.stack([xs, ys], 1)
        shape = Image.new('L', image.size)
        ImageDraw.Draw(shape).polygon([tuple(map(int, points[i])) for i in ConvexHull(points).vertices], fill=255)
        found.append((((across.start + across.stop) / 2, (down.start + down.stop) / 2), nd.binary_dilation(np.asarray(shape) > 0, iterations=1)))
    return sorted(found, key=lambda eye: eye[0][0])


def with_eyes(image, donor, places):
    left, right, (rx, ry), scale, spot = places
    result = np.asarray(image.convert('RGB')).astype(float)
    ys, xs = np.mgrid[:result.shape[0], :result.shape[1]]
    for (x, y), ((u, v), shape) in zip((left, right), eyes_of(donor)):
        old = ((xs - x) / rx) ** 2 + ((ys - y) / ry) ** 2 < 1
        nearest = nd.distance_transform_edt(nd.binary_dilation(old, iterations=3), return_distances=False, return_indices=True)
        skin = nd.gaussian_filter(result[tuple(nearest)], (3, 3, 0))
        result = np.where(old[..., None], result[spot[1], spot[0]] if spot else skin, result)
        place = (1 / scale, 0, u - x / scale, 0, 1 / scale, v - y / scale)
        eye = np.asarray(donor.convert('RGB').transform(image.size, Image.AFFINE, place, Image.BICUBIC)).astype(float)
        mask = np.asarray(Image.fromarray((nd.gaussian_filter(shape.astype(float), 0.8) * 255).astype(np.uint8)).transform(image.size, Image.AFFINE, place, Image.BILINEAR)) / 255
        # The pig's own skin between the lashes stays behind.
        pink = np.clip((eye[..., 0] - eye[..., 1] - 8) / 14, 0, 1) * np.clip((eye.min(-1) - 150) / 30, 0, 1)
        mask = mask * (1 - pink)
        result = result * (1 - mask[..., None]) + eye * mask[..., None]
    return Image.fromarray(result.round().astype(np.uint8))


def cut_out(image):
    """The ground is green, or magenta behind what is green itself."""
    a = np.asarray(image.convert('RGB')).astype(float)
    ground = np.median(np.concatenate([a[:15].reshape(-1, 3), a[-15:].reshape(-1, 3)]), 0)
    green = ground[1] > ground[0]
    red, middle, blue = np.moveaxis(a, -1, 0)
    if green:
        excess, full = middle - np.maximum(red, blue), ground[1] - max(ground[0], ground[2])
    else:
        excess, full = np.minimum(red, blue) - middle, min(ground[0], ground[2]) - ground[1]
    alpha = np.clip(1 - (excess - 6) / (full * 0.8), 0, 1)
    alpha[excess > full * 0.7] = 0
    solid, count = nd.label(alpha > 0.5)
    sizes = nd.sum(alpha > 0.5, solid, range(1, count + 1))
    body = solid == 1 + np.argmax(sizes)
    alpha *= nd.binary_dilation(body, iterations=2)
    # What lies well inside the drawing is no ground, whatever its tint.
    alpha[nd.binary_erosion(body, iterations=3)] = 1
    rgb = (a - (1 - alpha[..., None]) * ground) / np.maximum(alpha[..., None], 0.05)
    rim = alpha < 1
    rim = nd.binary_dilation(rim, iterations=3)
    if green:
        rgb[..., 1] = np.where(rim, np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2])), rgb[..., 1])
    else:
        rgb[..., 0] = np.where(rim, np.minimum(rgb[..., 0], rgb[..., 1] + 45), rgb[..., 0])
        rgb[..., 2] = np.where(rim, np.minimum(rgb[..., 2], rgb[..., 1] + 10), rgb[..., 2])
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha * 255]).round().astype(np.uint8))


def trimmed(image):
    return image.crop(image.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox())


def scaled(image, scale):
    # Premultiplied, or the hidden ground would bleed back in while shrinking.
    return image.convert('RGBa').resize([max(1, round(n * scale)) for n in image.size], Image.LANCZOS).convert('RGBA')


def painted(name, colors):
    """The areas hold three masks side by side: the whole animal, its body, its belly."""
    lines = Image.open(SOUP / f'friend-{name}.webp').convert('RGBA')
    areas = Image.open(SOUP / f'friend-{name}-areas.webp').convert('RGBA').getchannel('A')
    picture = Image.new('RGBA', lines.size)
    for i, color in enumerate(colors):
        layer = Image.new('RGBA', lines.size, color)
        layer.putalpha(areas.crop((i * lines.width, 0, (i + 1) * lines.width, lines.height)))
        picture.alpha_composite(layer)
    picture.alpha_composite(lines)
    return picture


def save(image, name, quality):
    path = OUT / f'{name}.webp'
    image.save(path, quality=quality, method=6)
    print(f'{path.name}: {image.width}x{image.height}, {path.stat().st_size / 1024:.0f} KB')


def home_icon():
    """The cat behind two letters. What matters stays in the middle, because Android cuts the
    corners off."""
    size = 1024
    ramp = np.linspace(0, 1, size)[:, None, None]
    ground = np.array([205, 236, 252]) * (1 - ramp) + np.array([200, 236, 205]) * ramp
    icon = Image.fromarray(np.broadcast_to(ground, (size, size, 3)).round().astype(np.uint8)).convert('RGBA')
    cat = Image.open(OUT / 'animal-cat.webp').convert('RGBA')
    cat = scaled(cat, 700 / cat.width)
    icon.alpha_composite(cat.crop((0, 0, cat.width, min(cat.height, 880))), ((size - cat.width) // 2, 130))
    font = ImageFont.truetype('/System/Library/Fonts/ヒラギノ丸ゴ ProN W4.ttc', 220)
    draw = ImageDraw.Draw(icon)
    for letter, left in (('も', 232), ('じ', 522)):
        draw.rounded_rectangle((left, 640, left + 270, 910), 60, fill='#fffaf3', outline='#6b4434', width=12)
        draw.text((left + 135, 775), letter, font=font, fill='#e0588d', anchor='mm', stroke_width=7, stroke_fill='#e0588d')
    icon.convert('RGB').resize((512, 512), Image.LANCZOS).quantize(256).save(APP / 'public' / 'icon.png', optimize=True)


def main():
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else APP / 'art'
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (friend, *colors) in FROM_SOUP.items():
        save(trimmed(painted(friend, colors)), f'animal-{name}', 82)
    drawings = {p.stem: p for p in folder.iterdir() if p.suffix in ('.png', '.webp')}
    for name, head in HEADS.items():
        if f'a-{name}' in drawings:
            drawing = Image.open(drawings[f'a-{name}'])
            if name in EYES:
                drawing = with_eyes(drawing, Image.open(drawings['a-pig']), EYES[name])
            save(scaled(trimmed(cut_out(drawing)), HEAD / head), f'animal-{name}', 82)
        else:
            print(f'a-{name} is missing')
    for name in PLACES:
        if f'p-{name}' in drawings:
            save(Image.open(drawings[f'p-{name}']).convert('RGB'), f'place-{name}', 76)
        else:
            print(f'p-{name} is missing')
    home_icon()


if __name__ == '__main__':
    main()
