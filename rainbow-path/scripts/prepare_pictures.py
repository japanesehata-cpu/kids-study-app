#!/usr/bin/env python3
"""Turns the pictures made in Gemini (see picture-prompts.md) into the ones the game uses
(public/images/) and into the icon for the home screen (public/icon.png). The pieces of the
rainbow come from draw_pieces.py, which has to run first.

Usage: python3 rainbow-path/scripts/prepare_pictures.py
The originals are in art/.
Requires Pillow + numpy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

APP = Path(__file__).resolve().parent.parent
ART = APP / 'art'
IMAGES = APP / 'public' / 'images'
POSES = ['run1', 'run2', 'look', 'joy']
UNICORNS = [[f'unicorn-{mane}-{pose}' for pose in POSES] for mane in ('pink', 'blue')]
THINGS = [['castle', 'castle-open', 'cloud', 'tulips'], ['balloons', 'lamp', 'pinwheel', 'tray']]
# Drawn, but not in the game.
UNUSED = {'tray'}
PLACES = ['sky', 'island-flower', 'island-spring', 'island-fruit', 'island-sunset', 'island-star']
# How far green stands out: pale mint stays below CLEAR_FROM.
CLEAR_FROM, CLEAR_AT = 0.22, 0.80
UNICORN = 300
# Below this line the islands are only clouds. Without them the ground comes down to the friends' feet.
ISLAND_BOTTOM = 1190


def load(folder: Path, name: str) -> Image.Image:
    return Image.open(next(p for p in sorted(folder.iterdir()) if p.stem == name)).convert('RGB')


def without_green(image: Image.Image) -> Image.Image:
    rgb = np.asarray(image, dtype=np.float32) / 255
    others = np.maximum(rgb[..., 0], rgb[..., 2])
    alpha = 1 - np.clip((rgb[..., 1] - others - CLEAR_FROM) / (CLEAR_AT - CLEAR_FROM), 0, 1)
    # Take the green out of the half-transparent edge; what tint remains is never the drawing's.
    color = (rgb - (1 - alpha[..., None]) * np.array([0, 1, 0])) / np.maximum(alpha[..., None], 0.05)
    # The compression bleeds green into the outlines too, about four pixels deep.
    outline = np.asarray(Image.fromarray(((alpha < 0.98) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    limit = (color[..., 0] + color[..., 2]) / 2 + 0.05
    color[..., 1] = np.where(outline, np.minimum(color[..., 1], limit), color[..., 1])
    return Image.fromarray((np.dstack([np.clip(color, 0, 1), alpha]) * 255).round().astype(np.uint8))


def trimmed(image: Image.Image) -> Image.Image:
    return image.crop(image.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())


def scaled(image: Image.Image, scale: float) -> Image.Image:
    # Premultiplied, or the hidden green would bleed back in while shrinking.
    return image.convert('RGBa').resize([max(1, round(n * scale)) for n in image.size], Image.LANCZOS).convert('RGBA')


def cuts(filled: np.ndarray, parts: int) -> list[int]:
    """Where to cut a line into parts: in the middle of the empty gap nearest to each even
    division, because the drawings do not keep to their cells."""
    size = len(filled) / parts
    edges = np.flatnonzero(np.diff(np.concatenate([[1], filled.astype(int), [1]])))
    gaps = [(start + end) / 2 for start, end in zip(edges[::2], edges[1::2]) if start > 0 and end < len(filled)]
    found = [min(gaps, key=lambda gap: abs(gap - size * i), default=0) for i in range(1, parts)]
    if len(set(found)) < parts - 1 or any(abs(gap - size * (i + 1)) > size * 0.4 for i, gap in enumerate(found)):
        raise SystemExit(f'No clear gaps between {parts} drawings')
    return [0, *map(round, found), len(filled)]


def cut_up(sheet: Image.Image, names: list[list[str]]) -> dict[str, Image.Image]:
    solid = np.asarray(sheet.getchannel('A')) > 24
    items = {}
    rows = cuts(solid.any(axis=1), len(names))
    for line, top, bottom in zip(names, rows, rows[1:]):
        columns = cuts(solid[top:bottom].any(axis=0), len(line))
        for name, left, right in zip(line, columns, columns[1:]):
            items[name] = trimmed(sheet.crop((left, top, right, bottom)))
    return items


def with_brown_lines(image: Image.Image) -> Image.Image:
    """The blue twin was drawn with navy lines and eyes; all the others here have brown ones."""
    rgba = np.asarray(image, dtype=np.float32)
    rgb = rgba[..., :3] / 255
    light = rgb @ np.array([0.3, 0.59, 0.11])
    # Navy is dark; the darkest blue of the mane is not.
    dark = np.clip((0.62 - light) / 0.14, 0, 1)[..., None] * (rgb[..., 2:] >= rgb[..., :1])
    # Black stays black, and the lighter it is, the more it is the brown of the lines.
    brown = np.clip(light[..., None] * np.array([1.38, 0.88, 0.72]) + np.array([0.03, 0, 0]), 0, 1)
    rgb = rgb * (1 - dark) + brown * dark
    return Image.fromarray(np.dstack([rgb * 255, rgba[..., 3]]).round().astype(np.uint8))


def without_glow(image: Image.Image) -> Image.Image:
    """A glow takes on the green behind it. Everything outside the outline goes."""
    rgba = np.asarray(image).copy()
    light = rgba[..., :3] @ np.array([0.3, 0.59, 0.11])
    line = (light < 175) & (rgba[..., 3] > 200) & (rgba[..., 0] >= rgba[..., 1] * 1.27)
    # The outline of the white stand has gaps, but no glow ever is as solid as the stand.
    line |= rgba[..., 3] > 250
    room = Image.fromarray(np.pad(np.where(line, 0, 255).astype(np.uint8), 1, constant_values=255)).copy()
    ImageDraw.floodfill(room, (0, 0), 128)
    outside = Image.fromarray(((np.asarray(room) == 128) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    rgba[..., 3] = np.minimum(rgba[..., 3], 255 - np.asarray(outside)[1:-1, 1:-1])
    return Image.fromarray(rgba)


def squared(item: Image.Image, size: int) -> Image.Image:
    """On the ground of a square frame."""
    item = scaled(item, size / max(item.size))
    square = Image.new('RGBA', (size, size))
    square.paste(item, ((size - item.width) // 2, size - item.height))
    return square


def home_icon(pictures: dict[str, Image.Image]) -> Image.Image:
    """The unicorn on the rainbow. Everything that matters stays in the middle, because Android
    cuts the corners off."""
    size = 1024
    ramp = np.linspace(0, 1, size)[:, None, None]
    sky = np.array([196, 230, 250]) * (1 - ramp) + np.array([255, 222, 233]) * ramp
    icon = Image.fromarray(np.broadcast_to(sky, (size, size, 3)).round().astype(np.uint8)).convert('RGBA')
    # Two curves, side by side, make a bow.
    curve = Image.open(IMAGES / 'piece-curve.webp').convert('RGBA')
    for turn, x in ((1, -88), (2, 512)):
        icon.alpha_composite(curve.rotate(-90 * turn).resize((600, 600), Image.LANCZOS).crop((max(0, -x), 0, 600, 600)), (max(0, x), 520))
    her = trimmed(pictures['unicorn-pink-run1'])
    her = scaled(her, 760 / her.width)
    icon.alpha_composite(her, ((size - her.width) // 2, 130))
    return icon.convert('RGB').resize((512, 512), Image.LANCZOS)


def main() -> None:
    IMAGES.mkdir(parents=True, exist_ok=True)
    pictures = {}
    unicorns = cut_up(without_green(load(ART, 'unicorns')), UNICORNS)
    # One scale for all the poses, so that it does not grow while it runs.
    largest = max(max(item.size) for item in unicorns.values())
    for name, item in unicorns.items():
        item = with_brown_lines(item) if '-blue-' in name else item
        frame = Image.new('RGBA', (UNICORN, UNICORN))
        item = scaled(item, UNICORN / largest)
        # The one that rears up was drawn looking to the left.
        item = item.transpose(Image.FLIP_LEFT_RIGHT) if name.endswith('joy') else item
        frame.paste(item, ((UNICORN - item.width) // 2, UNICORN - item.height))
        pictures[name] = frame
    things = cut_up(without_green(load(ART, 'things')), THINGS)
    things['lamp'] = without_glow(things['lamp'])
    # The two castles take each other's place, so they share one frame.
    wide, high = (max(things[name].size[i] for name in ('castle', 'castle-open')) for i in (0, 1))
    for name in ('castle', 'castle-open'):
        frame = Image.new('RGBA', (wide, high))
        frame.paste(things[name], ((wide - things[name].width) // 2, 0))
        things[name] = frame
    for name, thing in things.items():
        if name in UNUSED:
            continue
        pictures[name] = thing if name.startswith('castle') else squared(thing, 256)
    for name in PLACES:
        place = load(ART, name)
        if name.startswith('island'):
            place = place.crop((0, 0, place.width, ISLAND_BOTTOM))
        pictures[name] = place.resize((756, round(place.height * 756 / place.width)), Image.LANCZOS)

    for name, picture in pictures.items():
        path = IMAGES / f'{name}.webp'
        picture.save(path, quality=80 if name in PLACES else 88, method=6)
        print(f'{path.name}: {picture.size[0]}x{picture.size[1]}, {path.stat().st_size // 1024} KB')
    home_icon(pictures).quantize(256).save(APP / 'public' / 'icon.png', optimize=True)


if __name__ == '__main__':
    main()
