#!/usr/bin/env python3
"""Turns the pictures made in Gemini (see picture-prompts.md) into the ones the game uses
(public/images/) and into the icon for the home screen (public/icon.png).

Usage: python3 color-dress/scripts/prepare_pictures.py
The originals are in art/. Requires Pillow + numpy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

APP = Path(__file__).resolve().parent.parent
ART = APP / 'art'
IMAGES = APP / 'public' / 'images'
WEARERS = {'wearers-a': ['coco', 'curls', 'bob'], 'wearers-b': ['braids', 'buns', 'waves']}
THINGS = [['bottle-red', 'bottle-blue', 'bottle-yellow', 'bottle-white'], ['icon-dress', 'icon-book', 'icon-closet', '']]
GREEN = 1
# How far the color of the background stands out: where a drawing starts to fade, and where there is
# only background.
CLEAR_FROM, CLEAR_AT = 0.04, 0.72
PALE, BRIGHT = 0.3, 0.75
# The compression mixes the background into the outlines, this many pixels deep: dark pixels that
# are at least this green are spoilt.
EDGE, DARK, SPOILT = 4, 0.55, -0.03
# Everybody stands in a frame of this size (src/view/color-dress.css: 0.7 to 1).
FRAME = (630, 900)
MARGIN = 8
BOTTLE, ICON = 240, 128
# Inside each part, in percent of the frame: everything white around these points, up to the next
# outline, belongs to it. Looked up by eye; area() says so when a point is not on white. All the
# dresses are in the same place, so the points are the same too. The chest goes with the sleeves and
# the sash with the ribbon. Cuffs and frills stay white.
SEEDS = {
    'skirt': [(50, 80), (50, 64), (34, 65), (66, 65)],
    'sleeves': [(35, 46), (65, 46), (50, 50)],
    'ribbon': [(42.5, 57), (57.5, 57), (50, 57.5), (44, 65), (56, 65), (38.7, 56.8), (61.3, 56.8)],
}
# White enough to be cloth, and not skin.
CLOTH_LIGHT, CLOTH_GREY = 0.78, 0.13


def load(name: str) -> Image.Image:
    return Image.open(next(p for p in sorted(ART.iterdir()) if p.stem == name)).convert('RGB')


def without(image: Image.Image, channel: int) -> Image.Image:
    rgb = np.asarray(image, dtype=np.float32) / 255
    excess = rgb[..., channel] - np.max(np.delete(rgb, channel, axis=2), axis=2)
    alpha = 1 - np.clip((excess - CLEAR_FROM) / (CLEAR_AT - CLEAR_FROM), 0, 1)
    # In narrow places the background is paler, but never as dark as an outline.
    clear = (excess > CLEAR_AT) | ((excess > PALE) & (rgb[..., channel] > BRIGHT))
    alpha[clear] = 0
    # Only the edge is half background. A green ribbon inside a drawing is not.
    edge = widened(clear, EDGE)
    alpha[~edge & (excess < PALE)] = 1
    spoilt = excess > np.where(rgb.max(axis=2) < DARK, SPOILT, CLEAR_FROM)
    color = bled(rgb, widened(clear, 1) | (edge & spoilt) | (excess > PALE))
    return Image.fromarray((np.dstack([color, alpha]) * 255).round().astype(np.uint8))


def widened(mask: np.ndarray, by: int) -> np.ndarray:
    return np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * by + 1))) > 0


def bled(color: np.ndarray, edge: np.ndarray) -> np.ndarray:
    """The edge takes the color of the darkest pixel next to it: that is the middle of the outline."""
    color = np.where(edge[..., None], 9, color)
    for _ in range(EDGE):
        unknown = color[..., 0] > 1
        best = color.copy()
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            near = np.roll(color, (dy, dx), (0, 1))
            best = np.where((near.sum(axis=2) < best.sum(axis=2))[..., None], near, best)
        color = np.where(unknown[..., None], best, color)
    return np.clip(color, 0, 1)


def trimmed(image: Image.Image) -> Image.Image:
    return image.crop(image.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())


def scaled(image: Image.Image, scale: float) -> Image.Image:
    # Premultiplied, or the hidden background would bleed back in while shrinking.
    return image.convert('RGBa').resize([max(1, round(n * scale)) for n in image.size], Image.LANCZOS).convert('RGBA')


def cuts(filled: np.ndarray, parts: int) -> list[int]:
    """Where to cut a line into parts: in the middle of the empty gap nearest to each even
    division, because the drawings do not keep to their cells."""
    size = len(filled) / parts
    edges = np.flatnonzero(np.diff(np.concatenate([[1], filled.astype(int), [1]])))
    gaps = [(start + end) / 2 for start, end in zip(edges[::2], edges[1::2]) if start > 0 and end < len(filled)]
    found = [min(gaps, key=lambda gap: abs(gap - size * i), default=0) for i in range(1, parts)]
    if len(set(found)) < parts - 1 or any(abs(gap - size * (i + 1)) > size * 0.45 for i, gap in enumerate(found)):
        raise SystemExit(f'No clear gaps between {parts} drawings')
    return [0, *map(round, found), len(filled)]


def cut_up(sheet: Image.Image, names: list[list[str]]) -> dict[str, Image.Image]:
    solid = np.asarray(sheet.getchannel('A')) > 24
    items = {}
    rows = cuts(solid.any(axis=1), len(names))
    for line, top, bottom in zip(names, rows, rows[1:]):
        columns = cuts(solid[top:bottom].any(axis=0), len(line))
        for name, left, right in zip(line, columns, columns[1:]):
            if name:
                items[name] = trimmed(sheet.crop((left, top, right, bottom)))
    return items


def framed(people: dict[str, Image.Image]) -> dict[str, Image.Image]:
    """On the lower edge of frames of one size. They are drawn equally tall, so all get the same
    scale: then every dress is in the same place, tiara or not."""
    width, height = FRAME
    scale = min((height - 2 * MARGIN) / max(p.height for p in people.values()), (width - 2 * MARGIN) / max(p.width for p in people.values()))
    frames = {}
    for name, person in people.items():
        person = scaled(person, scale)
        frames[name] = frame = Image.new('RGBA', FRAME)
        frame.paste(person, ((width - person.width) // 2, height - MARGIN - person.height))
    return frames


def grown(mask: Image.Image, by: int) -> Image.Image:
    return mask.filter(ImageFilter.MaxFilter(2 * by + 1) if by > 0 else ImageFilter.MinFilter(-2 * by + 1))


def area(person: Image.Image, name: str, part: str) -> Image.Image:
    """One part of the dress, cut out along the middle of its outline, lines and shadows and all.
    The color is laid over exactly this (src/view/DressArt.tsx)."""
    pixels = np.asarray(person, dtype=np.float32) / 255
    rgb, alpha = pixels[..., :3], pixels[..., 3]
    cloth = (rgb.min(axis=2) > CLOTH_LIGHT) & (rgb.max(axis=2) - rgb.min(axis=2) < CLOTH_GREY) & (alpha > 0.9)
    # A copy: floodfill does nothing, and says nothing, on a picture that came from numpy.
    sheet = Image.fromarray((cloth * 255).astype(np.uint8)).copy()
    for x, y in SEEDS[part]:
        at = (round(x * FRAME[0] / 100), round(y * FRAME[1] / 100))
        if sheet.getpixel(at) == 0:
            raise SystemExit(f'{name}, {part}: no cloth at {x}, {y}')
        ImageDraw.floodfill(sheet, at, 128)
    mask = sheet.point(lambda v: 255 if v == 128 else 0)
    # Folds are drawn as thin lines: closed up, and then every hole that is left.
    mask = grown(grown(mask, 6), -6)
    outside = ImageChops.invert(mask)
    for corner in ((0, 0), (FRAME[0] - 1, 0), (0, FRAME[1] - 1), (FRAME[0] - 1, FRAME[1] - 1)):
        if outside.getpixel(corner) == 255:
            ImageDraw.floodfill(outside, corner, 128)
    mask = outside.point(lambda v: 0 if v == 128 else 255)
    # Half of the outline belongs to it, so that no white shows between the color and the line.
    mask = grown(mask, 3).filter(ImageFilter.GaussianBlur(0.8))
    cut = person.copy()
    cut.putalpha(ImageChops.multiply(mask, person.getchannel('A')))
    return cut


def home_icon(pictures: dict[str, Image.Image], colors: dict[str, str]) -> Image.Image:
    """Coco in a dress of three colors. Everything that matters stays in the middle, because
    Android cuts the corners off."""
    size = 1024
    ramp = np.linspace(0, 1, size)[:, None, None]
    wall = np.array([255, 226, 238]) * (1 - ramp) + np.array([255, 243, 214]) * ramp
    icon = Image.fromarray(np.broadcast_to(wall, (size, size, 3)).round().astype(np.uint8)).convert('RGBA')
    dressed = pictures['wearer-coco'].copy()
    for part in ('skirt', 'sleeves', 'ribbon'):
        cloth = pictures[f'area-coco-{part}']
        dyed = ImageChops.multiply(cloth.convert('RGB'), Image.new('RGB', FRAME, colors[part])).convert('RGBA')
        dyed.putalpha(cloth.getchannel('A'))
        dressed.alpha_composite(dyed)
    person = scaled(trimmed(dressed), 860 / trimmed(dressed).height)
    icon.alpha_composite(person, ((size - person.width) // 2, 100))
    return icon.convert('RGB').resize((512, 512), Image.LANCZOS)


def main() -> None:
    IMAGES.mkdir(parents=True, exist_ok=True)
    pictures = {}
    people = {}
    for sheet, names in WEARERS.items():
        people |= cut_up(without(load(sheet), GREEN), [names])
    for name, person in framed(people).items():
        pictures[f'wearer-{name}'] = person
        for part in SEEDS:
            pictures[f'area-{name}-{part}'] = area(person, name, part)
    for name, item in cut_up(without(load('things'), GREEN), THINGS).items():
        pictures[name] = scaled(item, (ICON if name.startswith('icon') else BOTTLE) / max(item.size))
    for name in ('workshop', 'hall'):
        room = load(name)
        pictures[name] = room.resize((756, round(room.height * 756 / room.width)), Image.LANCZOS)
    for name, picture in pictures.items():
        path = IMAGES / f'{name}.webp'
        picture.save(path, quality=80 if picture.mode == 'RGB' else 88, method=6)
        print(f'{path.name}: {picture.size[0]}x{picture.size[1]}, {path.stat().st_size // 1024} KB')
    home_icon(pictures, {'ribbon': '#f2668b', 'sleeves': '#8ccbf7', 'skirt': '#f79ab8'}).quantize(256).save(APP / 'public' / 'icon.png', optimize=True)


if __name__ == '__main__':
    main()
