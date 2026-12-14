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
