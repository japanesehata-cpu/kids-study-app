# 絵の指示文

Web 版の Gemini に、スープやさんの絵（ココ、ユニコーン、お城、星、虹）を並べた見本を渡し、同じチャットの中で順に頼む。背景を消す絵は、純粋な緑の上に描いてもらう。できた絵は [`prepare_pictures.py`](./prepare_pictures.py) で切り分けて仕上げる。虹のかけらだけは [`draw_pieces.py`](./draw_pieces.py) で描く。

## 1. ユニコーン（`unicorns`）
> Using exactly the same art style as the attached picture (clean uniform cocoa-brown outlines, soft pastel cel shading with one gentle shadow tone, big brown eyes with visible whites and a white highlight at the upper left, pink cheeks), draw a sheet of eight separate pictures in a grid of 4 columns and 2 rows with wide gaps, each centered in its cell. All show a chubby baby unicorn as a real four-legged little horse, seen from the side, facing right, white body, golden horn, big head, short legs, exactly four legs. Top row, with a pastel pink mane and tail: 1) galloping with the front legs stretched forward and the hind legs stretched back; 2) galloping with all four legs gathered under the body; 3) standing still, neck lowered, looking down over an edge with curious wide eyes; 4) rearing up happily with an open smiling mouth. Bottom row: the same four poses, but with a pastel sky-blue mane and tail. No text. Flat solid pure green #00FF00 background. Landscape format.

## 2. お城と飾り（`things`）
> In exactly the same art style, draw a sheet of eight separate pictures in a grid of 4 columns and 2 rows with wide gaps, each centered in its cell. Top row: a small pink castle with three pale blue pointed roofs and flags and a big closed wooden double gate in the middle, front view; exactly the same castle with the gate wide open and warm yellow light inside; one fluffy white cloud with pale blue shadow; a clump of five pastel tulips with leaves. Bottom row: a bunch of three pastel balloons on strings; a star-shaped glowing yellow lamp on a short white post; a pastel pinwheel on a stick; a wide empty rounded wooden board in pale pink and white, like a toy tray. No faces. No text. Flat solid pure green #00FF00 background. Landscape format.

## 3. 空（`sky`）
> In the same art style but with very pale pastel colors and low contrast, draw a background for a phone game in portrait format 9:16, without any characters or text: an open sky from pale blue at the top to pale pink at the bottom, a few soft small clouds at the edges, the middle almost empty.

## 4〜8. 島（`island-flower`、`island-spring`、`island-fruit`、`island-sunset`、`island-star`）
> In the same art style with soft pastel colors, draw a background for a phone game in portrait format 9:16, without any characters or text: one big island floating in the sky on fluffy clouds, filling the width. The upper third is open sky. The middle and lower part is the wide, nearly flat and empty top of the island, where characters can stand later. 【島ごとの文】

- `island-flower`：It is a flower island: pale green meadow, pastel flowers only along the edges, a small arch of roses at the back.
- `island-spring`：It is a spring island: a small round pale blue pond and a little waterfall at the back, smooth sand and pale grass in front.
- `island-fruit`：It is a fruit island: small round trees with strawberries, grapes and apples at the back, pale yellow-green grass in front.
- `island-sunset`：It is a sunset island: an orange-pink sky with a big low sun, golden soft grass, a little white fence at the back.
- `island-star`：It is a night island: a soft lavender-blue starry sky with a crescent moon, pale lilac grass, small glowing star lamps at the back.
