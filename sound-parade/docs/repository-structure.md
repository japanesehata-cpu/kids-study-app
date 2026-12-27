# リポジトリ構造

前提：[architecture.md](./architecture.md)。本書は `sound-parade/` の中だけに適用する。

## 1. ディレクトリツリー
```
sound-parade/                    # おとの パレード
├── docs/                        # 永続的ドキュメント（本書を含む6種）
├── index.html                   # アプリの入口
├── vite.config.ts               # sound-parade/ 専用のビルドと PWA の設定
├── tsconfig.json                # sound-parade/ 専用の TypeScript の設定
├── public/icon.png              # ホーム画面のアイコン
├── public/images/               # ココ、動物、楽器、場所、ボタンの画像
├── public/sounds/               # 楽器の音と、その出どころ
├── art/                         # Gemini からダウンロードした元の画像
├── scripts/                     # 画像の指示文、画像と音を仕上げる道具
└── src/
    ├── main.tsx                 # 起動処理
    ├── app/                     # 入れ物：はじめの画面、画面の切替、エラー時の画面、更新
    ├── rules/                   # 動物と楽器、楽譜、回の作成、難しさ、仲間の増え方
    ├── state/                   # 遊びの進行と、保存する形
    ├── view/                    # 考える回、じぶんの パレード、オルゴールの たな、案内、楽器を鳴らす処理
    └── lib/                     # 音の出口、BGM、保存、設定、画面の固定、共通のボタン、色
```

## 2. 各ディレクトリの責務
| パス | 置くもの | 置かないもの |
|---|---|---|
| `docs/` | 6種の永続的ドキュメント | 作業メモ、進捗 |
| `public/images/` | 加工を終えた画像（WebP） | 加工前の画像 |
| `public/sounds/` | 仕上げた楽器の音（WAV）と、その出どころ | 使わない音、元の録音（大きいため。`scripts/prepare_sounds.py` が取りに行く） |
| `art/` | Gemini からダウンロードしたままの画像。ファイル名は `scripts/picture-prompts.md` の見出しの名前にする | 仕上げた画像、使わない画像 |
| `scripts/` | 素材を作るときだけ使う道具 | アプリが実行時に使うもの |
| `src/rules/` | 純粋な関数、型、数値の表 | React、ブラウザの API、音を鳴らす処理、保存、時刻 |
| `src/state/` | 次の状態を作る処理、保存データの読み書きと検査 | 画面の部品 |
| `src/view/` | 画面、絵、楽器を鳴らす処理、効果音 | 合っているかの判定、和音の決まり |
| `src/lib/` | ブラウザの機能を包む処理、共通の部品 | 遊びの内容に関わるもの |

## 3. 配置ルール
- 難しさ、回の並び、仲間の順、音の高さと拍の数値は `rules/` にまとめ、画面のコードに散らさない。
- テストは、対象と同じ階層の `__tests__/` に置く。
- 依存の方向は `app → view → state → rules` と、`app・view・state → lib`。逆向きには参照しない。`rules/` はどこにも依存しない。
- ほかのアプリのフォルダーは参照しない。絵やコードを使うときは、写して持つ。

## 4. 命名規則
| 対象 | 規則 | 例 |
|---|---|---|
| React の部品 | パスカルケース `.tsx`。画面は末尾を `Screen` | `ShelfScreen.tsx` |
| ロジック・データ | キャメルケース `.ts` | `score.ts` |
| テスト | 対象と同じ名前に `.test` | `score.test.ts` |
| 画像 | `<種類>-<名前>.webp` | `instrument-drum.webp`、`place-town.webp` |
| 音 | `<楽器>-<MIDI の音の番号>.wav`。高さのない楽器は `<楽器>-<low・mid・high>.wav` | `marimba-60.wav`、`drum-low.wav` |
| localStorage のキー | `sound-parade:<内容>:v<版>` | `sound-parade:save:v1` |

## 5. `sound-parade/` の外にあるもの
依存パッケージ、リント、テスト、全体のビルド、公開の設定は、全アプリで共用してルートに置く（[README](../../README.md#構成)）。
