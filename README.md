# kids-study-app

子ども向けのアプリ集です。1つのフォルダーが1つの独立したアプリ（PWA）で、それぞれ専用のアイコンでスマートフォンのホーム画面に追加できます。

## アプリの一覧
| アプリ | フォルダー | 内容 | 本番 | 仕様 |
|---|---|---|---|---|
| まなびフレンズ | `manabi-friends/` | キャラクターと遊びながら学ぶ学習アプリ | https://japanesehata-cpu.github.io/kids-study-app/ | [docs](manabi-friends/docs/product-requirements.md) |
| おとぎパズル | `otogi-puzzle/` | 妖精・プリンセス・動物のパズルゲーム | https://japanesehata-cpu.github.io/kids-study-app/otogi-puzzle/ | [docs](otogi-puzzle/docs/product-requirements.md) |
| まほうの スープやさん | `soup/` | 小さな子ども向けの、材料をまぜて遊ぶゲーム | https://japanesehata-cpu.github.io/kids-study-app/soup/ | [docs](soup/docs/product-requirements.md) |
| プリンセスの おちゃかい | `tea-party/` | 小さな子ども向けの、ほしい数だけおやつを運ぶゲーム | https://japanesehata-cpu.github.io/kids-study-app/tea-party/ | [docs](tea-party/docs/product-requirements.md) |
| もじもじ どうぶつえん | `letter-zoo/` | 文字をつないで、隠れている動物を日本語と英語で見つけるゲーム | https://japanesehata-cpu.github.io/kids-study-app/letter-zoo/ | [docs](letter-zoo/docs/product-requirements.md) |
| にじの みちづくり | `rainbow-path/` | 虹の道をつないで、ユニコーンをお城まで走らせるパズル | https://japanesehata-cpu.github.io/kids-study-app/rainbow-path/ | [docs](rainbow-path/docs/product-requirements.md) |
| もりの かくれんぼ | `hide-and-seek/` | 小さな子ども向けの、耳やしっぽから隠れている子を当てるゲーム | https://japanesehata-cpu.github.io/kids-study-app/hide-and-seek/ | [docs](hide-and-seek/docs/product-requirements.md) |
| こねこの おつかい まほう | `cat-errand/` | 小さな子ども向けの、カードを並べてこねこを歩かせるゲーム | https://japanesehata-cpu.github.io/kids-study-app/cat-errand/ | [docs](cat-errand/docs/product-requirements.md) |
| おとの パレード | `sound-parade/` | 小さな子ども向けの、音の回数のきまりを見つけて、自分のきまりで行進するゲーム | https://japanesehata-cpu.github.io/kids-study-app/sound-parade/ | [docs](sound-parade/docs/product-requirements.md) |
| おうちへ かえろう | `going-home/` | 小さな子ども向けの、道具の使い道を考えて、子ねこをおうちまで帰すゲーム | https://japanesehata-cpu.github.io/kids-study-app/going-home/ | [docs](going-home/docs/product-requirements.md) |
| プリンセスの いろまぜドレス | `color-dress/` | 小さな子ども向けの、しずくを分けて色を混ぜ、ドレスを見本どおりに染めるゲーム | https://japanesehata-cpu.github.io/kids-study-app/color-dress/ | [docs](color-dress/docs/product-requirements.md) |

各アプリの仕様・設計は、そのフォルダーの `docs/` の6ファイルが正です。実装より先にこちらを読んでください。

## 構成
```
kids-study-app/
├── manabi-friends/        # アプリ（コード・画像・仕様書・素材を作る道具を、すべてこの中に置く）
├── otogi-puzzle/          # アプリ
├── soup/                  # アプリ
├── tea-party/             # アプリ
├── letter-zoo/            # アプリ
├── rainbow-path/          # アプリ
├── hide-and-seek/         # アプリ
├── cat-errand/            # アプリ
├── sound-parade/          # アプリ
├── going-home/            # アプリ
├── color-dress/           # アプリ
├── scripts/build.mjs      # 全アプリのビルド
├── package.json           # 依存パッケージと npm スクリプト（全アプリ共用）
├── vitest.config.ts       # テスト（全アプリ共用）
├── tsconfig.json、tsconfig.node.json  # 設定ファイル用の TypeScript の設定
├── .oxlintrc.json         # リント（全アプリ共用）
├── .env（Git に含めない）、.env.example  # 素材生成で使う API キー
└── .github/workflows/     # main への push で、全アプリをまとめて公開する
```

## 開発
```bash
npm install
npm run dev               # まなびフレンズ         http://localhost:5173/kids-study-app/
npm run dev:otogi-puzzle  # おとぎパズル           http://localhost:5174/kids-study-app/otogi-puzzle/
npm run dev:soup          # まほうの スープやさん  http://localhost:5176/kids-study-app/soup/
npm run dev:tea-party     # プリンセスの おちゃかい http://localhost:5177/kids-study-app/tea-party/
npm run dev:letter-zoo    # もじもじ どうぶつえん http://localhost:5178/kids-study-app/letter-zoo/
npm run dev:rainbow-path  # にじの みちづくり http://localhost:5179/kids-study-app/rainbow-path/
npm run dev:hide-and-seek # もりの かくれんぼ http://localhost:5180/kids-study-app/hide-and-seek/
npm run dev:cat-errand    # こねこの おつかい まほう http://localhost:5181/kids-study-app/cat-errand/
npm run dev:sound-parade  # おとの パレード http://localhost:5182/kids-study-app/sound-parade/
npm run dev:going-home    # おうちへ かえろう http://localhost:5183/kids-study-app/going-home/
npm run dev:color-dress   # いろまぜドレス http://localhost:5184/kids-study-app/color-dress/

# 全アプリをまとめて確かめる
npm run lint
npm test
npm run build
```

`main` に push すると、GitHub Actions が全アプリのリント・テスト・ビルドを行い、GitHub Pages にまとめて公開します。どれか1つでも失敗すると全部公開されませんが、公開済みの版はそのまま使えます。

## 同じサイトに置くための決まり
まなびフレンズだけがサイトの一番上（`/kids-study-app/`）にあり、ほかのアプリの URL はすべてその内側に入ります。学習記録とホーム画面のアイコンが使えなくなるため、まなびフレンズの URL は変えません。次の決まりで、アプリどうしが影響し合わないようにします。

- **まなびフレンズの Service Worker は、自分のページだけを受け持つ。** `manabi-friends/vite.config.ts` の `navigateFallbackAllowlist` で、`/kids-study-app/` そのものだけを対象にする。広げると、ほかのアプリを開いてもまなびフレンズが表示される。
- **`cleanupOutdatedCaches` は `false` のままにする。** `true` にすると、まなびフレンズを更新するたびに、ほかのアプリのオフライン用ファイルが消える。副作用として、Workbox がキャッシュの名前の付け方を変えたときに古いキャッシュが残るため、Workbox の版を大きく上げるときに確認する。
- **まなびフレンズを最初にビルドする。** 後にすると `dist/` の中のほかのアプリが消え、先にほかのアプリがあると、まなびフレンズがそのファイルまで保存してしまう。`scripts/build.mjs` がこの順番を守る。
- **保存領域は全アプリで共有される。** localStorage のキーとキャッシュの名前は、アプリごとに決めた文字で始め、ほかのアプリのものを読み書き・削除しない。使用中の文字：`manabi-friends:`、`puzzle-games:`（おとぎパズル）、`magic-soup:`（スープやさん）、`tea-party:`（おちゃかい）、`letter-zoo:`（どうぶつえん）、`rainbow-path:`（にじの みちづくり）、`hide-and-seek:`（かくれんぼ）、`cat-errand:`（おつかい まほう）、`sound-parade:`（おとの パレード）、`going-home:`（おうちへ かえろう）、`color-dress:`（いろまぜドレス）。記録が消えるため、アプリやフォルダーの名前を変えてもキーは変えない。
- **どのアプリにも「はじめから」を置く。** 遊びの記録を消して、初めて開いたときの状態に戻す。必ず確認してから消し、自分の記録のキーだけを消す。ゲームでは、はじめの画面（ホーム）に置く。まなびフレンズでは、子どもが学習記録を消せないよう、保護者用の「すすみぐあい」の画面に置く。
- **容量は合計1GBまで**（GitHub Pages の上限）。まなびフレンズが約860MBを使っている。画像や音声を大きく足す前に、`dist/` の合計を確認する。

まなびフレンズを使ったことのあるスマートフォンで新しいアプリを初めて開くときは、先にまなびフレンズを一度開いて更新しておきます。

## 画風の決まり
絵の画風は、全アプリで「まほうの スープやさん」のプリンセス「ココ」（`soup/public/images/princess.webp`）にそろえます。先に作られていたまなびフレンズと、本物らしい姿の動物を見せる「もじもじ どうぶつえん」（[画像の規則](letter-zoo/docs/development-guidelines.md#画像の規則)）は例外です。

- 線は、太さのそろった暖かいこげ茶。塗りは、やわらかいパステル色に影を1段だけつける。
- 顔は、白目の見える大きな茶色の瞳に、左上の白い光。頬はピンク。頭が大きく、体は小さい。
- 新しい絵は、ココと並べて拡大し、線・目・塗りがそろっているかを確かめてから使う。
- 絵を作る道具は、アプリごとに1つに決め、途中で混ぜない。作る絵が少ないアプリ（目安はおとぎパズルの十数枚）は Web 版の Gemini、多いアプリ（スープやさんなど）は開発用の Mac で動く画像生成モデルを使う。スープやさんの動物12種だけは例外で、姿に個性を出すために Web 版の Gemini で描き直した。

## アプリの足し方
1. ルートに、アプリ名のフォルダーを作る（英語のケバブケース。`games` のような総称は使わない）。フォルダー名がそのまま URL になる。
2. `<アプリ>/docs/` に6種のドキュメントを作り、承認を得る。
3. `soup/` を手本に、`index.html`・`vite.config.ts`・`tsconfig.json`・`src/`・`public/` を作る。`vite.config.ts` では、`base` とマニフェストの `id`・`start_url`・`scope` を `/kids-study-app/<フォルダー名>/`、`outDir` を `../dist/<フォルダー名>` にし、開発用のポートをほかのアプリと重ならない番号にする。
4. 上のアプリの一覧と、`package.json` の `dev:<フォルダー名>` に1行ずつ足す。

`vite.config.ts` のあるフォルダーは自動でアプリとして扱われ、型の検査・テスト・ビルド・公開の対象になります。ほかのアプリの設定を変える必要はありません。
