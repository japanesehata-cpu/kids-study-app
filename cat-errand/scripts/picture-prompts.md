# 絵の指示文

Web 版の Gemini に、スープやさんの絵（ココ、おともだち、にんじんなど）を並べた見本を渡し、同じチャットの中で、野原、こねこ、小物、家、夜の町の順に頼む。背景を消す絵は、その絵に使わない色（こねこは純粋な緑、小物と家は純粋な青）の上に描いてもらう。できた絵は [`prepare_pictures.py`](./prepare_pictures.py) で切り分けて仕上げる。

## 1. 野原（`meadow`）
> Create an image. In the same art style as the attached picture but with pale soft pastel colors and low contrast, draw a background for a phone game in portrait format 9:16, without any characters or text: a sunny spring meadow seen from above at an angle. The upper 12 percent shows soft round pale green hills, a bit of light blue sky and small pastel houses far away. The rest is one wide, nearly empty lawn of smooth pale green grass, with only a few tiny pastel flowers at the left and right edges.

## 2. こねこ（`kittens`）
> In exactly the same art style as the kitten in the attached picture, with clean brown outlines and big brown eyes, draw a sheet of eight separate pictures in a grid of 4 columns and 2 rows with wide gaps, each centered in its cell. All show the same cream and orange kitten, now a little magic apprentice with a pastel pink pointed witch hat with one yellow star and a short lavender cape, always the same size. Top row: standing, front view, smiling; hopping, front view, both feet off the ground; sitting and laughing, dripping wet, with a small lily pad on her hat; sitting dizzy but smiling, with three little yellow stars around her head. Bottom row: wobbling on one foot with arms spread wide and a surprised mouth; head tilted, one paw at her chin, wondering; riding a flying broom, side view, facing right, laughing; jumping for joy with closed happy eyes and both arms up. No text. No ground, no shadows. Flat solid pure green #00FF00 background. Landscape format.

「絵は作れない」と返ってきたときは、頭に `Create the image of my last message now:` を付けて送り直すとできた。

## 3. 小物（`things`）
> Create an image. In exactly the same art style, with clean brown outlines and soft pastel cel shading, draw a sheet of eight separate pictures in a grid of 4 columns and 2 rows with wide gaps, each centered in its cell. Top row: a small round pale blue pond seen from slightly above, with a soft sandy rim, two lily pads and one pink water lily; one plump smooth pale gray rock with a little moss; a pink closed envelope with a red heart seal; a magic wand with a yellow star on top. Bottom row: a tall white street lamp with a glowing yellow round lantern; a white flower pot full of pink and yellow flowers; a round red mailbox on a short post with a little heart on it; a small white two-tiered fountain with pale blue water. No faces. No text. No ground, no shadows. Flat solid pure blue #0000FF background. Landscape format.

## 4. 家（`houses`）
> Create an image. In exactly the same art style, with clean brown outlines, draw a sheet of eight separate cute little houses in a grid of 4 columns and 2 rows with wide gaps, front view, each as wide as tall, with a wooden door and big windows glowing warm yellow. Top row: a cottage with a round pink roof; a mushroom house with a red dotted cap; a cottage with a pale blue roof and a chimney; a tree-stump house with a leafy green roof. Bottom row: a strawberry house; a lavender house with a pointed roof with a star; an orange pumpkin house; a small pink castle with three pale blue roofs. No faces. No text. No ground, no shadows. Flat solid pure blue #0000FF background. Landscape format.

明かりのついていない家は、同じ絵を画面側で暗くして見せる。

## 5. 夜の町（`night`）
> Create an image. In the same art style and soft pastel colors as the meadow background, draw a background for a phone game in portrait format 9:16, without any characters, houses or text: a gentle fairy-tale evening. The upper 35 percent is a soft indigo and lavender sky with small stars and a crescent moon, and low round hills far away. The rest is one wide, nearly empty grassy ground in muted blue-green, with a pale winding path of cobblestones in the middle and a few tiny flowers at the left and right edges. Calm, dreamy, not dark.

## ほかの絵
おともだち、届け物、ボタンの絵は、スープやさんの絵（`soup/public/images/`）の写し。届け物の名前だけ、頭に `gift-` を付けた。`friend-coco` は、スープやさんの `princess` を、高さ536に縮めて、ほかのおともだちと同じ 460×575 の枠に、足が上から561の高さに来るように置いたもの。
