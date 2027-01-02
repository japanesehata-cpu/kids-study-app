# リポジトリ構造

前提：[architecture.md](./architecture.md)。本書は `otogi-puzzle/` の中だけに適用する。

## 1. ディレクトリツリー
```
kids-study-app/
├── manabi-friends/  soup/  …    # ほかのアプリ（本書の対象外）
└── otogi-puzzle/                # おとぎパズル（本アプリ）
    ├── docs/                    # 永続的ドキュメント（本書を含む6種）
    ├── index.html               # アプリの入口
    ├── vite.config.ts           # otogi-puzzle/ 専用のビルドと PWA の設定
    ├── tsconfig.json            # otogi-puzzle/ 専用の TypeScript の設定
    ├── scripts/                 # 開発者の Mac で動かす、画像の仕上げの処理
    ├── art/
    │   └── flower-garden/       # ダウンロードした元の画像（アプリには入らない）
    │       ├── coco/            # 今の画風（ココにそろえたもの）
    │       └── pastel-fairy/    # 最初の画風
    ├── public/
    │   ├── icon-lulu.png        # ホーム画面のアイコン
    │   └── images/
    │       └── flower-garden/   # ようせいの おはなばたけ の画像（ホームのキャラクターも含む）
    └── src/
        ├── main.tsx             # 起動処理
        ├── shell/               # 入れ物：ホーム、画面の切替、エラー時の画面、更新
        ├── shared/              # 共通部品：音、保存、スワイプ、ボタン、色
        └── flower-garden/       # ゲーム：ようせいの おはなばたけ
            ├── index.ts         # ゲームの入口（shell に渡す情報）
            ├── rules/           # 盤面の計算と、花畑ごとの設定
            ├── state/           # 遊びの進行と、保存する形
            └── view/            # 画面と演出
```

- 新しいゲームは、原則として本アプリの中ではなく、独立したアプリとしてルートに新しいフォルダーを作る（[README](../../README.md#アプリの足し方)）。本アプリの中に2つ目のゲームを足すのは、開発者がそう決めたときだけとし、`flower-garden/` と同じ形のフォルダーを `src/` に作る。
- 空のフォルダーは先に作らない。必要になったときに足す。

## 2. 各ディレクトリの責務
| パス | 責務 | 置くもの | 置かないもの |
|---|---|---|---|
| `docs/` | 本アプリの仕様 | 6種の永続的ドキュメント | 作業メモ、進捗 |
| `public/images/` | 実行時に使う画像 | 透明な背景に仕上げ、縮小した画像 | 元の画像、採用しなかった候補 |
| `art/<ゲーム>/<画風>/` | 元の画像の保管 | Gemini からダウンロードしたままの画像すべて。ファイル名はキャラクター名にする | 仕上げた画像、ほかのアプリの画像 |
| `scripts/` | 素材の準備 | 背景を透明にして縮小する処理（`prepare_image.py`）、庭の仲間に色を塗る処理（`compose_residents.py`）、ホーム画面のアイコンを作る処理（`make_icon.py`） | アプリの実行時に使うもの |
| `src/shell/` | アプリの入れ物 | ホーム、画面の切替、ゲームの一覧（`gameRegistry.ts`）、エラー時の画面、更新の反映 | 特定のゲームのルールや画面 |
| `src/shared/` | 入れ物とゲームの両方で使う部品 | 音の合成、localStorage の読み書き、スワイプの読み取り、乱数、共通のボタン、色の定義（`theme.css`） | 特定のゲームだけで使うもの |
| `src/<ゲーム>/rules/` | ゲームのルール | 純粋な関数、型、花畑ごとの数値の表 | React、ブラウザの API、音、保存、時刻 |
| `src/<ゲーム>/state/` | 進行と保存 | 操作を受けて次の状態を作る処理、保存データの読み書きと検査 | 画面の部品 |
| `src/<ゲーム>/view/` | 見た目と演出 | 画面、盤面、キャラクター、そのゲームの効果音 | 合体できるかなどの判定 |

## 3. 配置ルール
**新しいファイルをどこに置くか**
- 数値の調整（まほうの かず、出る妖精、完成までの花の数）→ そのゲームの `rules/`。1つの表にまとめ、画面のコードに数値を散らさない。
- キャラクターの絵 → 画像は `public/images/<ゲーム>/`、表示する部品は `view/`。画像がないときに使う、コードで描いた絵も `view/` に置く。
- 入れ物（`shell/`）でも必要になった部品 → そのときに `shared/` へ移す。ゲームでしか使わないうちは、ゲームの中に置く。
- テスト → 対象と同じ階層の `__tests__/`。

**依存の方向**
```mermaid
flowchart LR
  main --> shell
  shell --> game["各ゲームの index.ts"]
  game --> view --> state --> rules
  view --> rules
  shell --> shared
  view --> shared
  state --> shared
```
- 矢印と逆向きには参照しない。`rules/` はどこにも依存しない。
- shell がゲームを参照するのは、`index.ts` を通してだけにする。
- `otogi-puzzle/` とほかのアプリのフォルダーは互いに参照しない。

## 4. 命名規則
| 対象 | 規則 | 例 |
|---|---|---|
| ゲームのフォルダー | 英語のケバブケース | `flower-garden` |
| React の部品 | パスカルケース `.tsx`。画面は末尾を `Screen` | `Board.tsx`、`GardenScreen.tsx` |
| ロジック・データ | キャメルケース `.ts` | `move.ts`、`fields.ts` |
| テスト | 対象と同じ名前に `.test` | `move.test.ts` |
| キャラクターの画像 | `<キャラクター>.png`、差分は `<キャラクター>__<差分>.png` | `mogu.png`、`mogu__eat.png` |
| 元の画像 | `<キャラクター>.jpeg`。同じ画風で複数あるときは末尾に `-2` のように番号を付ける | `mogu.jpeg`、`mogu-2.jpeg` |
| localStorage のキー | `puzzle-games:<ゲーム>:v<版>`。全ゲーム共通の設定は `puzzle-games:settings:v<版>` | `puzzle-games:flower-garden:v1` |

## 5. `otogi-puzzle/` の外にあるもの
依存パッケージ、リント、テスト、全体のビルド、公開の設定は、全アプリで共用してルートに置く（[README](../../README.md#構成)）。本アプリのために変えるときは、ほかのアプリにも影響しないことを確かめる。
