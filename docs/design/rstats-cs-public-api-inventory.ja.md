# 公開 API inventory の実装メモ

対象 package version: `1.44.3`
対象 branch: `docs/rstats-common-spec-plan`

## 公開経路の基準

`package.json` の `exports` を公開経路の基準とする。`./package.json` は package metadata であり、統計 API の対象から除く。現行 package export map には root `.` と17個の subpath export がある。

| Subpath | 型宣言 | 実行時 entry |
|---|---|---|
| `.` | `dist/index.d.ts` | `dist/index.js` |
| `./distributions` | `dist/entries/distributions.d.ts` | `dist/entries/distributions.js` |
| `./tests` | `dist/entries/tests.d.ts` | `dist/entries/tests.js` |
| `./linalg` | `dist/entries/linalg.d.ts` | `dist/entries/linalg.js` |
| `./descriptive` | `dist/entries/descriptive.d.ts` | `dist/entries/descriptive.js` |
| `./numerics` | `dist/entries/numerics.d.ts` | `dist/entries/numerics.js` |
| `./special` | `dist/entries/special.d.ts` | `dist/entries/special.js` |
| `./mixed` | `dist/entries/mixed.d.ts` | `dist/entries/mixed.js` |
| `./regression` | `dist/entries/regression.d.ts` | `dist/entries/regression.js` |
| `./multivariate` | `dist/entries/multivariate.d.ts` | `dist/entries/multivariate.js` |
| `./timeseries` | `dist/entries/timeseries.d.ts` | `dist/entries/timeseries.js` |
| `./smoothing` | `dist/entries/smoothing.d.ts` | `dist/entries/smoothing.js` |
| `./causal` | `dist/entries/causal.d.ts` | `dist/entries/causal.js` |
| `./plot` | `dist/entries/plot.d.ts` | `dist/entries/plot.js` |
| `./emmeans` | `dist/entries/emmeans.d.ts` | `dist/entries/emmeans.js` |
| `./io` | `dist/entries/io.d.ts` | `dist/entries/io.js` |
| `./format` | `dist/entries/format.d.ts` | `dist/entries/format.js` |
| `./locales` | `dist/entries/locales.d.ts` | `dist/entries/locales.js` |

Root `src/index.ts` re-exports six areas (special, distributions, tests, linalg, descriptive, numerics). The remaining areas are intentionally reachable through their dedicated subpaths; root export membership must therefore not be used as a proxy for package-wide coverage.

## 実装

- `scripts/rstats-cs/build-api-inventory.mjs` reads every package export condition and resolves its TypeScript declaration entry point.
- TypeScript Compiler API extracts each entry point's exports, alias resolution, declaration locations, value/type classification, callable overload signatures, class constructors, and directly declared public class members.
- Inventory is written to `spec/rstats-cs/generated/public-api-inventory.json`.
- `scripts/rstats-cs/report-public-api-coverage.mjs` matches callable exports to contracts by exact implementation source + symbol, not by display name alone; it compares overload counts and separately lists non-function exports and orphan contracts.
- Reports are written to `spec/rstats-cs/generated/public-api-coverage.json`.
- Commands: `npm run spec:inventory` and `npm run spec:coverage`.

## Interpretation and limitations

- An export-path entry is counted separately for every subpath, even when the same symbol is re-exported through multiple paths.
- A function is marked `covered-shape` only when its implementation mapping and overload count agree. This is not a claim that arguments, option defaults, result fields, errors, warnings, or statistical semantics are fully covered.
- Non-function exports are inventoried as explicit work items. The current function-contract format does not yet provide complete contracts for public types, classes, enums, constants, or namespaces.
- Class inventory includes directly declared public members, not inherited members.
- The inventory is declaration-driven. Runtime export parity, conditional runtime resolution, and package consumer behavior require separate checks.
- TypeScript-rendered type strings are diagnostic fingerprints, not a language-neutral contract.
- Generated inventory files are intentionally not committed until produced and reviewed by an actual repository execution. This implementation session cannot execute repository commands in the remote GitHub checkout.

## 現時点の静的確認

- package version is `1.44.3`.
- There are 18 API entry points (root plus 17 subpaths), excluding `./package.json`.
- Every current entry point has a `types` target and a matching source entry path by the repository's build layout.
- Current catalog contains 88 function drafts (9 hypothesis tests, 60 distributions, 18 descriptive functions, 1 GLM). This is only a partial subset of the exported API.
- The recorded inventory workflow established 18 entry points, 3,265 export paths, 2,026 distinct resolved symbols, 1,500 callable function export paths, 923 distinct callable function symbols, and 1,103 distinct non-function type exports.
- The 88-contract catalog corresponds to 88 distinct function symbols; estimated remaining gaps are 835 distinct functions / 1,324 function export paths. The latest recorded complete validation run (49211851694) was for 86 contracts; the two later contracts (`ksTest`, `wilcoxTest`) have not been revalidated by that workflow.


## 型構造・参照依存の追加

最新 inventory では、exported type/interface ごとに次の情報も抽出する。

- TypeScript 上の型表示（診断用）
- union / intersection の構成要素
- array / tuple と型引数
- 公開 source に宣言された property 名、optional / readonly、property type
- index signature、call signature、construct signature
- function signature / other exported type から参照される exported type symbol

初回実行で確認した distinct type export 1,103件のうち、1,002件が function signature から参照され、2件が他の公開型からのみ参照され、99件は他の公開 API 型から参照されない standalone type export だった。この分類は依存関係の分類であり、仕様がすでに存在するという意味ではない。

この情報により、関数 contract の引数・戻り値・options record に統合できる型と、独立した型契約が必要なものを分けてレビューできる。


## 2026-12-14 状態更新

- 現行 catalog 88件の集計は `docs/design/rstats-cs-public-api-gap-analysis.ja.md` を正とする。
- inventory の公開 API 分母（3,265 export paths / 923 distinct functions 等）は記録済み workflow の artifact に基づく。88件追加後の coverage checker の再実行は未実施。
- 本更新は文書と既存記録の静的な突合のみであり、workflow・schema・Compiler API・Vitest は実行していない。
