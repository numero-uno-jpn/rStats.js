# Japanese API terminology audit: unresolved 1.47.0 terms

Branch: `chatgpt/statistical-glossary`

This report checks the six terminology rows marked `(要確認)` in the 1.47.0 section of `docs/ja/api-glossary.md` against current API translations and, where necessary, implementation/type documentation. The API JSON and runtime code are evidence only; this audit does not modify them.

## Findings

### 1. inactive component

- API source: `docs/ja/api/meta-analysis.json`, `discomb#@param options`.
- English: “Inactive component and separator used in combination-treatment labels.”
- Japanese: 「組み合わせ治療のラベルで使う、不活性成分と区切り文字。」
- Implementation evidence: `src/meta/netmeta.ts`, `DiscombOptions.inactive` says “Treatment label whose component is treated as inactive and omitted from the component estimates.”
- Interpretation: `inactive` identifies a component treated as the inactive baseline and excluded from component-effect estimates. It does not mean a chemical “inactive ingredient”, nor does it imply the component is intrinsically inactive.
- Candidate: 「不活性として扱う成分」 is more explicit than the bare 「不活性成分」. Retain review status until a network-meta-analysis specialist confirms the preferred Japanese term.

### 2. inactive treatments

- API source: `docs/ja/api/meta-analysis.json`, `netcomb#@param options`.
- English: “Controls the display of inactive treatments and comparison labels.”
- Japanese: 「使用されていない処理と比較のラベルの表示を制御します。」
- Implementation evidence: `src/meta/netmeta.ts`; `netcomb` forwards `inactive` to `discomb`, whose option identifies the treatment label whose component is treated as inactive.
- Context audit: in `meta-analysis.json`, 46 records contain the English word `treatment`; 35 Japanese records use 「治療」 and 11 use 「処理」. The latter are the network-meta-analysis labels/arguments (not the regression concept `treatment contrasts`, where 「処理コントラスト」 is appropriate).
- Interpretation: 「使用されていない処理」 is misleading because 「処理」 suggests computation here, and 「使用されていない」 does not clearly express the model's inactive-baseline role.
- Candidate: 「非活性の治療」, or a more explicit phrase describing the inactive treatment/component after domain review. Retain `(要確認)`; do not mechanically replace all occurrences of `treatment` across the library.

### 3. transition (width, midpoint)

- API source: `docs/ja/api/regression.json`.
- `SSfpl#@param scal`: “Scale parameter controlling the transition width.” / 「移行の幅を制御する尺度パラメータ。」
- `SSlogis#@param scal`: same English concept / 「遷移の幅を制御するスケールパラメータです。」
- Both functions use the same logistic-transition parameter `scal`; the difference is not a conceptual distinction.
- Related repository usage: `docs/ja/api/time-series.json` renders `StateSpaceModel.T` (“The transition matrix.”) as 「遷移行列」.
- Candidate: standardize the glossary term to 「遷移」 (e.g. 「遷移の幅」「遷移の中点」). The API JSON still contains the older 「移行の幅」 in `SSfpl`; leave that file untouched here and retain a note that the source translations are inconsistent.

### 4. wave (column / value)

- API source: `docs/ja/api/regression.json`.
- `geeglm#@param data`: English “... any named cluster or wave columns.” / Japanese 「... 名前付きのクラスター列やウェーブ列 ...」.
- `GeeOptions.waves#summary`: describes within-cluster observation order or wave values; Japanese uses 「時点の値」.
- `GeeResult.waves#summary`: describes within-cluster order or the rank of each supplied wave among distinct values; Japanese uses 「時点」.
- Interpretation: distinguishing the input column (`wave` column) from the ordered wave values is useful. In this implementation the values may encode order, not necessarily calendar dates.
- Candidate: keep 「ウェーブ列」 for the named input column and 「時点」 for its values/order, but explain that 「時点」 is an ordered measurement occasion rather than necessarily a timestamp. Retain review status for Japanese naturalness and domain convention.

### 5. matched set

- Correct API source: `docs/ja/api/survival-analysis.json`, not `regression.json`.
- `clogit#@param strata`: “Matched-set label for each observation.” / 「各観測値の、マッチした集合のラベル。」
- `clogit#summary`: conditional logistic regression for matched sets (1:1, 1:M, or several cases per set); the `strata` value identifies the matched set for each observation. Japanese uses 「マッチした組」.
- Interpretation: a matched set is not necessarily a pair; the API explicitly allows 1:M and multiple cases per set. 「マッチした組」 is established in the current Japanese description but may suggest a pair more strongly than intended.
- Candidate: retain 「マッチした組」 as the current repository wording but keep `(要確認)`; consider 「マッチ集合」 or 「マッチングされた集合」 only after checking Japanese conditional-logistic-regression literature. The exact source path/key is now verified.

### 6. training prefix

- API source: `docs/ja/api/time-series.json`, `tsCV#@param forecastFun`.
- English: “Function that fits to a training prefix and returns the next h forecasts.”
- Japanese: 「訓練用の前半部分に当てはめ、次の h 期分の予測値を返す関数です。」
- Implementation evidence: `src/timeseries/forecastUtils.ts`, `tsCV` passes `y.slice(0, t + 1)` to the forecasting function at each origin. The training data is the prefix from the beginning of the series through the current origin; it is not merely an arbitrary first half.
- Candidate: 「訓練データの先頭部分」 or, when explaining the algorithm, 「予測起点までの訓練データ」. Retain `(要確認)` until the preferred Japanese term is settled.

## Cross-cutting conclusion

The six terms do not all have the same status:
- `transition` is one concept rendered inconsistently in two API records; a glossary standard can be recommended.
- `wave` requires two context-specific renderings (column vs values/order).
- `matched set` has a verified source and a real 1:1/1:M distinction.
- `training prefix` has a precise implementation-level meaning.
- `inactive component` and `inactive treatments` require specialist terminology judgment; the current Japanese phrases should not be treated as validated simply because they exist.

No API translation JSON, runtime source, locale dictionary, or tests were changed by this audit.

## Additional network-meta-analysis terminology

Two further terms were added to `docs/ja/api-glossary.md` after comparing the locale term map with API parameter/result descriptions.

### treatment (network meta-analysis)

- `netmeta#@param TE` and `netmeta#@param options` describe direct treatment-effect estimates and a reference treatment.
- `pairwise.treat1#summary` and `pairwise.treat2#summary` explicitly describe the first and second treatment as 「治療」.
- Other descriptions in the same file use 「処理」 for treatment labels and contrasts. Existing Japanese glossary entries also use 「処理」 for treatment in block designs and treatment contrasts.
- Candidate for network meta-analysis: 「治療」, with 「介入」 as a broader alternative. Do not normalize block-design `treatment` or `treatment contrasts` to this wording.

### treatment effect (TE)

- `netmeta#@param TE`: direct treatment-effect estimates comparing `treat1` with `treat2`.
- Current API Japanese: 「直接の処理効果の推定値」.
- Current format term dictionary `TE`: 「効果量」, which can be read as generic or standardized effect size.
- Candidate: 「治療効果」 or 「介入効果」. Keep distinct from standardized effect size unless the effect measure is explicitly standardized.

These entries remain marked `要確認`. They describe a real inconsistency across API prose and result-label translations; no runtime/API translation was changed.


## ROC fixed-coordinate method labels

The `rocTest` implementation in `src/htest/rocTest.ts` and `coordinateAt` in `src/htest/roc.ts` show that the method names are based on the fixed coordinate:
- `method: "specificity"` fixes a specificity value and compares sensitivity at that point.
- `method: "sensitivity"` fixes a sensitivity value and compares specificity at that point.

The current locale labels literally say “Specificity test” / 「特異度の検定」 and “Sensitivity test” / 「感度の検定」, which can be mistaken for the quantity being compared. Japanese documentation now clarifies these as 「特異度を固定した感度の比較検定」 and 「感度を固定した特異度の比較検定」. The source locale dictionaries remain unchanged.


## Network meta-analysis terminology cross-reference

The treatment / TE issue has now been traced through the implementation and all relevant Japanese API records. See [NETWORK-META-TERMINOLOGY-AUDIT.md](NETWORK-META-TERMINOLOGY-AUDIT.md) for the distinction between intervention treatment and the direct treatment-effect contrast, the mixed 「処理」/「治療」 API wording, and the risk of translating TE as generic 「効果量」. No runtime translation was changed.


## Frequency label polysemy (2026-12-19)

The English label map has two distinct keys with the same display text:
- `frequency`: occurrence count, currently Japanese 「度数」;
- `freq`: spectral frequency coordinate in cycles per unit time, also currently 「度数」.

The latter is returned by `spectrum()` and `cpgram()` and should be reviewed as 「周波数」. The glossary now has separate `frequency` and `spectralFrequency` concepts; see `TRANSLATION-REVIEW-CANDIDATES.md`. No locale dictionary was changed.


## Mixed-model random-effects labels (2026-12-19)

The Japanese labels for both `varCorr` and `ranef` are currently 「変量効果」, but the properties contain different statistical objects:
- `varCorr`: random-effects variance and correlation parameters (standard deviations and correlation matrices);
- `ranef`: group-level conditional modes/estimates of the random effects.

Candidate Japanese labels are 「変量効果の分散・相関」 for `varCorr` and 「変量効果の推定値」 or 「変量効果の条件付きモード」 for `ranef`. The Chinese `varCorr` label already distinguishes the variance-covariance structure. See `TRANSLATION-REVIEW-CANDIDATES.md`; no locale dictionary was changed.


## Meta-analysis study labels (2026-12-19)

The `studlab` result property is a list of study labels/identifiers, not a count of studies. Its current Japanese label is 「研究」. Consider 「研究ラベル」 or 「研究識別子」 where a more explicit field heading is useful. The glossary now records this separately as `studyLabels`; the current locale value remains unchanged pending review.


## Hodges-Lehmann estimate wording (2026-12-19)

The existing Japanese API glossary already uses 「Hodges-Lehmann 推定値」 (with the eponym retained in English). This is the preferred candidate for the `differenceInPseudoMedian` label, because the current 「(疑似)中央値の差」 can imply subtracting two sample medians. The candidate table also records 「差の中央値」 as an explanatory alternative where the independent-sample context is explicit.


## Japanese API cross-check of glossary candidates — 2026-12-19

Compared five high-risk candidate items with the current Japanese API descriptions:

1. `SpecResult.phase#summary` in `docs/ja/api/time-series.json` uses 「位相」, confirming that the current format label 「段階」 is the wrong semantic sense for the spectral phase angle.
2. `BinomCIOptions.sides#summary` in `docs/ja/api/hypothesis-tests.json` explicitly glosses `right` as 「上側の限界のみ」.
3. `oddsRatio#summary` in the same API file identifies the `midp` method as the median-unbiased estimate and mid-p exact interval from the conditional noncentral hypergeometric distribution of x11 given the margins.
4. `BetaregResult.pseudoRSquared#summary` in `docs/ja/api/regression.json` describes the squared weighted correlation of the linear predictor and link-transformed response.
5. `LmFormulaResult.effects#summary` in `docs/ja/api/linear-models-and-anova.json` describes the weighted-fit effects as Q'y per nonzero-weight row.

The Japanese API descriptions corroborate the concept and candidate direction, but do not constitute independent native-speaker/statistical review. No API translation or locale dictionary was changed.
