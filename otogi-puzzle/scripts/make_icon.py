#!/usr/bin/env python3
"""Makes the icon for the home screen (public/icon-lulu.png) out of the game's own picture of
ルル and a flower with seven petals, one of the magic numbers.

When the picture changes, give the file a new name too (here, in index.html and in
vite.config.ts): iPhones keep the icon they already have for an address.

Usage: python3 otogi-puzzle/scripts/make_icon.py
Requires Pillow + numpy.
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

PUBLIC = Path(__file__).parent.parent / 'public'
SIZE = 1024
# Drawn this much larger and then shrunk, for smooth edges.
FINE = 2
LINE = (92, 58, 46, 255)
PETALS = ['#ff9dc0', '#8fd0f5', '#ffd366', '#ff9dc0', '#c0a6f2', '#8fd0f5', '#ffd366']


def scaled(image: Image.Image, width: int) -> Image.Image:
    return image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)


def flower(across: int) -> Image.Image:
    """Seen from the front, with the brown outline and the face the pictures have."""
    size = across * FINE
    middle = size / 2
    image = Image.new('RGBA', (size, size))
    line = round(size * 0.018)
    for i, colour in enumerate(PETALS):
        petal = Image.new('RGBA', image.size)
        half, top, bottom = size * 0.135, size * 0.02, size * 0.40
        ImageDraw.Draw(petal).ellipse((middle - half, top, middle + half, bottom), fill=colour, outline=LINE, width=line)
        image.alpha_composite(petal.rotate(-i * 360 / len(PETALS), Image.BICUBIC))
    draw = ImageDraw.Draw(image)

    def dot(x: float, y: float, rx: float, ry: float, **look) -> None:
        cx, cy = middle + x * size, middle + y * size
        draw.ellipse((cx - rx * size, cy - ry * size, cx + rx * size, cy + ry * size), **look)

    dot(0, 0, 0.19, 0.19, fill='#fff2b8', outline=LINE, width=line)
    for side in (-1, 1):
        dot(side * 0.068, -0.02, 0.021, 0.028, fill=LINE)
        dot(side * 0.062, -0.031, 0.007, 0.008, fill='#ffffff')
        dot(side * 0.115, 0.032, 0.026, 0.018, fill='#ffb9b4')
    smile = [(middle + size * 0.042 * math.cos(a), middle + size * (0.03 + 0.034 * math.sin(a))) for a in np.linspace(0.15, math.pi - 0.15, 40)]
    draw.line(smile, fill=LINE, width=round(size * 0.013), joint='curve')
    return image.resize((across, across), Image.LANCZOS)


def main() -> None:
    ramp = np.linspace(0, 1, SIZE)[:, None, None]
    sky = np.array([255, 214, 230]) * (1 - ramp) + np.array([202, 238, 214]) * ramp
    icon = Image.fromarray(np.broadcast_to(sky, (SIZE, SIZE, 3)).round().astype(np.uint8)).convert('RGBA')
    light = Image.new('RGBA', (SIZE * FINE, SIZE * FINE))
    ImageDraw.Draw(light).ellipse([n * FINE for n in (112, 90, 912, 890)], fill=(255, 250, 240, 255))
    icon.alpha_composite(light.resize(icon.size, Image.LANCZOS))

    # What matters stays in the middle, because Android cuts the corners off.
    lulu = scaled(Image.open(PUBLIC / 'images/flower-garden/lulu.png').convert('RGBA'), 830)
    icon.alpha_composite(lulu, ((SIZE - lulu.width) // 2, 70))
    # The hill hides the legs, which would stick out from under the flower.
    hill = Image.new('RGBA', light.size)
    ImageDraw.Draw(hill).ellipse([n * FINE for n in (-420, 850, 1444, 1900)], fill='#b5e0a8', outline=LINE, width=9 * FINE)
    icon.alpha_composite(hill.resize(icon.size, Image.LANCZOS))
    front = flower(440)
    icon.alpha_composite(front, ((SIZE - front.width) // 2, 565))
    icon.convert('RGB').resize((512, 512), Image.LANCZOS).quantize(256).save(PUBLIC / 'icon-lulu.png', optimize=True)


main()
