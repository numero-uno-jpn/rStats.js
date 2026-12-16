# 1.46.0 (c)・(d) 仕様側の作業報告

## 区切り A — 仕組み (2026-12-16)

- 回答した check: なし (初回 push)。
- 語彙: `data-role` と `data-scale` を共通 semantic type に追加。欄の `dataRole` / `acceptedScales`、formula overload の `columnRoles`、data 由来 map key の `role`、condition の `preflight` / `preflightUnsupported` を schema に追加。
- 仕組み: `apply-overlays.mjs` は role / preflight overlays を契約へ写し、condition は `index` と完全一致する `when` の両方で照合。schema / cross-reference の bootstrap 検査を追加。build-ui-metadata は semantic role / scales / columnRoles / preflight conditions を伝播。
- DSL: `lib/preflight-expr.mjs` に限定構文の parser / evaluator、`verify-preflight.mjs` に trigger・base-call 照合のレポート枠を追加。A の時点では式の verified 化は行わない。
- 代表 overlay: tTest / coxph / glm の formula 列 role と levels map key role。欄への付与数 0 (columnRoles 7、mapKey role 3)、未判定欄は全件レビュー前のため未集計。判定式 0、unsupported 0。
- Choice: Q1 — 初版の selector は formula-side / formula-term-column / 許可 call の位置引数に限定。複合式・変換式は未分類とする (推奨)。汎用 formula parser は誤った列割当てを生むため採用しない。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、契約・TSDoc の記述だけを根拠にした。関数本体・ソース抜粋は参照していない。
