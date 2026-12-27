# 絵の指示文

Web 版の Gemini に、スープやさんの絵（ココ、うさぎ、くま、ひよこ）を並べた見本を渡し、同じチャットの中で、楽器、ココ、町、海辺、夜のお城の順に頼む。背景を消す絵は、純粋な青の上に描いてもらう。できた絵は [`prepare_pictures.py`](./prepare_pictures.py) で切り分けて仕上げる。

## 1. 楽器（`instruments`）
> Create an image. In exactly the same art style as the attached picture, with clean brown outlines of even thickness and soft pastel cel shading, draw a sheet of six separate toy things in a grid of 3 columns and 2 rows with wide gaps, each centered in its cell, front view. Top row: a round pastel pink marching drum with a cream drumhead, gold rims and two small wooden drumsticks lying crossed on top; a golden hand bell with a pink ribbon on its handle; a small toy xylophone with five wooden bars in pink, orange, yellow, green and blue, seen slightly from above. Bottom row: a small golden harp with a few strings and a little heart on top; a round tambourine with a cream skin, a pale blue frame and golden jingles; an open wooden music box, pastel pink with gold trim, with a tiny golden crown on the lid. No faces. No hands. No text. No ground, no shadows. Flat solid pure blue #0000FF background. Landscape format.

## 2. ココ（`conductor`）
> Create an image. In exactly the same art style, draw a sheet of three separate pictures side by side with wide gaps, all of exactly the same cartoon girl as in the attached picture, same face, same long light brown hair, but now she leads a marching band: a tall white band hat with a small golden crown on the front and a little pink feather, a pastel pink band jacket with golden buttons and trim, a pale blue skirt, white boots. Full body, standing, front view, smiling, always the same size. Left: she holds a short white conductor's baton with a golden star tip high up in one hand. Middle: the same pose, but the baton is lowered to her side. Right: closed happy eyes, both arms up in joy, baton in one hand. No text. No ground, no shadows. Flat solid pure blue #0000FF background. Landscape format.

## 3. 町（`town`）
> Create an image. In the same art style but with pale soft pastel colors and low contrast, draw a wide background for a phone game in landscape format 16:9, without any characters, animals or text: a fairy-tale town street on a sunny day, seen straight from the front. The upper 45 percent shows a light blue sky with a few soft clouds and a row of small pastel houses in pink, cream and pale blue with a few round trees, all standing on the same straight horizontal line. The lower 55 percent is one wide, completely empty road of smooth pale cream paving, running straight across the whole picture from left to right.

## 4. 海辺（`seaside`）
> Create an image. Exactly the same composition, style and format as the last picture, with the ground at exactly the same height, but at the seaside: the upper part shows a light blue sky with soft clouds, a calm pale turquoise sea, a small white lighthouse, two little sailing boats and a few palm trees, and the lower part is one wide, completely empty beach promenade of smooth pale sand running straight across the whole picture. No characters, no animals, no text.

## 5. 夜のお城（`castle`）
> Create an image. Exactly the same composition, style and format, with the ground at exactly the same height, but replace the castle: it must not resemble any real or famous castle. Draw a low, wide, cozy storybook castle like a toy, cream-white walls, three short round towers with rounded mint-green dome roofs like cupcakes, each with a small pink flag, big warm lit round windows, and a wide arched wooden door. Soft lavender and indigo evening sky with small stars and a crescent moon, low round hedges with small lanterns, wide empty courtyard of smooth pale lavender paving. Dreamy and gentle, not dark. No characters, no animals, no text.

はじめに「青い屋根のピンクのお城」と頼んだときは、実在のテーマパークの城に似たので、使わずに上の指示で描き直した。

## ほかの絵
動物とボタンの絵は、スープやさんの絵（`soup/public/images/`）の写し。
