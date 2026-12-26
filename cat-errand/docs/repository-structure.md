# リポジトリ構造

前提：[architecture.md](./architecture.md)。本書は `cat-errand/` の中だけに適用する。

## 1. ディレクトリツリー
```
cat-errand/                      # こねこの おつかい まほう
├── docs/                        # 永続的ドキュメント（本書を含む6種）
├── index.html                   # アプリの入口
├── vite.config.ts               # cat-errand/ 専用のビルドと PWA の設定
├── tsconfig.json                # cat-errand/ 専用の TypeScript の設定
├── public/icon.png              # ホーム画面のアイコン
├── public/images/               # こねこ、小物、届け物、家、背景、おともだち、ボタンの画像
├── public/voice/                # 「いち」〜「よん」の声と、クレジット
├── art/                         # Gemini からダウンロードした元の画像
├── scripts/                     # 画像の指示文、画像の加工
└── src/
    ├── main.tsx                 # 起動処理
    ├── app/                     # 入れ物：はじめの画面、画面の切替、エラー時の画面、更新
    ├── rules/                   # カード、野原、回の作成、助け、難しさ、町
    ├── state/                   # 遊びの進行と、保存する形
    ├── view/                    # おつかい、ひかりの まち、歩く演出、助け、声、効果音
    └── lib/                     # 音の合成、保存、設定、画面の固定、共通のボタン、色
```

## 2. 各ディレクトリの責務
| パス | 置くもの | 置かないもの |
|---|---|---|
| `docs/` | 6種の永続的ドキュメント | 作業メモ、進捗 |
| `public/images/` | 加工を終えた画像（WebP） | 加工前の画像 |
| `public/voice/` | 数の声と、その出どころ | 使わない言葉の声 |
| `art/` | Gemini からダウンロードしたままの画像。ファイル名は `scripts/picture-prompts.md` の見出しの名前にする | 仕上げた画像、使わない画像 |
| `scripts/` | 素材を作るときだけ使う道具 | アプリが実行時に使うもの |
| `src/rules/` | 純粋な関数、型、数値の表 | React、ブラウザの API、音、保存、時刻 |
| `src/state/` | 次の状態を作る処理、保存データの読み書きと検査 | 画面の部品 |
| `src/view/` | 画面、絵、効果音、声 | 着くかどうかなどの判定 |
| `src/lib/` | ブラウザの機能を包む処理、共通の部品 | 遊びの内容に関わるもの |

## 3. 配置ルール
- 数値の調整（マスの大きさ、カードの枚数、着く割合、町に増えるものなど）は `rules/` にまとめ、画面のコードに散らさない。
- テストは、対象と同じ階層の `__tests__/` に置く。
- 依存の方向は `app → view → state → rules` と、`app・view・state → lib`。逆向きには参照しない。`rules/` はどこにも依存しない。
- `cat-errand/` とほかのアプリのフォルダーは互いに参照しない。

## 4. 命名規則
| 対象 | 規則 | 例 |
|---|---|---|
| React の部品 | パスカルケース `.tsx`。画面は末尾を `Screen` | `ErrandScreen.tsx` |
| ロジック・データ | キャメルケース `.ts` | `walk.ts` |
| テスト | 対象と同じ名前に `.test` | `walk.test.ts` |
| 画像 | `<種類>-<名前>.webp` | `cat-hop.webp`、`house-pink.webp`、`gift-carrot.webp` |
| 声 | 数字 | `3.wav` |
| localStorage のキー | `cat-errand:<内容>:v<版>` | `cat-errand:save:v1` |

## 5. `cat-errand/` の外にあるもの
依存パッケージ、リント、テスト、全体のビルド、公開の設定は、全アプリで共用してルートに置く（[README](../../README.md#構成)）。
