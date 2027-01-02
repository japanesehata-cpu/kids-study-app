# リポジトリ構造

前提：[architecture.md](./architecture.md)。本書は `color-dress/` の中だけに適用する。

## 1. ディレクトリツリー
```
color-dress/                     # プリンセスの いろまぜドレス
├── docs/                        # 永続的ドキュメント（本書を含む6種）
├── index.html                   # アプリの入口
├── vite.config.ts               # color-dress/ 専用のビルドと PWA の設定
├── tsconfig.json                # color-dress/ 専用の TypeScript の設定
├── public/icon.png              # ホーム画面のアイコン
├── public/images/               # 着る人、所の形、びん、背景、ボタンの画像
├── art/                         # Gemini からダウンロードした元の画像
├── scripts/                     # 画像の指示文と、画像を仕上げる道具
└── src/
    ├── main.tsx                 # 起動処理
    ├── app/                     # 入れ物：はじめの画面、画面の切替、エラー時の画面、更新
    ├── rules/                   # 色の表、ドレスの作成、解き方の計算、難しさ、助け
    ├── state/                   # 遊びの進行と、保存する形
    ├── view/                    # 仕立て屋、ぶとうかい、ずかん、たな、案内、効果音
    └── lib/                     # 音の出口、BGM、保存、設定、画面の固定、共通のボタン、色
```

## 2. 各ディレクトリの責務
| パス | 置くもの | 置かないもの |
|---|---|---|
| `docs/` | 6種の永続的ドキュメント | 作業メモ、進捗 |
| `public/images/` | 加工を終えた画像（WebP） | 加工前の画像、使わない画像 |
| `art/` | Gemini からダウンロードしたままの画像。ファイル名は `scripts/picture-prompts.md` の見出しの名前にする | 仕上げた画像、使わない画像 |
| `scripts/` | 素材を作るときだけ使う道具 | アプリが実行時に使うもの |
| `src/rules/` | 純粋な関数、型、色と数値の表 | React、ブラウザの API、保存、時刻 |
| `src/state/` | 次の状態を作る処理、保存データの読み書きと検査 | 画面の部品 |
| `src/view/` | 画面、絵、効果音、所の位置 | できあがりかどうかの判定、色の決め方 |
| `src/lib/` | ブラウザの機能を包む処理、共通の部品 | 遊びの内容に関わるもの |

## 3. 配置ルール
- 色の表と難しさの条件は `rules/` にまとめ、画面のコードに散らさない。ドレスの31色は、CSS に書かない。
- テストは、対象と同じ階層の `__tests__/` に置く。
- 依存の方向は `app → view → state → rules` と、`app・view・state → lib`。逆向きには参照しない。`rules/` はどこにも依存しない。
- ほかのアプリのフォルダーは参照しない。絵やコードを使うときは、写して持つ。

## 4. 命名規則
| 対象 | 規則 | 例 |
|---|---|---|
| React の部品 | パスカルケース `.tsx`。画面は末尾を `Screen` | `ColorBookScreen.tsx` |
| ロジック・データ | キャメルケース `.ts` | `colors.ts` |
| テスト | 対象と同じ名前に `.test` | `colors.test.ts` |
| 画像 | `<種類>-<名前>.webp`。1つしかないものは名前だけ | `wearer-coco.webp`、`area-coco-skirt.webp`、`atelier.webp` |
| localStorage のキー | `color-dress:<内容>:v<版>` | `color-dress:save:v1` |

## 5. `color-dress/` の外にあるもの
依存パッケージ、リント、テスト、全体のビルド、公開の設定は、全アプリで共用してルートに置く（[README](../../README.md#構成)）。
