#!/usr/bin/env python3
"""Makes the garden's residents (docs/functional-design.md 3.12) from the pictures of
まほうの スープやさん: an animal there is only its lines, with its areas beside it as masks, so
that the soup can colour it. Here everybody always looks the same, so each is painted once.

Usage: python3 otogi-puzzle/scripts/compose_residents.py <soup images folder> <output folder>
Requires Pillow.
"""
import sys
from pathlib import Path
from PIL import Image

# Limbs, body, belly: the colours the animals have in プリンセスの おちゃかい.
COLOURS = {
    'puppy': ('#b98a63', '#f8e6cf', '#fffaf2'),
    'chick': ('#ffce3d', '#fff0a0', '#fffbe0'),
    'bear': ('#d09a68', '#edc9a0', '#fff0dc'),
    'lion': ('#f2a03d', '#ffe09a', '#fff6da'),
    'penguin': ('#6fb7e6', '#bfe2f7', '#ffffff'),
    'sheep': ('#ffb6cd', '#fffaf4', '#fff0f4'),
    'owl': ('#a98be0', '#ddcff8', '#f7f1ff'),
    'dragon': ('#5fc7ae', '#bdeedd', '#fffbd8'),
}
OTHERS = ['strawberryFairy', 'flowerFairy', 'shoemaker', 'grapeWitch', 'bubbleFairy', 'sunFairy', 'starWizard', 'angel']
HEIGHT = 300


def painted(source: Path, name: str) -> Image.Image:
    lines = Image.open(source / f'friend-{name}.webp').convert('RGBA')
    if name not in COLOURS:
        return lines
    areas = Image.open(source / f'friend-{name}-areas.webp').convert('RGBA').getchannel('A')
    picture = Image.new('RGBA', lines.size)
    for cell, colour in enumerate(COLOURS[name]):
        mask = areas.crop((cell * lines.width, 0, (cell + 1) * lines.width, lines.height))
        layer = Image.new('RGBA', lines.size, colour)
        layer.putalpha(mask)
        picture.alpha_composite(layer)
    picture.alpha_composite(lines)
    return picture


def main() -> None:
    source, out = Path(sys.argv[1]), Path(sys.argv[2])
    for name in [*COLOURS, *OTHERS]:
        picture = painted(source, name)
        # Hardly visible specks around the lines must not count as part of the animal.
        box = picture.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
        picture = picture.crop(box)
        picture = picture.resize((round(picture.width * HEIGHT / picture.height), HEIGHT), Image.LANCZOS)
        picture.save(out / f'{name}.webp', quality=86, method=6)
        print(name, picture.size)


main()
