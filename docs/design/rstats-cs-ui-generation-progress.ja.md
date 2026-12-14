# rStats-CS 設定 UI 自動生成基盤 実装進捗記録

最終更新: 2026-12-14  
対象ブランチ: `docs/rstats-common-spec-plan`  
基準計画: [rStats.js 設定 UI 自動生成基盤 完成計画書](./rstats-cs-ui-generation-completion-plan.ja.md)

## 目的の再確認

本作業の目的は、rStats.js 利用者が統計アプリを作る際に、関数ごとの引数・オプション設定 UI を一つずつ手作業で実装しなくてもよいようにすることである。TypeScript 定義など既存資産から機械的に抽出できる情報を再利用し、意味情報・UI 表示情報の不足分だけを補完する。

923 個の関数について手作業で統計契約を記述することは目的ではない。統計計算は既存の rStats.js 関数に委譲する。

## 実装記録

### Stage 0 — 現状資産の確認

状態: **静的確認完了**

確認した資産:

- package exports と 18 個の型宣言 entry point
- TypeScript Compiler API を用いた既存の公開 API inventory builder
- 公開関数の overload / parameter 抽出
- function contract schema と既存の `interface.controls`
- catalog、common types、既存 coverage レポート

確認したこと:

- 既存 inventory builder は、公開 API の export、overload、引数名、順序、optional、型文字列、戻り値型を既に抽出している。
- 一方、引数型の object property を UI 向けに再帰展開した構造、property の説明、literal union の選択肢、静的に確定できる default value は十分に出力していなかった。
- 既存 contract には UI control のヒントがあるが、対象関数は一部に限られ、全関数の UI 定義を手書きする運用は適切でない。

### Stage 1 — TypeScript UI 情報の抽出拡張

状態: **実装済み・CI で初期不具合を検出し修正済み、再検証待ち**

変更:

- `scripts/rstats-cs/build-api-inventory.mjs`
  - 引数型を再帰的な構造として抽出。
  - object property の名前、型、optional、readonly、説明を抽出。
  - union / intersection / tuple / array / nested object を構造化。
  - literal union の候補値を抽出。
  - parameter / property の default initializer は、文字列・数値・boolean・null・配列・object 等の安全に評価できる静的リテラルに限って抽出。
  - parameter と property の TSDoc 説明を抽出。
  - 統計的意味や UI widget を推測しないことを出力上の制約として明記。

この抽出は既存 inventory を拡張するものであり、既存関数の実行時挙動は変更しない。

### Stage 2 — UI metadata manifest generator

状態: **初期実装済み・CI 実行結果待ち**

追加:

- `scripts/rstats-cs/build-ui-metadata.mjs`
- `spec/rstats-cs/schema/ui-api-metadata.schema.json`
- package script `npm run spec:ui-metadata`
- `.github/workflows/rstats-cs-ui-metadata.yml`

現時点の生成機能:

- 公開関数を implementation symbol 単位でまとめる。
- overload ごとに parameter 構造を出力する。
- 型構造に基づく汎用 widget 候補（数値入力、checkbox、文字列入力、配列入力、object editor、select 等）を付与する。
- 既存 function contract の argument/options 情報と UI control hints を再利用する。
- overload の contract 対応は引数数・名前・位置の一致で判定し、順番だけで誤対応させない。
- parameter と nested options の UI control を path 付きで生成する。
- TypeScript 由来の default と contract 由来の default を区別する。
- 重複 control path、重複 overload ID、parameter position の不整合を生成時に検出する。
- 生成 manifest を JSON Schema で検証する。

生成先は `spec/rstats-cs/generated/ui-api-metadata.json`。inventory と同様に、実際の repository execution によって生成・検証されるまでは生成物をコミット済みと扱わない。

## CI で検出した初期不具合

最初の UI metadata workflow は、TypeScript Compiler API のドキュメント取得 API の呼び出し先が誤っていたため失敗した。Symbol 側の `getDocumentationComment(checker)` を使用するよう修正した。修正後の commit に対する再実行結果はまだ取得できていないため、成功扱いにはしない。

## 未完了・未検証事項

1. 最新コミットに対する GitHub Actions の完了とログ確認。
2. 実際の全公開 API から生成された manifest の件数・不足情報・overload 対応率の確認。
3. UI metadata schema と generator の境界ケース修正。
4. UI metadata から Renderer が直接使える resolved UI definition を安定化。
5. 参照 Renderer と実際のフォーム描画。
6. Input Validator / Argument Builder と既存関数呼び出しの接続。
7. 分布・検定・回帰・記述統計の代表ケースで end-to-end 検証。
8. 公開 API 全体の UI 生成対象分類と不足 metadata の整理。
9. 利用者向け API / documentation / sample app の完成。

## 検証上の注意

- GitHub 上のファイル作成・更新は実施したが、ローカル checkout で npm コマンドを実行したとは主張しない。
- CI が成功しても、それは workflow 内で実行された inventory / validation / UI metadata generation の範囲に限る。
- widget 候補は型構造からの一般的な初期候補であり、統計的意味に基づく正しい入力方法を保証しない。
- UI control の自動生成可能性と、ユーザーに誤解を与えない統計的な入力設計は別々に評価する。
- default value は静的リテラルとして確実に抽出できた場合だけ採用し、関数内の動的 default を推測しない。

## 次の実装段階

まず最新 CI を確認して generator / schema の不整合を修正する。その後、生成結果を分析し、共通 Renderer が解釈できる resolved UI definition と参照 Renderer の実装へ進む。各段階で、関数固有の手書き分岐を増やさず、共通機構で表現できるかを優先して判断する。
