# rStats-CS UI adapter 対応の優先順位調査

- 調査日: 2026-12-14
- 対象ブランチ: `docs/rstats-common-spec-plan`
- 根拠: UI metadata workflow run `49308185694` の artifact
- artifact 対象 commit: `2baf69087f9cc160b754bdcc5f7f41b18fe44361`
- 対象: adapter-required controls 237 件
- 注意: この集計は今回の union widget 推定修正より前の manifest。最新 generator で再生成した数値ではない。再生成後に差分を確認する。

## 1. 全体

| UI role | adapter-required controls | 主な widget |
|---|---:|---|
| analysis | 184 | data-frame-picker 91、record-input 56、matrix-picker 10、model-result-picker 9 |
| support | 4 | record-input 3、model-result-picker 1 |
| developer | 49 | matrix-picker 34、record-input 12、unknown 3 |
| unclassified | 0 | — |
| **合計** | **237** | |

優先順位の内訳（今回追加した gap report の規則に従う）:

| 優先度 | 件数 | 意味 |
|---|---:|---|
| P0 | 3 | unknown widget。型・入力契約の調査が必要 |
| P1 | 167 | 分析 API の主要なデータ入力・結果オブジェクト |
| P2 | 17 | その他の分析 API 専用 widget |
| P3 | 4 | support API |
| P4 | 46 | developer API の matrix / record |
| **合計** | **237** | |

## 2. P1 — 先に adapter の共通化を進める領域

| widget | controls | 主な対象・判断 |
|---|---:|---|
| data-frame-picker | 91 | 85 関数。アプリの dataset registry から実 DataFrame object を返す共通 adapter が最優先。モデル fit の predict 用 `options.newdata` も含む |
| record-input | 56 | 33 関数。contrasts / levels / at / multLevs / covariates / ops / start などの record。全てを同一の意味として扱わず、JSON record editor と意味別 preset の境界を確認する |
| matrix-picker | 10 | cov2cor、covWt、glm、mahalanobis、mauchlyTest、mvrnorm、princomp、promax、rWishart、varimax。PCA sample の matrix adapter を共通形に拡張できる |
| model-result-picker | 9 | emmeans、emtrends、jointTests、naResid、refGrid。結果型が異なるため、単一の無型 selector ではなく model kind を区別する registry adapter が必要 |
| vector-or-matrix-picker | 1 | glm の y。vector と matrix の両方を保持する adapter の適用例 |

## 3. P2 — 分野固有 widget

analysis role の残り17件:

| widget | controls | 対象 |
|---|---:|---|
| vector-or-column | 4 | glm の weights / offset |
| data-frame-input | 3 | corTest、ksTest、wilcoxTest |
| numeric-vector-or-matrix-input | 2 | chisqTest |
| select-or-object | 2 | glm |
| contingency-table-input | 1 | fisherTest |
| factor-vector-input | 1 | chisqTest |
| number-or-count-pair-input | 1 | binomTest |
| numeric-vector-or-cdf-input | 1 | ksTest |
| numeric-vector-or-options-input | 1 | wilcoxTest |
| select-or-number-input | 1 | meanAD |
| **合計** | **17** | |

これらは widget 名だけから一般化せず、該当関数の公開引数型・既存 options・TSDoc を確認してから adapter contract を定める。

## 4. P0 / P3 / P4

- P0 の unknown 3件は developer role のみ。統計アプリの利用者向け adapter より先に、型抽出結果が unknown になった理由を調べる。
- P3 は support role の record-input 3件と model-result-picker 1件。analysis adapter の後に扱う。
- P4 は developer role の matrix-picker 34件と record-input 12件。低水準 API のため、統計アプリの標準的な操作を阻害しない範囲で後回しにする。

## 5. 今回の実装との対応

- sample app に data-frame-picker adapter（tTest formula）、matrix-picker adapter（princomp）、model-result-picker adapter（princompPredict）を追加した。
- vector-or-matrix picker は数値ベクトルと矩形数値行列の両方を保持する adapter にした。
- metadata generator は union 内の common type preset を引き継ぎ、`MatrixInput | null` と `MatrixInput | Sample` を別々の widget として解決する。
- model-result-picker は source-defined object にも適用する。
- gap report に P0〜P4 の集計と関数 / overload / path を含む一覧を追加した。

## 6. 次の作業順

1. 最新 manifest で gap report を再生成し、今回の widget 推定変更後の 237 件の差分を確認する。
2. data-frame-picker のアプリ側 adapter 契約を、dataset ID ではなく実 DataFrame object を渡す規則としてサンプル・ガイドに固定する。
3. record-input の56件を用途別に分け、JSON editor で安全に扱えるものと専用 adapter が必要なものを分類する。sample に JSON-compatible record editor を追加済み。
4. model-result-picker を emmeans 系の fit object に広げるため、fit kind を識別する app-side registry のサンプルを追加する。DataFrame / model result 共通の typed value-picker factory は追加済みだが、fit kind ごとの registry は未実装。
5. matrix-picker の analysis functions では princomp と varimax の両方で同じ matrix adapter を使う例を追加済み。残りの analysis functions への実例拡張と developer 34件は後回しにする。

実行検証は現在の作業指示に従い未実施。artifact に基づく静的な分類と実装判断であり、最新 manifest による再計測や CI 成功を意味しない。


## 7. record-input 56件の型別レビュー

既存 artifact の parameter shape / nested property shape を調べ、56件を次のように分類した。

| 意味上のまとまり | 件数 | 型の形 | adapter 方針 |
|---|---:|---|---|
| factor contrasts map | 17 | `Record<string, ContrastName / DesignContrast>` | JSON object editor を共通利用可能。値の選択肢は function metadata の acceptedValues を優先 |
| factor levels map | 15 | `Record<string, string[]>` | JSON object editor を共通利用可能。キーは変数名、値は順序付き水準 |
| reference-grid level map | 16 | `Record<string, GridValue[]>`、GridValue は string / number | JSON object editor を共通利用可能。文字列と数値を保持 |
| その他の用途固有 map | 8 | 下記 | 個別の値型と意味を確認して適用 |

その他8件:

- `aggregate.by`: `GroupingLabels` の map。
- `distSummary.params`: 数値または未指定の分布パラメータ map。
- `btm.options.contestCovariates`: 文字列ペアの map。
- `mediate.options.covariates`: 数値 map。
- `nls.options.start`: 数値 map。
- `pivotLonger.options.namesTransform`: 値が callback function。JSON object editor だけでは表現できず、関数名から callback を引くアプリ側 registry が必要。
- `rmaMv.options.R`: named matrix の map。JSON object editor は入力形式として使えても、matrix shape の検証・変換を別途要する。
- `tmerge.options.ops`: time-dependent operation の map。operation value の具体的な shape に沿った専用 editor / registry が必要。

このレビューから、record-input 56件のうち48件（contrasts / levels / reference-grid maps）は構造上 JSON-compatible であり、今回追加した generic JSON record adapter と既存 argument builder の shape validation を共通経路にできる。残り8件は一律に JSON editor で完結すると見なさず、上記の用途別 adapter を使う。

なお、この結論は型形状に基づく UI 入力方式の分類であり、各 map の統計的な意味や値の妥当性を保証するものではない。特に contrasts の各水準・対比の意味、reference-grid の変数名、callback registry の対応は関数側の契約に従う。


## 8. model-result-picker 10件の型・利用先レビュー

既存 artifact では analysis 9件、support 1件だった。

| 関数 / path | overload | 用途 |
|---|---:|---|
| emmeans / object | 3 | model fit または EmmGrid から推定周辺平均を作る |
| emtrends / fit | 3 | model fit から傾きを推定する |
| jointTests / fit | 1 | model fit または grid の項別 joint test |
| naResid / fit | 1 | model fit に関連する residual 操作 |
| refGrid / fit | 1 | model fit から reference grid を作る |
| emmipData / object | 1 | support role の plot 用 data object |

`emmeans` の公開説明では、formula fit として lm / aov / glm / manova / lmer / glmer / clm / clmm / polr / coxph / coxme、または emmprep の結果・EmmGrid を受け取る。したがって、単一の untyped object list を全関数に共用するのではなく、model kind と consumer が許す kind を registry で絞る。

sample app の `createModelResultPickerAdapter` は `kind` と `allowedKinds` を使う形に拡張済みで、PCA predictor は `princomp` kind の fit だけを表示する。今後 emmeans family を追加する際も、各 fit kind の実際の result object を保持し、UI ID や JSON 化したコピーではなく object 本体を渡す。plot 用 `emmipData` は model fit registry と別に扱う。


## 9. 2026-12-15 follow-up implementation status

- **Manifest / gap count:** 未再生成。冒頭の237件と各内訳は run 49308185694 / commit 2baf690 の旧 artifact に基づく。union widget 推定変更後の差分は未確定。
- **DataFrame:** sample は tTest formula と lmer formula の2経路で、実 DataFrame object を渡す。
- **Record:** `record-adapters.ts` に function-scoped factory を追加。aggregate.by / distSummary.params / btm.contestCovariates / mediate.covariates / nls.start / pivotLonger.namesTransform / rmaMv.R / tmerge.ops を用途別に扱う。pivotLonger と tmerge は app-side registry を必須にする。48件の JSON-compatible record と、専用 registry / adapter を要する8件という型別レビュー結果は維持する。
- **Model result:** `model-registry.ts` に lm / aov / glm / manova / lmer / glmer / clm / clmm / polr / coxph / coxme と emmprep / emmGrid の kind を登録できる app-side registry を追加。consumer ごとに許可 kind を指定し、fit object は同一参照で渡す。sample の invocation 実例は lmer → emmeans と princomp → princompPredict。
- **Matrix:** `matrix-adapters.ts` の `createAnalysisMatrixAdapters` が cov2cor(V) / covWt(x) / glm(x) / mahalanobis(cov) / mauchlyTest(y) / mvrnorm(Sigma) / promax(x) / rWishart(sigma) / princomp(x) / varimax(x) の10 path を扱う。sample の実例は princomp / varimax。parameter casing は TypeScript 宣言と照合済み。
- **Labels / help:** tTest の option descriptions を補い、fallback label の context-dependent な y / alpha / sigma は一律の意味へ決め打ちしないよう修正。

今回の follow-up は adapter contract / registry / documentation の追加であり、10 matrix controls 全ての UI invocation や専用 record adapter 全件の runtime behavior を確認したわけではない。TypeScript compile / Vitest / schema validation / CI / browser interaction は未実施。


## 10. 2026-12-14 — latest regenerated manifest / gap report

- Workflow: `49409515028` (commit `946079677a2f686414e69494d8d77afaf5988ca8`), successful UI metadata workflow artifact.
- Manifest: 923 function symbols / 1,036 overloads / 2,499 parameters / 5,648 generated controls. 292 controls use UI presets; 3 controls remain unknown; 400 controls require application adapters. 9 functions have no controls because they have no inputs; 0 functions with inputs are missing controls.
- Latest adapter-required total is **400**, compared with 237 in the prior artifact (`49308185694`, commit `2baf690`). This increase is expected from the broader source-defined `fit` / `object` model-result detection and the vector-or-matrix union inference; do not interpret it as a regression in existing controls.
- Role / priority:
  - analysis 331 (P1 314, P2 17);
  - support 20 (P3 20);
  - developer 49 (P0 3, P4 46);
  - unclassified 0.
- Main adapter buckets:
  - analysis data-frame-picker 91 controls / 85 functions;
  - analysis model-result-picker 150 controls / 133 functions, plus support model-result-picker 16 controls / 16 functions;
  - analysis record-input 56 controls / 33 functions, plus support 3 controls / 2 functions and developer 12 controls / 3 functions;
  - analysis matrix-picker 11 controls / 10 functions, plus developer matrix-picker 34 controls / 22 functions;
  - analysis vector-or-matrix-picker 6 controls / 6 functions, plus support 1 control / 1 function.
- The model-result picker count is now much larger than the earlier 9 analysis + 1 support controls. It includes model-consuming analysis functions such as prediction, residual, summary, diagnostics, and inference functions, not only the emmeans family. The generic typed value-picker is reusable, but each consuming app still needs a registry of compatible object kinds; the sample's current typed registry remains focused on emmeans and PCA.
- Record-input analysis count remains 56; the earlier 48 JSON-compatible shapes and 8 specialized shapes remain the working classification. The broader 71 total includes support / developer role controls.
- Matrix-picker analysis count is 11 across 10 functions because `princomp` has two matrix paths: `x` and `options.covmat`. The sample adapter registry now declares `options.covmat` as optional: the PCA form gives `x` its sample default, leaves the covariance editor blank, and emits `undefined` until the user enters a matrix. This avoids silently switching `princomp` from data-derived covariance to an explicitly supplied covariance matrix. The 34 developer matrix controls remain P4 and deferred.
- Gap diagnostics overall: 5,399 controls have at least one gap (12,239 gap entries); 5,379 fallback labels, 1,463 missing help, 4,994 type-only metadata. These are overlapping diagnostics, not mutually exclusive control counts.

### Updated next priorities

1. Preserve the regenerated baseline as the current reference; rerun it after future preset / inference changes.
2. Expand model-result adapter contracts by consumer families, prioritizing analysis functions that accept fitted models. Do not attempt a single untyped registry for all 166 model-result controls.
3. Expand data-frame adapter examples beyond the current tTest / lmer path only where the function consumes the same DataFrame contract.
4. Keep the 56 analysis record-input controls grouped by JSON-compatible versus specialized registry / named-matrix cases.
5. Matrix adapter coverage is 10 functions / 11 paths; the sample now includes both princomp matrix paths. Developer matrix controls remain deferred.
6. Continue evidence-based labels/help, starting with high-use analysis controls; current generated gap count still reports 1,448 controls without help.

### Separate inventory workflow status

The separate public API inventory/contract coverage workflow for the same commit failed at its coverage gate: 176 / 1,515 function export paths and 88 / 938 unique function symbols have shape coverage, leaving 1,339 / 850 uncovered respectively. It still completed contract validation and uploaded its inventory artifact. This is the existing broader contract-coverage backlog, not a failure of the UI metadata workflow; do not expand hundreds of unrelated function contracts as a side effect of the UI adapter work.


## 11. 2026-12-14 — documented high-use multivariate controls

- `src/multivariate/princomp.ts` now documents 15 parameter descriptions across seven public functions: `mahalanobis` (x / center / cov / options), `covWt` (x / options), `cov2cor` (V), `princomp` (x / options), `princompPredict` (fit / newdata), `varimax` (x / options), and `promax` (x / options).
- The descriptions are drawn from the public signatures and existing function / option documentation, including the vector-as-one-row convention, `center: false`, inverted covariance, optional `princomp` covariance input, and loading-matrix orientation. No mathematical defaults or behavior were changed.
- Latest successful metadata workflow `49411743709` (commit `6f3e6ec`) reports `parametersWithDocumentation: 1,229` (previously 1,214) and `controlsWithNoHelp: 1,448` (previously 1,463). The adapter count and other gap counts are unchanged.
- The UI metadata workflow now runs `test/ui-adapters.test.ts` along with the other UI suites. On run `49411123204`, all 52 tests passed across four files, including 21 adapter-specific tests. Run `49411743709` also passed the complete workflow after the TSDoc additions.


## 12. Record-input 56 analysis controls: JSON-compatible vs specialized

The 56 analysis-role record-input controls / 33 functions split into 48 JSON-compatible controls and 8 function-specific controls that need additional shape or registry handling:

- **Generic JSON record (48 controls):** remaining controls such as `options.contrasts`, `options.levels`, `options.at`, `options.multLevs`, and other declared record-shaped options. They use `jsonRecordAdapter`; it checks only that the input is a JSON object. The existing argument builder and API remain authoritative for the actual declared shape.
- **Grouping map (1):** `aggregate.by` → `groupingLabelsAdapter`; preserve key/value mapping without assuming the domain semantics.
- **Finite numeric maps (3):** `distSummary.params`, `mediate.options.covariates`, `nls.options.start` → `numericRecordAdapter`.
- **String-pair map (1):** `btm.options.contestCovariates` → `stringPairRecordAdapter`; each entry must be a pair of strings.
- **Callback registry map (1):** `pivotLonger.options.namesTransform` → `namesTransformAdapter`; JSON stores registry IDs and the adapter restores the original callback references.
- **Named square-matrix map (1):** `rmaMv.options.R` → `namedMatrixRecordAdapter`; each entry validates unique names and a finite square matrix.
- **Time-operation registry map (1):** `tmerge.options.ops` → `timeOperationRegistryAdapter`; JSON stores app-owned operation IDs and the adapter restores the original operation objects.

This split is implemented in `examples/ui-generated-app/record-adapters.ts`. It avoids adding one custom adapter per function for the 48 generic controls while keeping the eight exceptional shapes explicit. Support role adds three generic record controls across `emmipData` / `ordinalProbData`; developer role adds 12 locale dictionary controls across `format` / `print` / `toBlocks`, and those are outside the analysis adapter priority.


## 13. Model-result consumer allowlist coverage

The sample now has explicit, type-backed allowlists for the emmeans, lm, glm, lmer, glmer, clm, clmm, polr, coxph, coxme, ANOVA, and MANOVA consumer families. The corresponding test cases verify that unrelated fit kinds are excluded. For mixed-model comparison overloads, `lmerAnova` accepts an array of LmerResult and `glmerAnova` accepts an array mixing GlmerResult / LmerResult / GlmResult; these have separate allowlists because they require a multi-select adapter, not the current single-result picker.

This is not yet full coverage of the 150 analysis model-result controls. The app registry's supported kind universe still reflects the emmeans fit set plus emmprep / emmGrid. Other result classes (for example BetaregResult, NlsResult, MultinomResult, RmaResult / RmaMvResult, Glmnet results, and time-series / clustering results) remain to be registered and mapped by overload.


## 14. Typed model-result registry and multi-fit picker

- The app registry now supports 55 app-owned model-result kinds, including the emmeans fit kinds and the additional typed result families present in the current inventory. A 56-entry TypeScript result-type alias map resolves to those kinds.
- `modelResultKindsFromTypeText` conservatively resolves simple named result types and unions; broad `object`, unknown aliases, and array-of-fits types return `undefined` so callers must provide an explicit overload contract.
- The current inventory has 166 model-result-picker controls (150 analysis + 16 support). 156 have simple named result types covered by the resolver; 10 broad `object` inputs remain on explicit emmeans-family allowlists.
- `princompPredict` now derives its allowed result kind from the selected overload's `fit` parameter metadata instead of a hardcoded `princomp` string.
- `createModelResultMultiPickerAdapter` is implemented and tested for array-of-fits overloads: it filters by allowed kinds, preserves exact object references, uses registry order, and enforces a minimum of two selections by default. The `lmerAnova` and `glmerAnova` comparison overloads have separate allowlists, but the visible sample has not yet added their multi-fit forms.


## 15. lmerAnova multi-fit comparison form

The sample now connects the array overload of lmerAnova to the multi-fit picker. It creates a treatment model and an intercept-only model using the same data object; both are LmerResult objects and form a nested pair. The picker only exposes lmer results, requires at least two selections, and preserves object identity. The function refits REML fits with ML by default before the likelihood-ratio comparison. This is a constrained sample scenario, not a general guarantee for arbitrary fits. Browser-level interaction and actual numerical execution of the comparison remain unverified.


## 16. glmerAnova multi-fit comparison form

The sample's glmerAnova array overload is now connected to a multi-select picker. It uses the documented binomial example and nested reduced/full formulas, with one shared data object and matching response, family, link, prior weights, and offset. A separate GLMM registry prevents the picker from mixing in LMM fits created from a different dataset; the allowlist itself permits glmer / lmer / glm when compatible results are registered. GLMM results are also available to the emmeans picker. The generated example builds in CI, but the page is not browser-executed and the actual GLMM fits/comparison are not runtime-verified yet.
