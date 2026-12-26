# リポジトリ構造

前提：[architecture.md](./architecture.md)。本書は `hide-and-seek/` の中だけに適用する。

## 1. ディレクトリツリー
```
kids-study-app/
└── hide-and-seek/               # もりの かくれんぼ
    ├── docs/                    # 永続的ドキュメント（本書を含む6種）
    ├── index.html               # アプリの入口
    ├── vite.config.ts           # hide-and-seek/ 専用のビルドと PWA の設定
    ├── tsconfig.json            # hide-and-seek/ 専用の TypeScript の設定
    ├── public/icon.png          # ホーム画面のアイコン
    ├── public/images/           # ココ、おともだち、隠れる物、森、食べ物、ボタンの画像
    ├── public/voice/            # 呼び声と名前の声、クレジット
    ├── art/                     # Gemini からダウンロードした元の画像
    ├── voice/                   # ElevenLabs からダウンロードした元の音声
    ├── scripts/                 # 絵と声の指示文と、絵と声を仕上げる道具
    └── src/
        ├── main.tsx             # 起動処理
        ├── app/                 # 入れ物：はじめの画面、画面の切替、エラー時の画面、更新
        ├── rules/               # おともだち、回の作成、難しさ
        ├── state/               # 遊びの進行と、保存する形
        ├── view/                # かくれんぼ、ばあ！の時間、ひろば、案内、効果音、声
        └── lib/                 # 音の合成、保存、設定、画面の固定、共通のボタン、色
```

## 2. 各ディレクトリの責務
| パス | 置くもの | 置かないもの |
|---|---|---|
| `docs/` | 6種の永続的ドキュメント | 作業メモ、進捗 |
| `public/images/` | 加工を終えた画像（WebP） | 加工前の画像 |
| `public/voice/` | 声（m4a）と、その出どころ | 使わない言葉の声 |
| `art/` | Gemini からダウンロードしたままの画像。ファイル名は `scripts/picture-prompts.md` の見出しの名前にする | 仕上げた画像 |
| `voice/` | ElevenLabs からダウンロードしたままの音声。ファイル名は `scripts/voice-prompts.md` の見出しの名前にする | 仕上げた声 |
| `scripts/` | 素材を作るときだけ使う道具 | アプリが実行時に使うもの |
| `src/app/` | アプリの入れ物 | 遊びのルールや画面 |
| `src/rules/` | 純粋な関数、型、数値の表 | React、ブラウザの API、音、保存、時刻 |
| `src/state/` | 答えを受けて次の状態を作る処理、保存データの読み書きと検査 | 画面の部品 |
| `src/view/` | 画面、絵、効果音、声、隠し方の寸法 | 当たりかどうかの判定 |
| `src/lib/` | ブラウザの機能を包む処理、共通の部品 | 遊びの内容に関わるもの |

## 3. 配置ルール
- 難しさや回の並びの数値は `rules/` に、絵の寸法は `view/hiding.ts` にまとめ、ほかに散らさない。
- テストは、対象と同じ階層の `__tests__/` に置く。
- 依存の方向は `app → view → state → rules` と、`app・view・state → lib`。逆向きには参照しない。`rules/` はどこにも依存しない。
- ほかのアプリのフォルダーは参照しない。絵やコードを使うときは、写して持つ。

## 4. 命名規則
| 対象 | 規則 | 例 |
|---|---|---|
| React の部品 | パスカルケース `.tsx`。画面は末尾を `Screen` | `SeekScreen.tsx` |
| ロジック・データ | キャメルケース `.ts` | `rounds.ts` |
| テスト | 対象と同じ名前に `.test` | `rounds.test.ts` |
| localStorage のキー | `hide-and-seek:<内容>:v<版>` | `hide-and-seek:save:v1` |

## 5. `hide-and-seek/` の外にあるもの
依存パッケージ、リント、テスト、全体のビルド、公開の設定は、全アプリで共用してルートに置く（[README](../../README.md#構成)）。
