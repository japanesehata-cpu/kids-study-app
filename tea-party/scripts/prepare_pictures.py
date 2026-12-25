#!/usr/bin/env python3
"""Turns the pictures made in Gemini (see picture-prompts.md) into the ones the game uses
(public/images/) and into the icon for the home screen (public/icon.png).

Usage: python3 tea-party/scripts/prepare_pictures.py [output folder]
The originals, hands, things, cake, room and table, are in art/.
Requires Pillow + numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PUBLIC = Path(__file__).parent.parent / 'public'
IMAGES = PUBLIC / 'images'
HANDS = [['hand-1', 'hand-2', 'hand-3', 'hand-4', 'hand-5']]
THINGS = [['jelly', 'cookie', 'ice', 'plate'], ['icon-bell', 'icon-note', 'icon-note-off', 'bird']]
SIZES = {'plate': 640}
# Drawn, but not in the game.
UNUSED = {'bird'}
TABLE = [['cream', 'blueberry', 'orange', 'macaron'], ['teacup', 'teapot', 'cupcake', 'vase']]
# How far green stands out: pale mint stays below CLEAR_FROM.
CLEAR_FROM, CLEAR_AT = 0.22, 0.80
# What the white cream is multiplied with.
CAKES = {'white': (1, 1, 1), 'pink': (1, 0.85, 0.9), 'blue': (0.82, 0.93, 1)}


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


def squared(item: Image.Image, size: int) -> Image.Image:
    item = scaled(item, size / max(item.size))
    square = Image.new('RGBA', (size, size))
    square.paste(item, ((size - item.width) // 2, (size - item.height) // 2))
    return square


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


def tinted(cake: Image.Image, tint: tuple[float, float, float]) -> Image.Image:
    """Only the cream takes the colour; the outlines and the stand keep theirs."""
    rgba = np.asarray(cake, dtype=np.float32)
    rgb = rgba[..., :3]
    # Even in its shadow the cream has nearly as much green as red; the pink stand has far less.
    cream = np.clip((rgb.min(axis=-1) - 130) / 50, 0, 1) * np.clip((36 - (rgb[..., 0] - rgb[..., 1])) / 12, 0, 1)
    factor = 1 - cream[..., None] * (1 - np.array(tint))
    return Image.fromarray(np.dstack([rgb * factor, rgba[..., 3]]).round().astype(np.uint8))


def home_icon(treat: Image.Image) -> Image.Image:
    """The princess with a treat. Everything that matters stays in the middle, because
    Android cuts the corners off."""
    size = 1024
    ramp = np.linspace(0, 1, size)[:, None, None]
    sky = np.array([206, 236, 252]) * (1 - ramp) + np.array([255, 205, 224]) * ramp
    icon = Image.fromarray(np.broadcast_to(sky, (size, size, 3)).round().astype(np.uint8)).convert('RGBA')
    ImageDraw.Draw(icon).ellipse((112, 90, 912, 890), fill=(255, 246, 250, 255))
    her = trimmed(Image.open(IMAGES / 'princess-joy.webp').convert('RGBA'))
    her = scaled(her, 640 / her.width)
    icon.alpha_composite(her.crop((0, 0, her.width, min(her.height, size - 70))), ((size - her.width) // 2, 70))
    # Seen from the side, or the plate would hide her.
    plate = treat.convert('RGBa').resize((620, 200), Image.LANCZOS).convert('RGBA')
    icon.alpha_composite(plate, ((size - plate.width) // 2, 960 - plate.height))
    berry = Image.open(IMAGES / 'strawberry.webp').convert('RGBA')
    for x in (300, 432, 564):
        icon.alpha_composite(scaled(berry, 170 / berry.width), (x - 5, 690))
    return icon.convert('RGB').resize((512, 512), Image.LANCZOS)


def main() -> None:
    folder = PUBLIC.parent / 'art'
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else PUBLIC
    (out / 'images').mkdir(parents=True, exist_ok=True)

    items = cut_up(without_green(load(folder, 'hands')), HANDS)
    # One scale for all the hands, so that only the fingers differ.
    tallest = max(max(hand.size) for hand in items.values())
    pictures = {}
    for name, hand in items.items():
        square = Image.new('RGBA', (320, 320))
        hand = scaled(hand, 320 / tallest)
        square.paste(hand, ((320 - hand.width) // 2, 320 - hand.height))
        pictures[name] = square
    things = cut_up(without_green(load(folder, 'things')), THINGS)
    for name, thing in things.items():
        if name in UNUSED:
            continue
        pictures[name] = scaled(thing, SIZES['plate'] / thing.width) if name == 'plate' else squared(thing, SIZES.get(name, 256))
    for name, thing in cut_up(without_green(load(folder, 'table')), TABLE).items():
        pictures[name] = squared(thing, 256)
    cake = squared(trimmed(without_green(load(folder, 'cake'))), 900)
    pictures |= {f'cake-{color}': tinted(cake, tint) for color, tint in CAKES.items()}
    room = load(folder, 'room')
    pictures['room'] = room.resize((756, round(room.height * 756 / room.width)), Image.LANCZOS)

    for name, picture in pictures.items():
        path = out / 'images' / f'{name}.webp'
        picture.save(path, quality=80 if name == 'room' else 86, method=6)
        print(f'{path.name}: {picture.size[0]}x{picture.size[1]}, {path.stat().st_size // 1024} KB')
    home_icon(trimmed(pictures['plate'])).quantize(256).save(out / 'icon.png', optimize=True)


if __name__ == '__main__':
    main()
