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
- Current catalog contains 50 function drafts. This is only a partial subset of the exported API.
- The generated inventory and exact gap counts have not yet been executed or reviewed.
