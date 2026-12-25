# リポジトリ構造

前提：[architecture.md](./architecture.md)。本書は `games/` の中だけに適用する。

## 1. ディレクトリツリー
```
kids-study-app/
├── docs/  src/  public/  …      # まなびフレンズ（本書の対象外）
└── games/                       # パズルゲーム集
    ├── docs/                    # 永続的ドキュメント（本書を含む6種）
    ├── index.html               # アプリの入口
    ├── vite.config.ts           # games/ 専用のビルドと PWA の設定
    ├── tsconfig.json            # games/ 専用の TypeScript の設定
    ├── scripts/                 # 開発者の Mac で動かす、画像の仕上げの処理
    ├── public/
    │   ├── icon.png             # ホーム画面のアイコン
    │   └── images/
    │       ├── shell/           # ホームで使う画像
    │       └── flower-garden/   # ようせいの おはなばたけ の画像
    └── src/
        ├── main.tsx             # 起動処理
        ├── shell/               # 入れ物：ホーム、画面の切替、ゲームの一覧
        ├── shared/              # 共通部品：音、保存、スワイプ、ボタン、色
        └── flower-garden/       # ゲーム1：ようせいの おはなばたけ
            ├── index.ts         # ゲームの入口（shell に渡す情報）
            ├── rules/           # 盤面の計算と、花畑ごとの設定
            ├── state/           # 遊びの進行と、保存する形
            └── view/            # 画面と演出
```

- ゲームを足すときは、`flower-garden/` と同じ形のフォルダーを `src/` に1つ作る（例：`rainbow-road/`）。
- 空のフォルダーは先に作らない。必要になったときに足す。

## 2. 各ディレクトリの責務
| パス | 責務 | 置くもの | 置かないもの |
|---|---|---|---|
| `docs/` | パズルゲーム集の仕様 | 6種の永続的ドキュメント | 作業メモ、進捗 |
| `public/images/` | 実行時に使う画像 | 透明な背景に仕上げ、縮小した画像 | 元の画像、採用しなかった候補 |
| `scripts/` | 素材の準備 | 背景を透明にして縮小する処理（`prepare_image.py`） | アプリの実行時に使うもの |
| `src/shell/` | アプリの入れ物 | ホーム、画面の切替、ゲームの一覧（`gameRegistry.ts`）、エラー時の画面、更新の反映 | 特定のゲームのルールや画面 |
| `src/shared/` | 複数のゲームで使う部品 | 音の合成、localStorage の読み書き、スワイプの読み取り、乱数、共通のボタン、色の定義（`theme.css`） | 特定のゲームだけで使うもの |
| `src/<ゲーム>/rules/` | ゲームのルール | 純粋な関数、型、花畑ごとの数値の表 | React、ブラウザの API、音、保存、時刻 |
| `src/<ゲーム>/state/` | 進行と保存 | 操作を受けて次の状態を作る処理、保存データの読み書きと検査 | 画面の部品 |
| `src/<ゲーム>/view/` | 見た目と演出 | 画面、盤面、キャラクター、そのゲームの効果音 | 合体できるかなどの判定 |

## 3. 配置ルール
**新しいファイルをどこに置くか**
- 数値の調整（まほうの かず、出る妖精、完成までの花の数）→ そのゲームの `rules/`。1つの表にまとめ、画面のコードに数値を散らさない。
- キャラクターの絵 → 画像は `public/images/<ゲーム>/`、表示する部品は `view/`。画像がないときに使う、コードで描いた絵も `view/` に置く。
- 2つ目のゲームでも必要になった部品 → そのときに `shared/` へ移す。1つのゲームでしか使わないうちは、そのゲームの中に置く。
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
- ゲームどうし、`games/` と `src/`（まなびフレンズ）は互いに参照しない。

## 4. 命名規則
| 対象 | 規則 | 例 |
|---|---|---|
| ゲームのフォルダー | 英語のケバブケース | `flower-garden` |
| React の部品 | パスカルケース `.tsx`。画面は末尾を `Screen` | `Board.tsx`、`GardenScreen.tsx` |
| ロジック・データ | キャメルケース `.ts` | `move.ts`、`fields.ts` |
| テスト | 対象と同じ名前に `.test` | `move.test.ts` |
| キャラクターの画像 | `<キャラクター>.png`、差分は `<キャラクター>__<差分>.png` | `mogu.png`、`mogu__eat.png` |
| localStorage のキー | `puzzle-games:<ゲーム>:v<版>`。全ゲーム共通の設定は `puzzle-games:settings:v<版>` | `puzzle-games:flower-garden:v1` |

## 5. `games/` の外で変更するファイル
パズルゲーム集のために変えてよい、`games/` の外のファイルは次だけとする。

| ファイル | 変更 |
|---|---|
| `vite.config.ts` | 同居のための2行（[architecture.md](./architecture.md#まなびフレンズと同居するための条件)） |
| `package.json` | `games/` を開発用に起動する `dev:games` を足し、`build` で2つのアプリを順にビルドする |
| `tsconfig.json`、`tsconfig.node.json` | `games/` を型の検査の対象に入れる |
| `docs/architecture.md`、`docs/repository-structure.md` | `games/` が同居することと、2行の設定の理由を書く。設定を変える前に更新する |
| `CLAUDE.md`、`README.md` | 「`games/` の中は `games/docs/` に従う」ことと、起動方法を書く |

- `npm run lint`・`npm test`・公開の設定（`deploy.yml`）は変えない。リントとテストは、今の設定のまま `games/` の中も対象になる。
