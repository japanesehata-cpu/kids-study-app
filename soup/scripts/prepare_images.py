#!/usr/bin/env python3
"""Turns the pictures made in Gemini into the ones the game uses (public/images/) and into the
icon for the home screen (public/icon.png).

Everything but the backgrounds comes on pure green, which becomes transparent. The sheets of
ingredients (4 x 3) and icons (4 x 2) are cut up. The backgrounds are only compressed.

Usage: python3 soup/scripts/prepare_images.py <folder with princess, princess-1, princess-2,
       princess-3, princess-joy, pot, icons, ingredients, kitchen and castle as .jpeg or .png>
Requires Pillow + numpy.
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PUBLIC = Path(__file__).parent.parent / 'public'
OUT = PUBLIC / 'images'
POSES = ['princess', 'princess-1', 'princess-2', 'princess-3', 'princess-joy']
INGREDIENTS = [
    ['strawberry', 'drop', 'lemon', 'grape'],
    ['star', 'flower', 'bubble', 'rainbow'],
    ['crown', 'ribbon', 'wings', 'shoes'],
]
# The boot in front, as parts of its square on the sheet, for the feet of the friends.
BOOT = [(0.535, 0.231), (0.78, 0.215), (0.80, 0.42), (0.77, 0.75), (0.68, 0.76), (0.5, 0.82), (0.345, 0.76), (0.35, 0.695),
        (0.385, 0.615), (0.448, 0.568), (0.478, 0.51), (0.480, 0.425), (0.462, 0.40), (0.454, 0.34), (0.464, 0.262), (0.49, 0.236)]
# The bells were for the sound button, which now shows the note of おちゃかい (icon-note*.webp,
# copied from there): in that game a bell is something to ring.
UNUSED = ['icon-bell', 'icon-bell-off']
ICONS = [
    ['icon-home', 'icon-castle', 'icon-bell', 'icon-bell-off'],
    ['icon-arrow', 'icon-heart', 'icon-sparkle', 'icon-hand'],
]
# How far green stands out: the sage of the leaves stays below CLEAR_FROM.
CLEAR_FROM, CLEAR_AT = 0.22, 0.80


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


def bounds(image: Image.Image) -> tuple[int, int, int, int]:
    return image.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()


def trimmed(image: Image.Image) -> Image.Image:
    return image.crop(bounds(image))


def scaled(image: Image.Image, scale: float) -> Image.Image:
    # Premultiplied, or the hidden green would bleed back in while shrinking.
    return image.convert('RGBa').resize([round(n * scale) for n in image.size], Image.LANCZOS).convert('RGBA')


def save(image: Image.Image, name: str, quality: int) -> None:
    path = OUT / f'{name}.webp'
    image.save(path, quality=quality, method=6)
    print(f'{path.name}: {image.size[0]}x{image.size[1]}, {path.stat().st_size // 1024} KB')


def cut_up(sheet: Image.Image, names: list[list[str]], size: int) -> dict[str, Image.Image]:
    """Every drawing of the sheet, centred in a square."""
    items = {}
    w, h = sheet.width / len(names[0]), sheet.height / len(names)
    for row, line in enumerate(names):
        for column, name in enumerate(line):
            item = trimmed(sheet.crop((round(column * w), round(row * h), round((column + 1) * w), round((row + 1) * h))))
            item = scaled(item, size / max(item.size))
            items[name] = Image.new('RGBA', (size, size))
            items[name].paste(item, ((size - item.width) // 2, (size - item.height) // 2))
    return items


def front_boot(sheet: Image.Image) -> Image.Image:
    """Both boots overlap on the shelf; the friends wear this one, and its mirror image."""
    w, h = sheet.width / 4, sheet.height / 3
    square = sheet.crop((round(3 * w), round(2 * h), sheet.width, sheet.height))
    shape = Image.new('L', (square.width * 4, square.height * 4))
    ImageDraw.Draw(shape).polygon([(x * shape.width, y * shape.height) for x, y in BOOT], fill=255)
    square.putalpha(ImageChops.multiply(square.getchannel('A'), shape.resize(square.size, Image.LANCZOS)))
    boot = trimmed(square)
    size = max(boot.size)
    result = Image.new('RGBA', (size, size))
    result.paste(boot, ((size - boot.width) // 2, (size - boot.height) // 2))
    return result


def without_soup(pot: Image.Image) -> Image.Image:
    """Cuts the cream soup out: the game paints its own, in the colours of what is in the pot."""
    rgba = np.asarray(pot).astype(int)
    cream = (rgba[..., 0] > 225) & (rgba[..., 0] > rgba[..., 2] + 6) & (rgba[..., 1] > 200) & (rgba[..., 3] > 250)
    cream[round(pot.height * 0.45):] = False
    hole = Image.fromarray((cream * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
    print('soup:', hole.getbbox(), 'in', pot.size)
    rgba[..., 3] = rgba[..., 3] * (255 - np.asarray(hole).astype(int)) // 255
    return Image.fromarray(rgba.astype(np.uint8))


def home_icon(princess: Image.Image, pot: Image.Image, sparkle: Image.Image) -> Image.Image:
    """The princess behind her pot. Everything that matters stays in the middle, because
    Android cuts the corners off."""
    size = 1024
    ramp = np.linspace(0, 1, size)[:, None, None]
    sky = np.array([255, 205, 224]) * (1 - ramp) + np.array([206, 236, 252]) * ramp
    icon = Image.fromarray(np.broadcast_to(sky, (size, size, 3)).round().astype(np.uint8)).convert('RGBA')
    ImageDraw.Draw(icon).ellipse((112, 90, 912, 890), fill=(255, 246, 250, 255))
    her = scaled(princess, 700 / princess.width)
    icon.alpha_composite(her, ((size - her.width) // 2, 50))
    pot = scaled(pot, 520 / pot.width)
    x, y = (size - pot.width) // 2, 700
    soup = Image.new('RGBA', icon.size)
    ImageDraw.Draw(soup).ellipse((x + 70, y + 40, x + pot.width - 70, y + 165), fill=(255, 176, 204, 255))
    icon.alpha_composite(soup)
    icon.alpha_composite(pot, (x, y))
    for side, top, px in ((96, 300, 120), (822, 250, 100)):
        icon.alpha_composite(scaled(sparkle, px / sparkle.width), (side, top))
    return icon.convert('RGB').resize((512, 512), Image.LANCZOS)


def main() -> None:
    folder = Path(sys.argv[1])

    # One frame for all the poses, so that nothing but the arms moves from one to the next.
    green = [*POSES, 'pot', 'icons', 'ingredients']
    with ThreadPoolExecutor(4) as pool:
        clear = dict(zip(green, pool.map(without_green, [load(folder, name) for name in green])))
    poses = {name: clear[name] for name in POSES}
    boxes = [bounds(image) for image in poses.values()]
    frame = (*(min(b[i] for b in boxes) for i in (0, 1)), *(max(b[i] for b in boxes) for i in (2, 3)))
    print('princess:', boxes[0], 'in', frame)
    pictures: dict[str, tuple[Image.Image, int]] = {}
    for name, image in poses.items():
        pictures[name] = (image.crop(frame), 86)

    kitchenware = clear['pot']
    between = round(kitchenware.width * 0.711)
    pot = without_soup(trimmed(kitchenware.crop((0, 0, between, kitchenware.height))))
    pictures['pot'] = (pot, 86)
    ladle = trimmed(kitchenware.crop((between, 0, *kitchenware.size)))
    pictures['ladle'] = (scaled(ladle, 480 / ladle.height), 86)

    icons = cut_up(clear['icons'], ICONS, 192)
    ingredients = cut_up(clear['ingredients'], INGREDIENTS, 256)
    pictures |= {name: (image, 88) for name, image in (icons | ingredients).items() if name not in UNUSED}

    pictures['boot'] = (front_boot(clear['ingredients']), 88)
    pictures |= {name: (load(folder, name), 82) for name in ('kitchen', 'castle')}

    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda name: save(pictures[name][0], name, pictures[name][1]), pictures))

    home_icon(trimmed(poses['princess-joy']), pot, icons['icon-sparkle']).quantize(256).save(PUBLIC / 'icon.png', optimize=True)


if __name__ == '__main__':
    main()
