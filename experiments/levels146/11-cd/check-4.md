# check-4 (区切り B の途中への検査、土台 c5797e368)

| 検査 | 結果 |
|---|---|
| `apply-overlays.mjs` | 通過: roleFiles 19、**roleFields 728**、columnRoles 11、keyRoles 5、conditions 2、unsupported 1、missing なし |
| `test-preflight-expr.mjs`・`spec:validate`・`spec:ui-metadata` | 通過 |
| `verify-preflight.mjs` | 通過 (verified 2) |
| `scaffold.mjs --check` | **1 ファイルの差** (coxph、下の 1) |

写した 728 欄は、検査をすべて通りました。この調子で進めてください。

## 直してほしいこと

1. **overload の段の `pending` の位置** (check-3 の続き)。coxph の式の overload (`tsSignature` が `(formula: string, data: DataFrame, options?: CoxphFormulaOptions)` のもの) で、写すスクリプトが `columnRoles` を `pending: ["description"]` の後ろに足しています。scaffold は overload の段でも `pending` を最後に置くので、`columnRoles` は `provenance` と `pending` より前に入れてください (引数・選択肢の段と同じ規則: 自分の鍵 → `provenance` → `pending`)。

## 進み具合 (私が数えたもの)

- 式の引数を持つ overload: 49、columnRoles あり 5、なし 44
- columnRoles のない式の overload: aggregate (sig-01)、xtabs (sig-01)、ansariTest (sig-02)、aov (sig-02)、bartlettTest (sig-02)、corTest (formula-data-frame)、flignerTest (sig-02)、friedmanTest (sig-02)、kruskalTest (sig-02)、ksTest (formula-data-frame)、lm (sig-01)、modelMatrix (sig-01)、moodTest (sig-02)、onewayTest (sig-02)、pageTest (sig-03)、quadeTest (sig-02)、roc (sig-02)、survSplit (sig-01)、survfit (sig-02)、survreg (sig-02)、varTest (sig-02)、wilcoxTest (formula-data-frame)、clmm (sig-01)、coxme (sig-01)、glmer (sig-01)、betareg (sig-01)、clm (sig-01)、geeglm (sig-01)、getInitial (sig-01)、glmNb (sig-01)、loglm (sig-01)、multinom (sig-01)、nls (sig-01)、polr (sig-01)、replications (sig-01)、rlm (sig-01)、rq (sig-01)、lda (sig-03)、lda (sig-04)、manova (sig-01)、naiveBayes (sig-01)、emmipData (sig-01)、loess (sig-02)、ppr (sig-02)
- 入力の一覧 24 ファイルのうち、roles の overlay がまだないもの: distributions-2、emmeans-1、format-1、io-1、linalg-1、locales-1、numerics-1、special-1

## 続けてほしいこと

- **式の overload の `columnRoles`。** 区切り B の引数の役割 (728 欄) は進んでいますが、式の overload で `columnRoles` があるのは代表の 5 つだけです。上の 44 の overload にも、設計書 (c) 3.3 の selector で書いてください (左辺・右辺の単純な列、`Surv`・`strata`・`cluster` などの位置引数)。決めきれない項は書かずに、報告の「未判定」に挙げてください。levels の鍵 (`keysFrom: "data"`) がある overload では、mapKey の `role` も合わせてください。
- **overlay のない入力のファイル** (上の一覧)。データを受ける欄がない分野なら、その旨を報告に 1 行ずつ書いてください (空の overlay は要りません)。データを受ける欄があれば、ほかと同じく書いてください。
- 区切り B が終わったら、報告に合計 (役割を書いた欄・columnRoles・mapKey の role・未判定の数と例) を書き、区切り C に進んでください。
