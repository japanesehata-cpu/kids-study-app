# リポジトリ構造

前提：[architecture.md](./architecture.md)。本書は `going-home/` の中だけに適用する。

## 1. ディレクトリツリー
```
going-home/                      # おうちへ かえろう
├── docs/                        # 永続的ドキュメント（本書を含む6種）
├── index.html                   # アプリの入口
├── vite.config.ts               # going-home/ 専用のビルドと PWA の設定
├── tsconfig.json                # going-home/ 専用の TypeScript の設定
├── public/icon.png              # ホーム画面のアイコン
├── public/images/               # 子ねこ、おともだち、道具、地面、背景、おうち、ボタンの画像
├── art/                         # Gemini からダウンロードした元の画像
├── scripts/                     # 画像の指示文と、画像を仕上げる道具
└── src/
    ├── main.tsx                 # 起動処理
    ├── app/                     # 入れ物：はじめの画面、画面の切替、エラー時の画面、更新
    ├── rules/                   # 道具のはたらき、場面の作成、難しさ、もらう順番
    ├── state/                   # 遊びの進行と、保存する形
    ├── view/                    # 帰り道、おうち、アルバム、景色、案内、効果音
    │   └── motion/              # 道具を使う動きの時間表
    └── lib/                     # 音の出口、BGM、保存、設定、画面の固定、共通のボタン、色
```

## 2. 各ディレクトリの責務
| パス | 置くもの | 置かないもの |
|---|---|---|
| `docs/` | 6種の永続的ドキュメント | 作業メモ、進捗 |
| `public/images/` | 加工を終えた画像（WebP） | 加工前の画像、使わない画像 |
| `art/` | Gemini からダウンロードしたままの画像。ファイル名は `scripts/picture-prompts.md` の見出しの名前にする | 仕上げた画像、使わない画像 |
| `scripts/` | 素材を作るときだけ使う道具 | アプリが実行時に使うもの |
| `src/rules/` | 純粋な関数、型、数値の表 | React、ブラウザの API、保存、時刻、動きの位置 |
| `src/state/` | 次の状態を作る処理、保存データの読み書きと検査 | 画面の部品 |
| `src/view/` | 画面、絵、効果音 | 使えるかどうかの判定 |
| `src/view/motion/` | 時間表を作る純粋な関数と、途中の位置の計算 | React、画面の要素への書き込み |
| `src/lib/` | ブラウザの機能を包む処理、共通の部品 | 遊びの内容に関わるもの |

## 3. 配置ルール
- 道具のはたらき、難しさ、もらう順番は `rules/` にまとめ、画面のコードに散らさない。
- テストは、対象と同じ階層の `__tests__/` に置く。
- 依存の方向は `app → view → state → rules` と、`app・view・state → lib`。逆向きには参照しない。`rules/` はどこにも依存しない。
- ほかのアプリのフォルダーは参照しない。絵やコードを使うときは、写して持つ。

## 4. 命名規則
| 対象 | 規則 | 例 |
|---|---|---|
| React の部品 | パスカルケース `.tsx`。画面は末尾を `Screen` | `AlbumScreen.tsx` |
| ロジック・データ | キャメルケース `.ts` | `rounds.ts` |
| テスト | 対象と同じ名前に `.test` | `rounds.test.ts` |
| 画像 | `<種類>-<名前>.webp`。1つしかないものは名前だけ | `tool-boat.webp`、`cat-walk.webp`、`water.webp` |
| localStorage のキー | `going-home:<内容>:v<版>` | `going-home:save:v1` |

## 5. `going-home/` の外にあるもの
依存パッケージ、リント、テスト、全体のビルド、公開の設定は、全アプリで共用してルートに置く（[README](../../README.md#構成)）。
