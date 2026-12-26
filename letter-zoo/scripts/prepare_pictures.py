#!/usr/bin/env python3
"""Turns the drawings in art/ (see picture_prompts.py) into the pictures the game uses
(public/images/), and into the icon for the home screen.

Usage: python3 letter-zoo/scripts/prepare_pictures.py [folder with new drawings]
With a folder, only the drawings in it are finished, after a copy is kept in art/ as WebP (a
hundred PNGs would weigh 40 MB); without one, everything in art/ is.
Requires Pillow, numpy and scipy.
"""
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd

APP = Path(__file__).resolve().parent.parent
ART = APP / 'art'
OUT = APP / 'public' / 'images'
# The longer side of an animal.
SIDE = 380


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
    cat = scaled(cat, 860 / cat.width)
    icon.alpha_composite(cat.crop((0, 0, cat.width, min(cat.height, 910))), ((size - cat.width) // 2, 110))
    font = ImageFont.truetype('/System/Library/Fonts/ヒラギノ丸ゴ ProN W4.ttc', 220)
    draw = ImageDraw.Draw(icon)
    for letter, left in (('も', 232), ('じ', 522)):
        draw.rounded_rectangle((left, 640, left + 270, 910), 60, fill='#fffaf3', outline='#6b4434', width=12)
        draw.text((left + 135, 775), letter, font=font, fill='#e0588d', anchor='mm', stroke_width=7, stroke_fill='#e0588d')
    icon.convert('RGB').resize((512, 512), Image.LANCZOS).quantize(256).save(APP / 'public' / 'icon.png', optimize=True)


def finish(path):
    kind, name = path.stem.split('-', 1)
    drawing = Image.open(path).convert('RGB')
    if kind == 'p':
        save(drawing, f'place-{name}', 76)
    else:
        animal = trimmed(cut_out(drawing))
        save(scaled(animal, SIDE / max(animal.size)), f'animal-{name}', 82)


def main():
    ART.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    if len(sys.argv) > 1:
        todo = []
        for path in sorted(Path(sys.argv[1]).glob('[ap]-*.png')):
            todo.append(ART / f'{path.stem}.webp')
            Image.open(path).convert('RGB').save(todo[-1], quality=93, method=6)
    else:
        todo = sorted(ART.glob('*.webp'))
    with Pool(4) as pool:
        pool.map(finish, todo)
    home_icon()


if __name__ == '__main__':
    main()
