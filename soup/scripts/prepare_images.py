#!/usr/bin/env python3
"""Turns the pictures made in Gemini into the ones the game uses (public/images/).

The princess and the ingredients come on pure green, which becomes transparent; the sheet of
ingredients (4 x 3) is cut up. The backgrounds are only compressed.

Usage: python3 soup/scripts/prepare_images.py <folder with princess, ingredients, kitchen
       and castle as .jpeg or .png>
Requires Pillow + numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).parent.parent / 'public' / 'images'
SHEET = [
    ['strawberry', 'drop', 'lemon', 'grape'],
    ['star', 'flower', 'bubble', 'rainbow'],
    ['crown', 'ribbon', 'wings', 'shoes'],
]
# How far green stands out: the sage of the leaves stays below CLEAR_FROM.
CLEAR_FROM, CLEAR_AT = 0.22, 0.80
INGREDIENT_SIZE = 256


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


def save(image: Image.Image, name: str, quality: int) -> None:
    path = OUT / f'{name}.webp'
    image.save(path, quality=quality, method=6)
    print(f'{path.name}: {image.size[0]}x{image.size[1]}, {path.stat().st_size // 1024} KB')


def main() -> None:
    folder = Path(sys.argv[1])
    save(trimmed(without_green(load(folder, 'princess'))), 'princess', 88)

    sheet = without_green(load(folder, 'ingredients'))
    w, h = sheet.width / 4, sheet.height / 3
    for row, names in enumerate(SHEET):
        for column, name in enumerate(names):
            item = trimmed(sheet.crop((round(column * w), round(row * h), round((column + 1) * w), round((row + 1) * h))))
            # Premultiplied, or the hidden green would bleed back in while shrinking.
            scale = INGREDIENT_SIZE / max(item.size)
            item = item.convert('RGBa').resize([round(n * scale) for n in item.size], Image.LANCZOS).convert('RGBA')
            square = Image.new('RGBA', (INGREDIENT_SIZE, INGREDIENT_SIZE))
            square.paste(item, ((INGREDIENT_SIZE - item.width) // 2, (INGREDIENT_SIZE - item.height) // 2))
            save(square, name, 88)

    for name in ('kitchen', 'castle'):
        save(load(folder, name), name, 82)


main()
