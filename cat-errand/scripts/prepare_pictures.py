#!/usr/bin/env python3
"""Turns the pictures made in Gemini (see picture-prompts.md) into the ones the game uses
(public/images/) and into the icon for the home screen (public/icon.png).

Usage: python3 cat-errand/scripts/prepare_pictures.py
The originals are in art/. Requires Pillow + numpy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

APP = Path(__file__).resolve().parent.parent
ART = APP / 'art'
IMAGES = APP / 'public' / 'images'
CATS = [['stand', 'hop', 'wet', 'dizzy'], ['wobble', 'wonder', 'fly', 'joy']]
THINGS = [['pond', 'rock', 'gift-letter', 'wand'], ['lamp', 'flowerpot', 'mailbox', 'fountain']]
HOUSES = [['pink', 'mushroom', 'blue', 'tree'], ['strawberry', 'lavender', 'pumpkin', 'castle']]
PLACES = ['meadow', 'night']
GREEN, BLUE = 1, 2
# How far the color of the background stands out. Lily pads and pale water stay below CLEAR_FROM.
CLEAR_FROM, CLEAR_AT = 0.24, 0.82
CAT, THING, HOUSE = 360, 256, 340


def load(name: str) -> Image.Image:
    return Image.open(next(p for p in sorted(ART.iterdir()) if p.stem == name)).convert('RGB')


def without(image: Image.Image, channel: int) -> Image.Image:
    rgb = np.asarray(image, dtype=np.float32) / 255
    others = np.max(np.delete(rgb, channel, axis=2), axis=2)
    alpha = 1 - np.clip((rgb[..., channel] - others - CLEAR_FROM) / (CLEAR_AT - CLEAR_FROM), 0, 1)
    # Take the background out of the half-transparent edge.
    color = (rgb - (1 - alpha[..., None]) * np.eye(3)[channel]) / np.maximum(alpha[..., None], 0.05)
    # The compression bleeds it into the outlines too, about four pixels deep. They are brown:
    # never greener than halfway between red and blue, never bluer than green.
    outline = np.asarray(Image.fromarray(((alpha < 0.98) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    limit = (color[..., 0] + color[..., 2]) / 2 + 0.05 if channel == GREEN else color[..., 1]
    color[..., channel] = np.where(outline, np.minimum(color[..., channel], limit), color[..., channel])
    return Image.fromarray((np.dstack([np.clip(color, 0, 1), alpha]) * 255).round().astype(np.uint8))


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


def framed(items: dict[str, Image.Image], size: int) -> dict[str, Image.Image]:
    """All at one scale, on the lower edge of frames of one size, so that nothing grows or
    jumps when one takes the place of another."""
    wide, high = (max(item.size[i] for item in items.values()) for i in (0, 1))
    scale = size / max(wide, high)
    frames = {}
    for name, item in items.items():
        item = scaled(item, scale)
        frame = Image.new('RGBA', (round(wide * scale) + 2, round(high * scale) + 2))
        frame.paste(item, ((frame.width - item.width) // 2, frame.height - item.height))
        frames[name] = frame
    return frames


def home_icon(cat: Image.Image) -> Image.Image:
    """The kitten under the stars. Everything that matters stays in the middle, because Android
    cuts the corners off."""
    size = 1024
    ramp = np.linspace(0, 1, size)[:, None, None]
    sky = np.array([170, 160, 232]) * (1 - ramp) + np.array([255, 214, 230]) * ramp
    icon = Image.fromarray(np.broadcast_to(sky, (size, size, 3)).round().astype(np.uint8)).convert('RGBA')
    star = Image.open(IMAGES / 'gift-star.webp').convert('RGBA')
    for x, y, width in ((80, 120, 150), (820, 90, 120), (840, 640, 140), (60, 660, 110)):
        icon.alpha_composite(scaled(star, width / star.width), (x, y))
    draw = ImageDraw.Draw(icon)
    draw.ellipse((-160, 860, size + 160, 1500), fill='#bfe3a0', outline='#6b4434', width=14)
    cat = trimmed(cat)
    cat = scaled(cat, 800 / cat.height)
    icon.alpha_composite(cat, ((size - cat.width) // 2, 130))
    return icon.convert('RGB').resize((512, 512), Image.LANCZOS)


def main() -> None:
    IMAGES.mkdir(parents=True, exist_ok=True)
    cats = cut_up(without(load('kittens'), GREEN), CATS)
    # The hop and the joy are drawn in the air; the game lifts them itself.
    pictures = {f'cat-{name}': item for name, item in framed(cats, CAT).items()}
    for name, item in cut_up(without(load('things'), BLUE), THINGS).items():
        pictures[name] = scaled(item, THING / max(item.size))
    houses = cut_up(without(load('houses'), BLUE), HOUSES)
    pictures |= {f'house-{name}': scaled(item, HOUSE / max(item.size)) for name, item in houses.items()}
    for name in PLACES:
        place = load(name)
        pictures[name] = place.resize((756, round(place.height * 756 / place.width)), Image.LANCZOS)
    for name, picture in pictures.items():
        path = IMAGES / f'{name}.webp'
        picture.save(path, quality=80 if name in PLACES else 88, method=6)
        print(f'{path.name}: {picture.size[0]}x{picture.size[1]}, {path.stat().st_size // 1024} KB')
    home_icon(cats['stand']).quantize(256).save(APP / 'public' / 'icon.png', optimize=True)


if __name__ == '__main__':
    main()
