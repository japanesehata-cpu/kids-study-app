#!/usr/bin/env python3
"""Turns the pictures made in Gemini (see picture-prompts.md) into the ones the game uses
(public/images/) and into the icon for the home screen (public/icon.png).

Usage: python3 going-home/scripts/prepare_pictures.py
The originals are in art/. Requires Pillow + numpy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

APP = Path(__file__).resolve().parent.parent
ART = APP / 'art'
IMAGES = APP / 'public' / 'images'
CATS = [['stand', 'walk', 'sit', 'hang'], ['wet', 'dizzy', 'wonder', 'joy']]
TOOLS = [['boat', 'ring', 'bridge', 'stairs'], ['sprout', 'umbrella', 'slide', 'balloon']]
WEATHER = [['cloud'], ['water']]
HOME = [['house', 'mama-wave', 'mama-hug'], ['beanstalk', 'icon-album', 'icon-paw']]
GREEN, BLUE = 1, 2
# How far the color of the background stands out. Lily pads and pale water stay below CLEAR_FROM.
CLEAR_FROM, CLEAR_AT = 0.24, 0.82
# The cat stands 100 units high in a frame of 130 (src/view/World.tsx), three points to a unit.
POINTS, CAT, FRAME = 3, 100, 130
TOOL, LARGE, ICON = 340, 520, 128
# As wide as the longest piece of ground needs, when it is seen from both ends (World.tsx).
GROUND_WIDTH = 2800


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
    return Image.fromarray((np.dstack([bled(np.clip(color, 0, 1), alpha), alpha]) * 255).round().astype(np.uint8))


def bled(color: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """The color of an edge that is half background is a guess, and dark dots come of it. So it
    takes the color of the outline next to it instead."""
    known = (alpha > 0.9).astype(np.float32)
    color = color * known[..., None]
    for _ in range(4):
        near, weight = np.zeros_like(color), np.zeros_like(known)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            near += np.roll(color, (dy, dx), (0, 1))
            weight += np.roll(known, (dy, dx), (0, 1))
        new = (known == 0) & (weight > 0)
        color[new] = near[new] / weight[new][:, None]
        known[new] = 1
    return color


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
            items[name] = trimmed(sheet.crop((left, top, right, bottom)))
    return items


def without_smoke(house: Image.Image) -> Image.Image:
    """The smoke took on the blue of the background. It floats above the chimney, on its own."""
    rows = (np.asarray(house.getchannel('A')) > 24).any(axis=1)
    free = np.flatnonzero(~rows)
    return trimmed(house.crop((0, int(free[0]), house.width, house.height))) if len(free) else house


def stretched(ground: Image.Image, width: int) -> Image.Image:
    """Longer, by repeating its middle. It is cut at the two columns that look most alike."""
    seam = 12
    pixels = np.asarray(ground.convert('RGBa'), dtype=np.float32)
    third = ground.width // 3
    _, a, b = min(
        (float(np.abs(pixels[:, a:a + seam] - pixels[:, b:b + seam]).mean()), a, b)
        for a in range(ground.width // 8, third, 2) for b in range(2 * third, ground.width - ground.width // 8, 2)
    )
    strip = [pixels[:, :b]]
    while sum(part.shape[1] for part in strip) < width - (ground.width - b):
        strip.append(pixels[:, a:b])
    strip.append(pixels[:, b:])
    return Image.fromarray(np.hstack(strip).round().astype(np.uint8), 'RGBa').convert('RGBA')


def framed(cats: dict[str, Image.Image]) -> dict[str, Image.Image]:
    """All at one scale, on the lower edge of frames of one size, so that nothing grows or
    jumps when one takes the place of another."""
    scale = CAT * POINTS / cats['stand'].height
    frames = {}
    for name, cat in cats.items():
        cat = scaled(cat, min(scale, FRAME * POINTS / max(cat.size)))
        frame = Image.new('RGBA', (FRAME * POINTS, FRAME * POINTS))
        frame.paste(cat, ((frame.width - cat.width) // 2, frame.height - cat.height))
        frames[name] = frame
    return frames


def home_icon(cat: Image.Image, house: Image.Image) -> Image.Image:
    """The kitten on her way, and the house. Everything that matters stays in the middle, because
    Android cuts the corners off."""
    size = 1024
    ramp = np.linspace(0, 1, size)[:, None, None]
    sky = np.array([186, 228, 250]) * (1 - ramp) + np.array([255, 226, 232]) * ramp
    icon = Image.fromarray(np.broadcast_to(sky, (size, size, 3)).round().astype(np.uint8)).convert('RGBA')
    ImageDraw.Draw(icon).ellipse((-260, 720, size + 260, 1700), fill='#bfe3a0', outline='#6b4434', width=12)
    house = scaled(house, 560 / house.height)
    icon.alpha_composite(house, (size - house.width - 90, 210))
    cat = scaled(trimmed(cat), 560 / trimmed(cat).height)
    icon.alpha_composite(cat, (110, 370))
    return icon.convert('RGB').resize((512, 512), Image.LANCZOS)


def main() -> None:
    IMAGES.mkdir(parents=True, exist_ok=True)
    cats = cut_up(without(load('kittens'), GREEN), CATS)
    pictures = {f'cat-{name}': item for name, item in framed(cats).items()}
    for name, item in cut_up(without(load('tools'), BLUE), TOOLS).items():
        pictures[f'tool-{name}'] = scaled(item, TOOL / max(item.size))
    pictures['ground'] = stretched(trimmed(without(load('ground'), BLUE)), GROUND_WIDTH)
    for name, item in cut_up(without(load('weather'), GREEN), WEATHER).items():
        # The water goes on to the banks and to the ground: it has no edge but the one on top.
        pictures[name] = item.crop((12, 0, item.width - 12, item.height - 12)) if name == 'water' else scaled(item, LARGE / max(item.size))
    home = cut_up(without(load('home'), BLUE), HOME)
    home['house'] = without_smoke(home['house'])
    for name, item in home.items():
        pictures[name] = scaled(item, (ICON if name.startswith('icon') else LARGE) / max(item.size))
    backdrop = load('backdrop')
    pictures['backdrop'] = backdrop.resize((756, round(backdrop.height * 756 / backdrop.width)), Image.LANCZOS)
    for name, picture in pictures.items():
        path = IMAGES / f'{name}.webp'
        picture.save(path, quality=80 if name == 'backdrop' else 88, method=6)
        print(f'{path.name}: {picture.size[0]}x{picture.size[1]}, {path.stat().st_size // 1024} KB')
    home_icon(cats['walk'], home['house']).quantize(256).save(APP / 'public' / 'icon.png', optimize=True)


if __name__ == '__main__':
    main()
