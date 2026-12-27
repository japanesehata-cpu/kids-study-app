#!/usr/bin/env python3
"""Turns the pictures made in Gemini (see picture-prompts.md) into the ones the game uses
(public/images/) and into the icon for the home screen (public/icon.png).

Usage: python3 sound-parade/scripts/prepare_pictures.py
The originals, instruments, conductor, town, seaside and castle, are in art/. Requires Pillow + numpy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

APP = Path(__file__).resolve().parent.parent
IMAGES = APP / 'public' / 'images'
THINGS = [['instrument-drum', 'instrument-bell', 'instrument-marimba'], ['instrument-harp', 'instrument-tambourine', 'music-box']]
THING_SIZE = 300
POSES = ['conductor-up', 'conductor-down', 'conductor-joy']
CONDUCTOR_SIZE = (600, 1000)
PLACES = ['town', 'seaside', 'castle']
# How far blue stands out: the pale blue skirt stays below CLEAR_FROM.
CLEAR_FROM, CLEAR_AT = 0.2, 0.85


def load(name: str) -> Image.Image:
    return Image.open(next(p for p in sorted((APP / 'art').iterdir()) if p.stem == name)).convert('RGB')


def without_blue(image: Image.Image) -> Image.Image:
    rgb = np.asarray(image, dtype=np.float32) / 255
    alpha = 1 - np.clip((rgb[..., 2] - np.maximum(rgb[..., 0], rgb[..., 1]) - CLEAR_FROM) / (CLEAR_AT - CLEAR_FROM), 0, 1)
    # Take the blue out of the half-transparent edge.
    color = (rgb - (1 - alpha[..., None]) * np.array([0, 0, 1])) / np.maximum(alpha[..., None], 0.05)
    # The compression bleeds it into the outlines too, about four pixels deep. They are brown:
    # never bluer than green.
    outline = np.asarray(Image.fromarray(((alpha < 0.98) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    color[..., 2] = np.where(outline, np.minimum(color[..., 2], color[..., 1]), color[..., 2])
    return Image.fromarray((np.dstack([np.clip(color, 0, 1), alpha]) * 255).round().astype(np.uint8))


def trimmed(image: Image.Image) -> Image.Image:
    return image.crop(image.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())


def resized(image: Image.Image, width: float, height: float) -> Image.Image:
    # Premultiplied, or the hidden blue would bleed back in while shrinking.
    return image.convert('RGBa').resize((max(1, round(width)), max(1, round(height))), Image.LANCZOS).convert('RGBA')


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


def in_frame(item: Image.Image, size: tuple[int, int], scale: float, low: bool) -> Image.Image:
    """In the middle; at the bottom if it stands on the ground."""
    item = resized(item, item.width * scale, item.height * scale)
    frame = Image.new('RGBA', size)
    frame.paste(item, ((size[0] - item.width) // 2, size[1] - item.height if low else (size[1] - item.height) // 2))
    return frame


def friend(name: str, colors: list[str], width: int) -> Image.Image:
    areas = np.asarray(Image.open(IMAGES / f'friend-{name}-areas.webp').convert('RGBA'))[..., 3]
    lines = Image.open(IMAGES / f'friend-{name}.webp').convert('RGBA')
    whole = Image.new('RGBA', lines.size)
    for cell, color in enumerate(colors):
        whole.paste(color, (0, 0), Image.fromarray(areas[:, cell * lines.width:(cell + 1) * lines.width]))
    whole.alpha_composite(lines)
    return resized(whole, width, width * lines.height / lines.width)


def home_icon() -> Image.Image:
    """The bear with the drum. Everything that matters stays in the middle, because Android
    cuts the corners off."""
    size = 1024
    ramp = np.linspace(0, 1, size)[:, None, None]
    sky = np.array([190, 230, 250]) * (1 - ramp) + np.array([255, 224, 236]) * ramp
    icon = Image.fromarray(np.broadcast_to(sky, (size, size, 3)).round().astype(np.uint8)).convert('RGBA')
    ImageDraw.Draw(icon).ellipse((102, 102, 922, 922), fill=(255, 252, 240, 255))
    bear = friend('bear', ['#d09a68', '#edc9a0', '#fff0dc'], 780)
    icon.alpha_composite(bear, ((size - bear.width) // 2, 20))
    drum = Image.open(IMAGES / 'instrument-drum.webp').convert('RGBA')
    icon.alpha_composite(resized(drum, 350, 350), ((size - 350) // 2, 585))
    return icon.convert('RGB').resize((512, 512), Image.LANCZOS)


def main() -> None:
    pictures = {}
    for name, item in cut_up(without_blue(load('instruments')), THINGS).items():
        pictures[name] = in_frame(item, (THING_SIZE, THING_SIZE), THING_SIZE / max(item.size), False)
    poses = cut_up(without_blue(load('conductor')), [POSES])
    # One scale for all: she must not grow when she raises her arms.
    scale = min(CONDUCTOR_SIZE[1] / max(p.height for p in poses.values()), CONDUCTOR_SIZE[0] / max(p.width for p in poses.values()))
    for name, item in poses.items():
        pictures[name] = in_frame(item, CONDUCTOR_SIZE, scale, True)
    for name in PLACES:
        pictures[f'place-{name}'] = load(name)

    for name, picture in pictures.items():
        path = IMAGES / f'{name}.webp'
        picture.save(path, quality=86, method=6)
        print(f'{path.name}: {picture.size[0]}x{picture.size[1]}, {path.stat().st_size // 1024} KB')
    home_icon().quantize(256).save(APP / 'public' / 'icon.png', optimize=True)


if __name__ == '__main__':
    main()
