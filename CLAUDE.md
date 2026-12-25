# CLAUDE.md

## 永続的ドキュメント（北極星）
`docs/` の6ファイル（product-requirements / functional-design / architecture /
repository-structure / development-guidelines / glossary）がプロジェクトの最上位の拠り所。
- 実装前に関連するドキュメントを読み、それに従う。
- 6種が揃い承認されるまで実装に着手しない。
- ドキュメントと実装が食い違ったらドキュメントが正。仕様変更は先にドキュメントを更新する。
- `games/` は別のアプリ「おとぎパズル」（パズルゲーム集）。`games/` の中は `docs/` ではなく `games/docs/` の6ファイルに従う。
- `soup/` は別のアプリ「まほうの スープやさん」。`soup/` の中は `soup/docs/` の6ファイルに従う。
