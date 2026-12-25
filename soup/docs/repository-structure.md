# リポジトリ構造

前提：[architecture.md](./architecture.md)。本書は `soup/` の中だけに適用する。

## 1. ディレクトリツリー
```
kids-study-app/
├── docs/  src/  public/  …      # まなびフレンズ（本書の対象外）
├── games/                       # おとぎパズル（本書の対象外）
└── soup/                        # まほうの スープやさん
    ├── docs/                    # 永続的ドキュメント（本書を含む6種）
    ├── index.html               # アプリの入口
    ├── vite.config.ts           # soup/ 専用のビルドと PWA の設定
    ├── tsconfig.json            # soup/ 専用の TypeScript の設定
    ├── public/icon.png          # ホーム画面のアイコン
    └── src/
        ├── main.tsx             # 起動処理
        ├── app/                 # 入れ物：はじめの画面、画面の切替、エラー時の画面、更新
        ├── rules/               # 材料の表、姿の計算、おともだち、お願い
        ├── state/               # 遊びの進行と、保存する形
        ├── view/                # キッチン、おしろ、絵、案内、効果音
        └── lib/                 # 音の合成、保存、設定、画面の固定、共通のボタン、色
```

## 2. 各ディレクトリの責務
| パス | 置くもの | 置かないもの |
|---|---|---|
| `docs/` | 6種の永続的ドキュメント | 作業メモ、進捗 |
| `src/app/` | アプリの入れ物 | 遊びのルールや画面 |
| `src/rules/` | 純粋な関数、型、材料と数値の表 | React、ブラウザの API、音、保存、時刻 |
| `src/state/` | 操作を受けて次の状態を作る処理、保存データの読み書きと検査 | 画面の部品 |
| `src/view/` | 画面、絵、効果音 | お願いがかなったかなどの判定 |
| `src/lib/` | ブラウザの機能を包む処理、共通の部品 | 遊びの内容に関わるもの |

## 3. 配置ルール
- 数値の調整（材料が増える人数、お願いの段階など）は `rules/` にまとめ、画面のコードに散らさない。
- テストは、対象と同じ階層の `__tests__/` に置く。
- 依存の方向は `app → view → state → rules` と、`app・view・state → lib`。逆向きには参照しない。`rules/` はどこにも依存しない。
- `soup/`、`games/`、`src/`（まなびフレンズ）は互いに参照しない。

## 4. 命名規則
| 対象 | 規則 | 例 |
|---|---|---|
| React の部品 | パスカルケース `.tsx`。画面は末尾を `Screen` | `KitchenScreen.tsx` |
| ロジック・データ | キャメルケース `.ts` | `ingredients.ts` |
| テスト | 対象と同じ名前に `.test` | `look.test.ts` |
| localStorage のキー | `magic-soup:<内容>:v<版>` | `magic-soup:save:v1` |

## 5. `soup/` の外で変更するファイル
| ファイル | 変更 |
|---|---|
| `vite.config.ts` | `navigateFallbackDenylist` に `/kids-study-app/soup/` を足す |
| `package.json` | `dev:soup` を足し、`build` の最後で `soup/` をビルドする |
| `tsconfig.json`、`tsconfig.node.json` | `soup/` を型の検査の対象に入れる |
| `docs/architecture.md`、`docs/repository-structure.md`、`CLAUDE.md`、`README.md` | `soup/` が同居することと、起動方法を書く |
