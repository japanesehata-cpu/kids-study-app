# 声の指示文

[ElevenLabs](https://elevenlabs.io/) の無料枠で作った。声は Voice Design（v4）で言葉から作り、せりふは Text to Speech（Eleven v4、Stability と Similarity は初期値）で作る。1回の生成で2通りできるので、よいほうを使う。音声は手を加えずに `voice/` へ、下の見出しの名前で置く。

子どもの声を指定すると、安全基準で止められる。言い換えて通そうとせず、大人の声とキャラクターの声で作る。

## 声
**ココ（Koko）**
> A Japanese woman in her late twenties, the singing presenter of a TV programme for families. Native Japanese, standard Tokyo accent. Bright, clear, warm and smiling voice, gentle and playful, with a musical, sing-song way of calling out and long drawn-out vowels. Perfect audio quality.

**隠れている子（Forest A が低め、Forest B が高め）**：同じ指示文でできた3つから、2つを選んだ。
> A tiny forest squirrel character in an animated film, voiced by an adult Japanese voice actress. Native Japanese. High, light, soft and adorable voice, shy but happy, with a musical, sing-song way of calling back from far away and long drawn-out vowels. Perfect audio quality.

## せりふ
言葉の間には `…… [long pause]` をはさむ。`prepare_voices.py` は、この間で切り分ける。

| 名前 | 声 | せりふ |
|---|---|---|
| `koko-sung` | ココ | `[sings] もーーーいーーーかーーーい！` `[singsong] もーーー、いーーー、かーーーい？` `[sings] [calling out] もぉーーいぃーーかぁーーい！` `[playful] みーーつけた！` |
| `koko-calls-1`、`koko-calls-2` | ココ | `[singsong] もーーいーーかーーい？`×4 `[excited] みーーつけた！`×3 `[curious] だれかな？`×2 `[curious] だーれかな？` `[curious] どこかな？`×2 `[curious] どーこかな？` |
| `koko-animals` | ココ | `[cheerful] うさぎさん。` ひよこさん、くまさん、子猫さん、子犬さん、りすさん、ペンギンさん、ひつじさん、ライオンさん、ふくろうさん、ユニコーンさん、ドラゴンさん |
| `koko-specials` | ココ | `[cheerful] いちごの妖精さん。` 人魚姫さん、星の魔法使いさん、お花の妖精さん、お姫さま、バレリーナさん、お日さまの妖精さん、泡の妖精さん、天使さん、ぶどうの魔女さん、虹の女王さま、靴屋の小人さん |
| `forest-low`、`forest-high` | Forest A、Forest B | `[sings] もーーーいーーーよーーー！` `[singsong] もーーーいーーーよーーー！` `[playful] ばあー！` `[excited] ばあーっ！` `[laughs] ばあ！` |
| `koko-specials-2` | ココ | `koko-specials` と同じ生成の、もう1つのほう。「お日さまの妖精さん」だけに使う |
| `koko-found` | ココ | `[happily] 見ーつけた！ …… [sings] みーつけた！` |
| `koko-ask` | ココ | `誰かな？ …… どこかな？` |
| `forest-high-2` | Forest B | `[sings] もーいいよー！ …… もーいいよー！` |

## 高さの直し
ElevenLabs の声は、言葉の高低が正しくないことがある。言い方を変えても直らないものは、`prepare_voices.py` の `MELODIES` で高さだけを直す（`retune.py`）。

| 言葉 | 生成した声 | 直した高さ |
|---|---|---|
| みいつけた | 「みー」が上がり続け、「た」が下がる | 「みー」は高く平らに、「つけ」で下がり、「た」にかけてだんだん上がる |
| だれかな | 「れ」が高い | 「だ」が高く、あとは低い。終わりは少し上がる |
| どこかな | 「こ」が高い | 「ど」が高く、あとは低い。終わりは少し上がる |

「もういいかい」は、`[singsong]` だと話し言葉に近く、`[sings]` のほうが音を平らに長く伸ばした節になった。
