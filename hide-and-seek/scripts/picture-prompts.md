# 絵の指示文

Web 版の Gemini に、スープやさんの絵（ココ、おともだち、にんじんなど）を並べた見本を渡し、同じチャットの中で、森、隠れる物、ココと布の順に頼む。背景を消す絵は、純粋な青の上に描いてもらう（茂みが緑、花やきのこがピンクのため。マゼンタの背景で頼んだときは、絵ができずにエラーになった）。できた絵は [`prepare_pictures.py`](./prepare_pictures.py) で切り分けて仕上げる。

## 1. 森（`forest`）
> Create an image. In the same art style as the attached picture but with pale soft pastel colors and low contrast, draw a background for a phone game in portrait format 9:16, without any characters or text: a sunny clearing in a friendly forest. The upper 35 percent shows soft round pale green trees and a bit of light blue sky with a few pale pink blossoms. The lower 65 percent is one wide, nearly empty meadow of smooth pale green grass, seen slightly from above, with only a few tiny flowers at the left and right edges.

## 2. 隠れる物（`covers`）
> In exactly the same art style as the girl picture, with clean brown outlines, draw a sheet of six separate pictures in a grid of 3 columns and 2 rows with wide gaps, each centered in its cell. Top row: a wide green bush; a wide light green bush with small white and pale pink flowers; a very wide tree stump with a little moss. Bottom row: a thick fallen log seen from the side with two small leaves; a wide smooth pale gray rock with a little moss; a close row of plump mushrooms with pink caps with white dots. Every object is solid, front view, one and a half times as wide as tall, with a nearly flat top and a flat bottom. No faces. No text. Flat solid pure blue #0000FF background. Landscape format.

きのこは、すき間から後ろが見えないように、`prepare_pictures.py` が茂みを後ろに重ねる。

## 3. ココと布（`coco`）
> In exactly the same art style, draw a sheet of two separate pictures side by side with a wide gap. Left: exactly the same cartoon girl with the chef's hat as in the first attached picture, same hair, same white hat with the small crown, same pink apron and pale blue dress, full body, standing, front view, counting in a game of hide-and-seek: both hands cover her eyes, and she smiles. Right: a big square of plain warm cream-white cloth hanging from a rope between two wooden posts that stand on the ground, front view, the cloth completely empty, with a small star-shaped yellow lamp on top of each post. No text. Flat solid pure blue #0000FF background. Landscape format.
