# 声の指示文

案内キャラクターの自己紹介は、[ElevenLabs](https://elevenlabs.io/) の無料枠で作った。Web 版の Text to Speech で、声はライブラリのもの、モデルは Eleven v4（Stability と Similarity は初期値）。ライブラリの声は、自作の声の保存枠（無料枠は3つ）を使わずに選べる。1回の生成で2通りできるので、耳で聞いてよいほうを使う。

音声は手を加えずに `voice/self-intro-<名前>.mp3` に置き、`build-self-intros.py` で仕上げる。

せりふは `src/i18n/dictionary.ts` の `intro〇〇` と同じ言葉にする。読み間違いを防ぐため、入力するときだけ漢字とカタカナをまぜる。

| 名前 | キャラクター | 声 | 入力文 |
|---|---|---|---|
| `momo` | もも | Kano - Cute & Anime | `[cheerful] わたし、モモ！ 数えるの、大好き！ いっしょに足し算、がんばろうね。いつも応援してるよ！` |
| `sora` | そら | Leica - Cute | `[gentle] ぼく、ソラ。のんびり屋さんだけど、計算は得意なんだ。いつも応援してるよ。` |
| `hana` | はな | Kurumin - Cute Japanese Anime | `[excited] わたし、ハナ！ 英語の魔法使いなの！ 英単語、いっぱい覚えようね。大好き！` |
| `koko` | ここ | Haruno - Calm & Low | `[warm] ぼくは、ココ。考えるのが得意な、ふくろうだよ。いっしょになぞなぞ解くの、楽しみにしてる！` |
| `yui` | ゆい | Shimarun - Gentle, Warm Japanese Female | `[warm] わたし、ユイ。文字を書くのが大好き。いっしょに、ひらがな読めるようになろうね！` |
| `toki` | とき | Sameno - inviting, Clear and Steady | `[cheerful] ぼくは、トキ。時計を読むのが得意なんだ。時間が読めるように、いっしょにがんばろうね！` |
| `mitsu` | みつ | Nagi - Playful Japanese Anime Heroine | `[playful] わたし、ミツ！ 小さな違いを見つけるのが得意！ いっしょに探すの、楽しみにしてる！` |
| `kazu` | かず | itsuki - Anime energetic voice | `[cheerful] ぼくは、カズ！ 数えるのが大好きな仲間だよ。いっしょに、いっぱい数えて遊ぼうね！` |
| `peko` | ぺこ（カタカナ） | Kanata - Bright & Expressive Japanese | `[excited] わたし、ペコ！ 世界中の言葉が大好きな、オウムだよ！ カタカナで、いろんな国の言葉を覚えようね！` |
| `money` | ぺこ（おかね） | Kanata - Bright & Expressive Japanese | `[excited] わたし、ペコ！ お買い物ごっこが大好きな、オウムだよ！ お金を数えて、いっしょにお買い物しようね！` |
| `aru` | アル（アルファベット） | Kuon - Cheerful, Clear and Steady | `[playful] ぼくは、アル！ アルファベットのブロック遊びが大好きな、アルパカだよ！ 大文字と小文字、いっしょに覚えようね！` |
| `kanji` | アル（かんじ） | Kuon - Cheerful, Clear and Steady | `[playful] ぼくは、アル！ 漢字の成り立ちを調べるのが大好きな、アルパカだよ！ いっしょに、漢字を読めるようになろうね！` |

ずけいの「かく」は公開していないため、まだ作っていない。
