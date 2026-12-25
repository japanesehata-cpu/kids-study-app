# 絵の指示文

Web 版の Gemini に、`public/images/princess.webp`（ココ）を見本として渡し、同じチャットの中で順に頼む。背景を消す絵は、純粋な緑の上に描いてもらう。できた絵は [`prepare_pictures.py`](./prepare_pictures.py) で切り分けて仕上げる。

## 1. 指（`hands`）
> Using exactly the same art style as the attached girl (clean uniform cocoa-brown outlines, soft pastel cel shading with one gentle shadow tone), draw a sheet of five separate pictures of the same chubby child's hand with light peach skin and a short pink frilly sleeve cuff, upright, palm facing the viewer, in one horizontal row with wide gaps. From left to right: 1) only the index finger raised; 2) index and middle finger raised; 3) index, middle and ring finger raised; 4) four fingers raised with the thumb folded across the palm; 5) all five fingers spread. Simple rounded fingers clearly apart. No text, no numbers. Flat solid pure green #00FF00 background. Landscape format.

## 2. 物（`things`）
> In exactly the same art style, draw a sheet of eight separate pictures in a grid of 4 columns and 2 rows with wide gaps, each centered in its cell. Top row: a round translucent aqua-blue jelly dessert with little bubbles inside; a thick golden-yellow star-shaped cookie with pale yellow icing; one round scoop of pastel pink, yellow and blue striped ice cream in a short waffle cone; an empty round white plate with a pale pink scalloped rim, seen from slightly above. Bottom row: a golden hand bell with a pink handle and a small pink bow; a plump pink musical eighth note; the same note in pale gray with a diagonal bar across it; a tiny round sky-blue baby bird with a white belly and small orange beak, front view, with the same kind of eyes and cheeks as the girl. Apart from the bird, no faces. No text. Flat solid pure green #00FF00 background. Landscape format.

## 3. ケーキ（`cake`）
> In exactly the same art style, draw one very big round two-tier cake covered in plain smooth white whipped cream with a simple wavy cream border at the foot of each tier, on a low pink cake stand, front view from slightly above. The cake is empty: no fruit, no candles, no toppings, no pattern. Large and centered. No text. Flat solid pure green #00FF00 background. Square format.

## 4. 部屋（`room`）
> In the same art style but with very pale pastel colors and low contrast, draw a background for a phone game in portrait format 9:16, without any characters or text: a bright princess tea room with a pale pink wall, a white arched double door in the middle, a round window with light blue sky on each side, and a string of small pastel flags at the top. The lower 40 percent is the empty top of a big table with a plain pale pink tablecloth, completely empty.
