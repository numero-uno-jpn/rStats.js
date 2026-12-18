# Translation review candidates

## Scope and status

This document records context-based translation risks found while reviewing the glossary. It does **not** change the current locale dictionaries or the exact values transcribed in `docs/translation-glossary.json`.

All current translations remain `transcribed-not-independently-reviewed`. The candidate wording below is provisional and requires review by speakers with statistical-domain knowledge. No locale is a pivot: each language must be assessed directly against the English source concept and the same implementation context.

## High-confidence semantic mismatches

### Spectral phase — `spectralPhase`

**Context:** `src/timeseries/spectrum.ts` returns `phase` as the phase angle of the cross-periodogram quantity; the implementation computes it with `atan2(im, re)`. This is an angular phase, not a stage or step.

| Locale | Current value | Candidate direction |
|---|---|---|
| ja | 段階 | 位相 |
| zhHans | 阶段 | 相位 |
| ko | 단계 | 위상 |
| fr | phase | Existing cognate appears semantically appropriate |
| de | Phase | Existing cognate appears semantically appropriate |
| es | fase | Existing cognate appears semantically appropriate |
| ptBR | fase | Existing cognate appears semantically appropriate |

The Japanese, Chinese, and Korean values currently denote a stage/phase in the sense of a step or stage. The mathematical spectral context requires the angular meaning. This is a high-priority candidate correction, but the runtime dictionaries remain untouched.

### Upper one-sided binomial confidence limit — `binomCIUpperSided`

**Context:** `src/htest/binomCI.ts` defines the `right` side as the upper one-sided confidence limit, with the interval beginning at zero. It is not a spatial right direction or a direction of effect.

All seven non-English dictionaries currently translate `right` as the literal right-hand direction (ja 「右」, fr `droite`, de `rechts`, es `derecha`, zh 「右」, ko `오른쪽`, pt `direita`). These values may be misunderstood when displayed as the `sides` field of a proportion confidence-interval result.

Candidate semantic target: “upper” / “upper one-sided limit”, not “right”. Possible short forms for review include ja 「上側」, fr `supérieure`, de `obere`, es `superior`, zh 「上侧」, ko 「상측」, and pt `superior`. The best standalone value depends on the output label and should be checked by native-speaking statistical reviewers.

### Network-meta-analysis treatment effect — `treatmentEffectTE`

**Context:** `src/meta/netmeta.ts` uses `TE` for a direct contrast between `treat1` and `treat2`; the scale may be a log odds ratio, log risk ratio, risk difference, or mean difference. It is not necessarily standardized.

Current ja 「効果量」, zh 「效应量」, and ko 「효과 크기」 can be read as a generic or standardized effect size. Candidate semantic targets are Japanese 「治療効果」 or 「介入効果」, Chinese 「治疗效应」 or 「干预效应」, and Korean 「치료 효과」 or 「중재 효과」. The treatment/intervention wording must be coordinated with the network-meta-analysis API terminology; see `NETWORK-META-TERMINOLOGY-AUDIT.md`.

## Context-sensitive labels that need a fuller display phrase

### BlandAltmanLeh interval method — `blandAltmanPackageInterval`

The source option `package` selects the BlandAltmanLeh-style approximation for limits-of-agreement intervals. All seven non-English values literally mean “package”. A method name such as “BlandAltmanLeh approximation” would communicate the actual choice more clearly than a bare translation of “package”. This is a legacy option key; do not rename it in this glossary branch.

### Complete linkage — `completeLinkage`

The source key `complete` is the complete-linkage hierarchical clustering method. The current translations are short adjectives (ja 「完全」, fr `complet`, de `vollständig`, es `completo`, zh 「完整」, ko 「완전」, pt `completo`). In a method selector/result field, a full method name may be clearer (for example, Japanese 「完全連結法」). Each locale should use its established clustering terminology rather than literal adjective matching.

### Time-series remainder — `remainderComponent`

The result component is the part remaining after trend and seasonal components are removed in a time-series decomposition. Current Japanese 「残り」 and Korean 「나머지」 are literal “remainder” words and may be too informal for a named decomposition component. Candidates for review include Japanese 「残差成分」 and Korean 「잔차 성분」. French, German, Spanish, Chinese, and Portuguese should be reviewed against their respective time-series terminology; do not translate through Japanese.

### Time-series trend component — `trendComponent`

The current Japanese 「傾向」 is understandable, but the output is specifically the trend component of a time-series decomposition. Consider whether 「トレンド成分」 is more consistent with Japanese time-series usage. Preserve the distinction from a trend hypothesis/test or a deterministic trend in a stationarity model.

## Review rules

1. Keep the current dictionary value visible in every review record.
2. Review each locale directly against the English concept and the implementation context; do not use another locale as a translation source.
3. Distinguish a wrong semantic sense from a merely short or context-dependent label.
4. Prefer an established statistical term in the target language over a literal word-for-word translation.
5. If a correction is approved, update the relevant locale dictionary and glossary value together in a separately scoped translation change, with tests and a record of the reviewer/rationale.
6. Do not change `reviewStatus` until actual independent linguistic/statistical review has occurred.


### Poisson GLM family — `poissonFamily`

**Context:** The value is the GLM response-family name `poisson`, whose implemented variance function is `Var(Y|μ)=μ`. The Japanese API glossary's distribution-name convention uses katakana for distribution names (for example, 「ポアソン分布」), and the current format-term value 「Poisson」 differs from that established Japanese wording.

Candidate Japanese value: 「ポアソン」. This is a consistency candidate rather than a confirmed error because the displayed value names a GLM family, not a prose mention of the distribution. Confirm against the established Japanese GLM-family terminology before changing the locale dictionary.


### Hodges-Lehmann estimate — `differenceInPseudoMedian`

**Context:** The implementation's estimate is not generally the difference between two sample medians. For two independent samples it is the median of all pairwise cross-sample differences; for paired data it is the median of within-pair differences; for one sample it is the pseudomedian (median of Walsh averages). See `SEMANTIC-DEFINITION-AUDIT.md` and `src/htest/wilcoxTest.ts`.

The current translations in all seven locales read literally as a “difference of (pseudo)medians”:

| Locale | Current value | Candidate direction |
|---|---|---|
| ja | (疑似) 中央値の差 | Hodges-Lehmann 推定値 (consistent with `docs/ja/api-glossary.md`; or 差の中央値 with explicit context) |
| fr | différence de (pseudo-)médianes | estimateur de Hodges-Lehmann |
| de | Differenz der (Pseudo-)Mediane | Hodges-Lehmann-Schätzer |
| es | diferencia de pseudomedianas | estimador de Hodges-Lehmann |
| zhHans | (伪)中位数差异 | Hodges-Lehmann 估计量 |
| ko | (의사)중앙값의 차이 | Hodges-Lehmann 추정량 |
| ptBR | diferença de (pseudo)medianas | estimador de Hodges-Lehmann |

The preferred candidate is the established local-language name for the Hodges-Lehmann location estimate. Where that term is not established, an explanatory “median of pairwise differences” phrase can be used for the two-sample case, with the one-sample pseudomedian explained in the surrounding result context. Do not replace these values until each locale has been reviewed directly by a statistical-language specialist.


### Spectral frequency coordinate — `spectralFrequency` (`FormatLocale.labels.freq`)

**Context:** `src/timeseries/spectrum.ts` returns `freq` as Fourier frequencies measured in cycles per unit time; `src/timeseries/spectrum.ts` and `cpgram()` use the property for the spectral/cumulative-periodogram horizontal coordinate. This is a frequency-domain coordinate, not a count of observations.

The English `FormatLocale.labels` map has two distinct property keys with the same display text:
- `frequency`: count of occurrences in descriptive/categorical summaries;
- `freq`: spectral frequency coordinate.

The current locale values for `freq` duplicate the count sense:

| Locale | Current value | Candidate direction |
|---|---|---|
| ja | 度数 | 周波数 |
| fr | effectif | fréquence |
| de | Häufigkeit | Frequenz |
| es | frecuencia | Existing value appears appropriate |
| zhHans | 频数 | 频率 |
| ko | 도수 | 주파수 |
| ptBR | frequência | Existing value appears appropriate |

Added a separate `spectralFrequency` concept to the glossary rather than merging the two meanings under one English word. This preserves the exact source keys and makes the polysemy visible. The current dictionary values remain unchanged pending locale review.


### Mixed-model random effects: variance components versus conditional estimates — `varCorr` and `ranef`

**Context:** `src/models/lmer.ts` and `src/models/glmer.ts` expose two different properties:
- `varCorr`: variance/correlation parameters for each random-effects term (standard deviations and correlation matrices; corresponds to `VarCorr()`);
- `ranef`: group-level conditional modes of random effects (corresponds to `ranef()`).

Both English label keys currently display as “random effects”. In six locales the two labels are identical; Simplified Chinese already distinguishes `varCorr` as 「随机效应方差-协方差」 and `ranef` as 「随机效应」. This can obscure the important distinction between a variance-covariance structure and estimated group effects.

| Locale | Current `varCorr` | Candidate direction | Current `ranef` | Candidate direction |
|---|---|---|---|---|
| ja | 変量効果 | 変量効果の分散・相関 | 変量効果 | 変量効果の推定値 / 条件付きモード |
| fr | effets aléatoires | variance-covariance des effets aléatoires | effets aléatoires | modes conditionnels / estimations des effets aléatoires |
| de | Zufallseffekte | Varianz-Kovarianz der Zufallseffekte | Zufallseffekte | bedingte Modi / geschätzte Zufallseffekte |
| es | efectos aleatorios | varianzas y correlaciones de los efectos aleatorios | efectos aleatorios | modos condicionales / efectos aleatorios estimados |
| zhHans | 随机效应方差-协方差 | Existing value appears appropriately specific | 随机效应 | 随机效应估计值 / 条件模式 |
| ko | 변량효과 | 변량효과의 분산·상관 | 변량효과 | 변량효과 추정값 / 조건부 모드 |
| ptBR | efeitos aleatórios | variâncias e correlações dos efeitos aleatórios | efeitos aleatórios | modos condicionais / estimativas dos efeitos aleatórios |

Added separate glossary concepts `randomEffectsVarianceComponents` and `randomEffectsConditionalModes` using the exact source keys. The current locale values remain unchanged; proposed phrases are candidates for statistical-language review.


### Meta-analysis study labels — `studlab`

**Context:** `src/meta/studlab.ts` attaches a `studlab` string array to meta-analysis results. In network meta-analysis, the same study label may repeat across multiple treatment contrasts from one multi-arm study. This field contains labels/identifiers, not a study count.

All seven non-English dictionaries currently translate the key as the generic word “studies” (ja 「研究」, fr `études`, de `Studien`, es `estudios`, zh 「研究」, ko `연구`, pt `estudos`). Candidate direction is to make the label/identifier sense explicit: ja 「研究ラベル」/「研究識別子」, fr `étiquettes des études`, de `Studienbezeichnungen`, es `etiquetas de los estudios`, zh 「研究标签」, ko 「연구 라벨」, pt `rótulos dos estudos`.

The separate legacy label key `k.all` also displays as “studies”, but a search of the current source found no built-in result producer for it; it is not promoted as a glossary concept. The new `studyLabels` entry records the active `studlab` field. Current locale values remain unchanged.


### Linear-model QR effects — `effects` label

**Context:** The label maps the `effects` property of `LmFormulaResult` in `src/models/lm.ts`. This is the response transformed by the orthogonal factor of the model-matrix QR decomposition (`Q'y`), one value per row of nonzero weight. It is not a treatment effect, standardized effect size, contrast, or coefficient vector. `src/models/aovTables.ts` also uses “effects” in its ANOVA/model-table discussion, where the term-level projections are constructed from the fit's QR effects.

| Locale | Current value | Review concern |
|---|---|---|
| ja | 効果 | May be read as a treatment effect or effect size rather than a QR-transformed response coordinate. |
| fr | effets | May be read as substantive/model effects rather than the QR-decomposition component. |
| de | Effekte | May be read as substantive effects rather than transformed response coordinates. |
| es | efectos | May be read as treatment/model effects rather than QR-transformed response coordinates. |
| zhHans | 效应 | Commonly suggests an effect/impact, not the transformed response vector. |
| ko | 효과 | May be read as a treatment effect or effect size. |
| ptBR | efeitos | May be read as substantive effects rather than the QR-transformed response. |

Japanese API corroboration: `docs/ja/api/linear-models-and-anova.json`, `LmFormulaResult.effects#summary`, already renders the field as 「効果 Q'y」 and explains that there is one value per nonzero-weight row. Therefore 「効果」 is an established project rendering of the R-style field, not necessarily an incorrect translation. The concern is that the short label alone may be confused with treatment effects or effect sizes; do not replace it mechanically. Each other locale still needs independent statistical-language review. Preserve all current dictionary values and the transcription-only review status until that review occurs.


### Beta-regression pseudo R-squared — `pseudoRSquared`

**Context:** The `pseudoRSquared` field in `BetaregResult` and `BetaregSummaryResult` is specifically the squared weighted correlation between the mean-model linear predictor and the response transformed by the selected mean link. It is not McFadden's likelihood-based R-squared. The English label is generic, and the seven locale labels likewise use generic “pseudo R-squared” terminology.

| Locale | Current value |
|---|---|
| ja | 疑似決定係数 |
| fr | pseudo R² |
| de | Pseudo-R² |
| es | pseudo R² |
| zhHans | 伪 R² |
| ko | 의사 R² |
| ptBR | pseudo R² |

No replacement wording is proposed at this stage. The review concern is contextual: make sure the surrounding result-family label identifies beta regression, so users do not infer that the measure is McFadden's R² or a generic variance-explained statistic. Preserve the existing strings pending locale-specific statistical review.


### Meta-analysis study effects — `yi` label

**Context:** The `yi` property is the study-level effect estimate consumed by meta-analysis procedures. Its measure can be a raw difference, standardized effect, log odds ratio, log risk ratio, or another contrast. Ratio measures are stored on the log scale. It is therefore not necessarily a standardized effect size, even though the current English label is “effect sizes”.

| Locale | Current value |
|---|---|
| ja | 効果量 |
| fr | tailles d'effet |
| de | Effektstärken |
| es | tamaños del efecto |
| zhHans | 效应量 |
| ko | 효과크기 |
| ptBR | tamanhos de efeito |

These are established project strings, not independently reviewed replacements. Review whether each locale's usual meta-analysis terminology treats “effect size” broadly enough to include unstandardized and log-scale effect estimates. Do not change the values until each locale is reviewed directly by a statistical-language specialist.


### Model scale parameter / robust residual scale — `scale` label

**Context:** The same `FormatLocale.labels.scale` key is used for the parametric error-distribution scale in `SurvregResult` and `TobitSummaryResult`, and for the estimated robust residual scale in `RlmResult`. It does not refer to a nominal/ordinal measurement scale in these result fields.

| Locale | Current value | Review concern |
|---|---|---|
| ja | 尺度 | May suggest a measurement scale; check whether it also reads naturally for a residual or distribution scale parameter. |
| fr | échelle | Confirm it is understood as a distribution/residual scale parameter in model output. |
| de | Skala | Confirm it is understood as a parameter/estimate of spread rather than a measurement scale. |
| es | escala | Confirm the model-parameter/residual-spread sense is clear in context. |
| zhHans | 尺度 | Check for the same possible measurement-scale reading as Japanese. |
| ko | 척도 | Confirm the residual/distribution-parameter sense in model output. |
| ptBR | escala | Confirm the model-parameter/residual-spread sense is clear in context. |

No replacement terms are proposed without locale-specific review. The surrounding model name and result context should make the intended sense clear; do not translate through another locale.


### Median-unbiased odds-ratio method label — `median-unbiased estimate & mid-p exact CI`

**Context:** This method label is emitted by `oddsRatio()` for a 2 × 2 table. It describes the median-unbiased conditional odds-ratio estimate and its mid-p exact confidence interval; it does not refer to a binomial-proportion estimate. The method selector itself does not repeat “odds ratio”, so the surrounding result context is important.

| Locale | Current value |
|---|---|
| ja | 中央値不偏推定と mid-p の正確な信頼区間 |
| fr | estimation médianement sans biais et IC exact mid-p |
| de | median-unverzerrte Schätzung und exaktes mid-p-KI |
| es | estimación mediana insesgada e IC exacto mid-p |
| zhHans | 中位数无偏估计与 mid-p 精确置信区间 |
| ko | 중앙값 불편추정과 mid-p 정확 신뢰구간 |
| ptBR | estimativa medianamente não viesada e IC exato mid-p |

No replacement strings are proposed. Review whether the surrounding odds-ratio result context is sufficiently clear in each locale; do not infer that this is a generic median-unbiased estimate or a binomial interval.


## Japanese API documentation corroboration (Japanese locale only)

The following checks use the Japanese API descriptions as evidence for Japanese terminology only. They do not establish the correctness of any other locale and do not change runtime dictionaries.

- `spectralPhase`: `docs/ja/api/time-series.json`, `SpecResult.phase#summary`, explicitly uses 「位相」 for the spectral phase field. This supports 「位相」 as the Japanese candidate against the current format label 「段階」.
- `binomCIUpperSided`: `docs/ja/api/hypothesis-tests.json`, `BinomCIOptions.sides#summary`, defines `right` as 「上側の限界のみ」. This confirms that the option means the upper one-sided limit, not a spatial right direction.
- `medianUnbiasedMidPInterval`: `docs/ja/api/hypothesis-tests.json`, `oddsRatio#summary`, explicitly places the median-unbiased estimate and mid-p exact interval under the 2 × 2 odds-ratio method and identifies the conditional noncentral hypergeometric distribution.
- `pseudoRSquared`: `docs/ja/api/regression.json`, `BetaregResult.pseudoRSquared#summary`, describes the squared (weighted) correlation of the linear predictor and link-transformed response, matching the implementation-specific glossary definition.
- `effects`: `docs/ja/api/linear-models-and-anova.json`, `LmFormulaResult.effects#summary`, describes the weighted-fit effects as Q'y, one per nonzero-weight row. This corroborates the result-field referent; it does not by itself resolve whether the short display label 「効果」 is sufficiently clear to users.

These are source/documentation consistency checks, not independent linguistic review. Keep the current strings and review status unchanged until a language-specific review approves a change.
