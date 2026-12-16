# 1.46.0 (c)・(d) 仕様側の作業報告

## 区切り A — 仕組み (2026-12-16)

- 回答した check: なし (初回 push)。
- 語彙: `data-role` と `data-scale` を共通 semantic type に追加。欄の `dataRole` / `acceptedScales`、formula overload の `columnRoles`、data 由来 map key の `role`、condition の `preflight` / `preflightUnsupported` を schema に追加。
- 仕組み: `apply-overlays.mjs` は role / preflight overlays を契約へ写し、condition は `index` と完全一致する `when` の両方で照合。schema / cross-reference の bootstrap 検査を追加。build-ui-metadata は semantic role / scales / columnRoles / preflight conditions を伝播。
- DSL: `lib/preflight-expr.mjs` に限定構文の parser / evaluator、`verify-preflight.mjs` に trigger・base-call 照合のレポート枠を追加。A の時点では式の verified 化は行わない。
- 代表 overlay: tTest / coxph / glm の formula 列 role と levels map key role。欄への付与数 0 (columnRoles 7、mapKey role 5)、未判定欄は全件レビュー前のため未集計。判定式 0、unsupported 0。
- Choice: Q1 — 初版の selector は formula-side / formula-term-column / 許可 call の位置引数に限定。複合式・変換式は未分類とする (推奨)。汎用 formula parser は誤った列割当てを生むため採用しない。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、契約・TSDoc の記述だけを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り A — check-1 対応 (2026-12-16)

- 回答した check: **check-1**。指摘 4 点を反映。
- UI metadata schema: `$defs.columnRole.provenance` に `llm` / `human` / `verified` を追加し、出所を保持できるようにした。
- scaffold 順序: `apply-overlays.mjs` は overload の既存 `provenance` を最後に再配置し、写した直後の `scaffold --check` と鍵順を一致させる。
- 空 overlay: `verify-preflight.mjs` は preflight overlay directory がない場合を 0 件として扱う。
- 直接入力 role: coxph の配列 overload `sig-01` に `time` / `status` / `x` の dataRole・acceptedScales を根拠付きで追加。
- 判定例: coxph の重み非有限・confLevel 範囲外に pending 式を追加。start/stop の行単位比較は初版 DSL で表せないため `requires-computation` として明示。
- 自己試験: `test-preflight-expr.mjs` に許可式、拒否式、欠測による undecided の直接実行試験を追加。
- 件数 (今回の代表例): 直接 role 3 欄、columnRoles 既存 7、mapKey role 既存 5。preflight 式 2、unsupported 1。未判定の全体数は区切り A の対象外。
- 検査: JSON 形式と変更内容の組み立てを確認。Node 実行、`spec:validate`、`spec:ui-metadata`、`scaffold --check` はこの環境から実行していないため、check-1 の再検査結果は未確認。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入口指示書、設計書、当該 repo の契約・TSDoc・入力一覧のみを根拠にした。関数本体・ソース抜粋は参照していない。
