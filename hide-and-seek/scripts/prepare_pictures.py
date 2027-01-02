#!/usr/bin/env python3
"""Turns the pictures made in Gemini (see picture-prompts.md) into the ones the game uses
(public/images/) and into the icon for the home screen (public/icon.png). Prints the shape of
the covers for src/view/hiding.ts.

Usage: python3 hide-and-seek/scripts/prepare_pictures.py
The originals, covers, forest and coco, are in art/. Requires Pillow + numpy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

APP = Path(__file__).resolve().parent.parent
IMAGES = APP / 'public' / 'images'
COVERS = [['bush', 'flowerbush', 'stump'], ['log', 'rock', 'mushrooms']]
COVER_SIZE = (660, 440)
PRINCESS_SIZE = (670, 1012)
# How far blue stands out: the pale blue dress stays below CLEAR_FROM.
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


def as_cover(item: Image.Image) -> Image.Image:
    """As wide as the frame, standing on its lower edge. All are brought to much the same
    height, or some would hide less than others."""
    width, height = COVER_SIZE
    natural = item.height * width / item.width
    item = resized(item, width, min(height, max(height * 0.9, natural)))
    frame = Image.new('RGBA', COVER_SIZE)
    frame.paste(item, (0, height - item.height))
    return frame


def shape_of(cover: Image.Image) -> tuple[float, float, float, float]:
    """Lengths in parts of the width, heights from the ground, as hiding.ts wants them."""
    solid = np.asarray(cover.getchannel('A')) > 200
    height, width = solid.shape
    across = solid[:, round(width * 0.22):round(width * 0.78)]
    top = (height - np.argmax(across, axis=0).max()) / width
    middle = solid[:, round(width * 0.3):round(width * 0.7)]
    brim = (height - np.median(np.argmax(middle, axis=0))) / width
    beside = solid[height - round(width * 0.3):height - round(width * 0.08)]
    right = np.percentile([np.flatnonzero(row)[-1] for row in beside], 60) / width
    higher = solid[height - round(width * 0.4):height - round(width * 0.03)]
    side = np.min([np.flatnonzero(row)[-1] for row in higher]) / width
    return round(float(top), 3), round(float(brim), 3), round(float(right), 3), round(float(side), 3)


def home_icon() -> Image.Image:
    """The rabbit looking out from behind the bush. Everything that matters stays in the middle,
    because Android cuts the corners off."""
    size = 1024
    ramp = np.linspace(0, 1, size)[:, None, None]
    sky = np.array([206, 236, 252]) * (1 - ramp) + np.array([214, 240, 196]) * ramp
    icon = Image.fromarray(np.broadcast_to(sky, (size, size, 3)).round().astype(np.uint8)).convert('RGBA')
    ImageDraw.Draw(icon).ellipse((112, 90, 912, 890), fill=(255, 252, 240, 255))
    areas = np.asarray(Image.open(IMAGES / 'friend-rabbit-areas.webp').convert('RGBA'))[..., 3]
    lines = Image.open(IMAGES / 'friend-rabbit.webp').convert('RGBA')
    friend = Image.new('RGBA', lines.size)
    for cell, color in enumerate(['#ff9dc0', '#ffd3e2', '#fff6f8']):
        friend.paste(color, (0, 0), Image.fromarray(areas[:, cell * lines.width:(cell + 1) * lines.width]))
    friend.alpha_composite(lines)
    friend = resized(friend, 780, 975)
    icon.alpha_composite(friend.crop((0, 0, 780, 880)), ((size - 780) // 2, 100))
    bush = Image.open(IMAGES / 'cover-flowerbush.webp').convert('RGBA')
    icon.alpha_composite(resized(bush, 880, 587).crop((0, 0, 880, 440)), ((size - 880) // 2, 584))
    return icon.convert('RGB').resize((512, 512), Image.LANCZOS)


def main() -> None:
    pictures = {f'cover-{name}': as_cover(item) for name, item in cut_up(without_blue(load('covers')), COVERS).items()}
    # One could look through between the stems: a bush stands behind them.
    behind = resized(pictures['cover-bush'], 600, 360)
    frame = Image.new('RGBA', COVER_SIZE)
    frame.paste(behind, ((COVER_SIZE[0] - 600) // 2, COVER_SIZE[1] - 366))
    frame.alpha_composite(pictures['cover-mushrooms'])
    pictures['cover-mushrooms'] = frame
    for name, cover in pictures.items():
        top, brim, right, side = shape_of(cover)
        print(f'  {name.removeprefix("cover-")}: {{ top: {top}, brim: {brim}, right: {right}, side: {side} }},')

    coco = cut_up(without_blue(load('coco')), [['princess', 'cloth']])
    # As tall as in her other pictures, with her feet in the same place.
    other = Image.open(IMAGES / 'princess.webp').convert('RGBA')
    left, top, right, bottom = other.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
    her = coco['princess']
    her = resized(her, her.width * (bottom - top) / her.height, bottom - top)
    frame = Image.new('RGBA', PRINCESS_SIZE)
    frame.paste(her, ((left + right - her.width) // 2, top))
    pictures['princess-count'] = frame
    cloth = coco['cloth']
    scale = 800 / max(cloth.size)
    cloth = resized(cloth, cloth.width * scale, cloth.height * scale)
    frame = Image.new('RGBA', (800, 800))
    frame.paste(cloth, ((800 - cloth.width) // 2, 800 - cloth.height))
    pictures['cloth'] = frame
    forest = load('forest')
    pictures['forest'] = forest.resize((756, round(forest.height * 756 / forest.width)), Image.LANCZOS)

    for name, picture in pictures.items():
        path = IMAGES / f'{name}.webp'
        picture.save(path, quality=82 if name == 'forest' else 86, method=6)
        print(f'{path.name}: {picture.size[0]}x{picture.size[1]}, {path.stat().st_size // 1024} KB')
    home_icon().quantize(256).save(APP / 'public' / 'icon.png', optimize=True)


if __name__ == '__main__':
    main()
