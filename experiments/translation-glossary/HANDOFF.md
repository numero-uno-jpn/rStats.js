# Glossary branch handoff

## Current repository state

- Repository: `numero-uno-jpn/rStats.js`
- Working branch: `chatgpt/statistical-glossary`
- Last verified work HEAD before this handoff refresh: `97c4aab4af17f77aac1baf36a482b74a174faf2a`; this handoff refresh itself will be a subsequent commit. Recheck the live branch ref before writing.
- Last verified base comparison before this handoff refresh: 632 commits ahead / 3 behind `chatgpt/w147-c1`; merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`.
- No merge, rebase, or pull request.
- This branch is a terminology/reference branch. Do not change runtime source, locale dictionaries, API translation JSON, generated files, or tests here.
- Recheck the live branch ref and compare it with the base before every write.

## Governing language and architecture policy

- English is the development and source language.
- Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese are equal-status peer locales. Never translate one locale through another.
- Existing locale strings are faithfully transcribed evidence, not proof of semantic correctness.
- Keep `reviewStatus: "transcribed-not-independently-reviewed"` until genuine independent linguistic/statistical review has occurred.
- The glossary is an audit/reference layer, not a runtime source of truth.
- Prefer selective commonality. Do not unify FormatLocale, warning, report, and API translation systems merely for centralization. Preserve partial custom FormatLocale dictionaries and their existing fallback behavior.
- Read `I18N-FOUNDATION-DESIGN.ja.md` and `I18N-ARCHITECTURE-AUDIT.ja.md` before proposing any architecture/runtime change.

## Current dataset

`docs/translation-glossary.json` is schema version 2.

- 248 concepts: 82 result-property labels and 166 statistical/model-output terms.
- 49 exact source variants, attached to existing concepts.
- 241 total `FormatLocale.terms` keys: 166 primary concepts + 49 variants + 26 deliberately unselected keys.
- All 8 language values are populated for each selected concept and variant.
- All 248 primary entries and 49 variants have all seven exact non-English translation source paths.
- A fresh structural recount found no duplicate IDs/term keys, no primary/variant overlap, and no missing definitions, contexts, language values, or source paths.
- All selected source keys and locale values were statically compared with their source dictionaries in the previous coverage pass: 0 missing values and 0 mismatches.
- The seven non-English format dictionaries each contain 241 term keys and 715 label keys. A fresh full comparison across 248 concepts and 49 variants (2,376 language values) found zero missing values and zero source mismatches; the validator itself remains unrun.
- All records remain transcribed, not independently reviewed.

Do not treat the static source comparison as semantic review, runtime verification, or a successful execution of `validate.mjs`.

## Latest semantic corrections

- Model ANOVA semantics: `analysisOfVariance` now distinguishes single-fit term tests from multi-fit nested-model likelihood-ratio comparisons and no longer implies that every `anova()` table partitions total variation. ML refitting, nesting checks, LR statistic/df/p-value, and non-nested AIC/BIC behavior are documented in the semantic audit and WORKLOG.

- Linear mixed-model degrees of freedom: `df` now warns that `lmerSummary()`/`lmerAnova()` use contrast-specific Satterthwaite approximations, not necessarily integer residual df; the coefficient formula and joint-test handling are documented in `SEMANTIC-DEFINITION-AUDIT.md` and WORKLOG.

- Repeated-measures corrections: Greenhouse–Geisser epsilon `tr(A)^2 / (p tr(A^2))`, Huynh–Feldt estimate and its cap/fallback, and the distinct computability conditions for epsilon corrections versus Mauchly's W are now recorded in `SEMANTIC-DEFINITION-AUDIT.md` and WORKLOG. No GG/HF glossary concept was added because the current selected source-key inventory does not establish a separate term entry.

- Mauchly's test of sphericity: the covariance null on the specified orthonormal contrast space, normalized-determinant W statistic, general M/X subspace, optional between-group residualization, asymptotic corrected p-value, and distinction from Greenhouse–Geisser/Huynh–Feldt degrees-of-freedom corrections are now explicit. See the latest WORKLOG entry and `SEMANTIC-DEFINITION-AUDIT.md`.

The latest source-grounded audits corrected or clarified:
- `relativeEffect`: the source formula `P(X < Y) + 0.5 P(X = Y)` means Y exceeds X, plus half the tie probability; the previous prose reversed the inequality.
- `meanDifference` and `aucDifference`: the sign/order is explicit (x minus y; roc1 minus roc2).
- confidence interval/level, standard error/deviation, residual standard error, odds ratio, event rate, and rate ratio: definitions now distinguish coverage, sampling uncertainty, data dispersion, odds, exposure, and numerator/denominator order.
- `pseudomedian`: defined through the median of Walsh averages used by the signed-rank implementation.
- `differenceInPseudoMedian`: glossary concept is now named `Hodges-Lehmann location estimate`; its definition distinguishes independent-sample pairwise differences, paired differences, and one-sample pseudomedian.
- `effects`: the `LmFormulaResult.effects` field is the QR-transformed response vector `Q'y`, not a generic treatment effect, effect size, contrast, or coefficient vector; locale wording is flagged for independent review.
- `coefficients`: model-matrix parameter estimates, with coding/parameterization-dependent interpretation; in GLMs ordinarily on the linear-predictor scale, and not automatically marginal or causal effects.
- Levene/Brown–Forsythe, Fligner–Killeen, and Bartlett: definitions now distinguish the centering choice, rank/normal-score robust construction, and Bartlett's independent-normal-population assumption.
- Mood and Ansari–Bradley: scale-test definitions now identify their pooled-rank score constructions and distinguish scale ratios from location/mean contrasts.
- `commonOddsRatio`: the Mantel–Haenszel 2 × 2 × K estimate and exact conditional MLE are distinguished; table orientation and the common-effect interpretation are explicit.
- `pseudoRSquared`: added as a beta-regression-specific squared weighted correlation between the mean linear predictor and the link-transformed response; explicitly distinguished from McFadden's likelihood-based R-squared.
- `adjRSquared`: added with the `lm()` implementation's degrees-of-freedom adjustment, including intercept and residual-rank conventions; distinguished from pseudo-R-squared.
- `rSquared`: the `lm()` definition now records centered weighted/unweighted model sum of squares with an intercept and the uncentered fitted-sum-of-squares convention without one.
- `scale`: the result label is documented as the `survreg`/Tobit error-distribution scale or the `rlm` robust residual scale, not a generic measurement scale; locale wording is flagged for context review.
- Exact binomial and Fisher tests: two-sided probability-ordering p-values are distinguished from central mid-p tests; Clopper–Pearson interval construction is identified separately.
- ROC bootstrap and Venkatraman methods: paired/unpaired and stratified resampling units, AUC-versus-whole-curve targets, statistics, and permutation schemes are explicit.
- Exact conditional Cochran–Mantel–Haenszel: the conditional distribution of the sum of stratum (1, 1) cells, probability-ordering two-sided p-value, common-OR conditional MLE, and 2 × 2 × K/integer-count limits are explicit.
- G-tests: likelihood-ratio formulas, degrees of freedom, and the distinct Williams (statistic scaling) versus Yates (count adjustment) corrections are documented for independence and goodness of fit.
- Pearson chi-squared: goodness-of-fit versus independence formulas, Yates correction, simulated fixed-margin/multinomial p-values, and Campbell's N−1 option are distinguished.
- McNemar: full off-diagonal symmetry for multi-category tables is distinguished from 2 × 2 marginal homogeneity; the 2 × 2-only continuity correction and asymptotic reference are explicit. Stuart–Maxwell is separately defined as marginal homogeneity with df K−1, not full symmetry. Cochran's Q is documented as the tie-corrected Friedman test for repeated binary outcomes in a complete-block design. Quade's block-range weighting and F reference are distinguished from Friedman's chi-squared statistic. Page's test now records its ordered alternative, rank-sum statistic, continuity correction, and normal reference. Williams and Shirley–Williams now distinguish the parametric common-variance procedure from the nonparametric re-ranking/permutation procedure.
- `sampleSize` versus `nobs`: planned/calculated design size is distinguished from the realized number of rows/observations used by an analysis.
- `medianUnbiasedMidPInterval`: corrected from a binomial-proportion interpretation to the 2 × 2 odds-ratio median-unbiased estimator and mid-p exact interval produced by `oddsRatio()`.
- Japanese API descriptions corroborate five candidate referents (spectral phase, binomCI upper side, odds-ratio mid-p method, beta-regression pseudo R², and linear-model Q'y effects). The established Japanese 「効果 Q'y」 wording is retained as a project convention; this evidence is Japanese-only, not a translation review of other locales.
- Meta-analysis labels `I2`, `tau2`, `QE`, `QM`, `yi`, and `vi` added with producer-specific semantics; I²'s proportion-versus-percent convention and yi's nonstandardized/log-scale cases are explicit. `QM` also records the single-coefficient case, where the sole coefficient (the intercept in an intercept-only model) is tested. Separate `H` and `H2` definitions record their different `metagen()` and `rma()` conventions.

The locale strings, source code, and tests were not changed. Recent audits also clarified rank-biserial/Hodges-Lehmann estimands, model-summary quantities, GLM family variance functions, the Wilcoxon rank-sum location estimate (median of pairwise x-y differences), and null hypotheses for time-series, normality, categorical, and ROC tests. A separate `spectralFrequency` concept now distinguishes the `freq` spectrum coordinate from the `frequency` count label; current locale mismatches are recorded as candidates, not changed. Separate `varCorr` and `ranef` concepts now distinguish random-effects variance/correlation parameters from group-level conditional estimates; their shared English label is flagged for locale review. A `studyLabels` concept clarifies that `studlab` contains study identifiers, not a numeric study count. A `fixedEffects` concept documents the fixed-effect coefficients in mixed models. See `SEMANTIC-DEFINITION-AUDIT.md`, `TRANSLATION-REVIEW-CANDIDATES.md`, and the latest WORKLOG entries.

## Important open findings

1. Continue systematic definition review, prioritizing effect-size/estimand and design-specific test definitions that remain generic or ambiguous.
2. Work through `TRANSLATION-REVIEW-CANDIDATES.md` in small, language-specific batches, including the newly flagged QR-effects label. Keep candidate corrections separate from exact current values; do not use pivot translations or promote review status without independent review.
3. Keep the 26 unselected term keys excluded unless new evidence identifies a built-in result producer and term-render path. The focused recheck of `categorical`, `numeric`, and `interpolate` found no such producer; see `UNSELECTED-TERM-AUDIT.md`.
4. Reproduce both `AliasResult.complete` and `AliasResult.partial` label gaps in a real checkout using the fixture guidance in `FORMAT-LABEL-GAP-ALIAS-COMPLETE.md`. Do not fix runtime code on this branch.
5. Keep validator hardening as a separate, testable tooling change; source metadata patterns and current validator gaps are documented in `SOURCE-METADATA-AUDIT.md`.
6. Obtain a real repository checkout before claiming that the validator, TypeScript compiler, or test suite has run successfully.

## Key reference files

- `docs/translation-glossary.json`, `docs/translation-glossary.md`
- `docs/ja/api-glossary.md`
- `experiments/translation-glossary/PROCEDURE.md`
- `experiments/translation-glossary/WORKLOG.md`
- `experiments/translation-glossary/FORMAT-TERMS-INVENTORY.md`
- `experiments/translation-glossary/FORMAT-LABELS-INVENTORY.md`
- `experiments/translation-glossary/SOURCE-VARIANT-REVIEW.md`
- `experiments/translation-glossary/SEMANTIC-DEFINITION-AUDIT.md`
- `experiments/translation-glossary/TRANSLATION-REVIEW-CANDIDATES.md`
- `experiments/translation-glossary/SOURCE-METADATA-AUDIT.md`
- `experiments/translation-glossary/UNSELECTED-TERM-AUDIT.md`
- `experiments/translation-glossary/DATASET-COVERAGE-VALIDATION.md`
- `experiments/translation-glossary/JAPANESE-TERM-AUDIT.md`
- `experiments/translation-glossary/NETWORK-META-TERMINOLOGY-AUDIT.md`
- `experiments/translation-glossary/FORMAT-LABEL-GAP-ALIAS-COMPLETE.md`
- `experiments/translation-glossary/validate.mjs`

## Next working sequence

1. Continue source-grounded definition review and resolve the highest-impact remaining ambiguities.
2. Review the translation candidates independently by locale; do not use a pivot language or change runtime values without separate approval.
3. Preserve the 26 unselected keys unless new built-in producer/render-path evidence justifies promotion.
4. Reproduce the AliasResult label gap in a real checkout; no runtime fix on this branch.
5. Obtain a real checkout before running or hardening the validator; do not claim unrun tests.
6. Reconcile counts and update WORKLOG/HANDOFF after each substantial batch.

- Regression residuals and influence diagnostics: `residuals` now explicitly describes model- and type-specific discrepancies. The audit distinguishes OLS response residuals; GLM response, working, Pearson, and signed deviance residuals; and Cox score/DFBETA residuals. It also records leverage, Cook's distance, DFBETA/DFBETAS, DFFITS, COVRATIO, GLM's final-IRLS-step basis, and the one-step approximate nature of GLM DFBETA. See the latest regression diagnostics section in `SEMANTIC-DEFINITION-AUDIT.md`. No new glossary concepts or locale changes were made.

- GLM analysis of deviance: the audit now distinguishes sequential one-fit term tests from multi-fit nested-model comparisons, records the family/link/response/weight compatibility requirements and the negative-binomial theta exception, and explains the distinct Chisq/LRT, F, Rao score, and Cp outputs. The `fStatistic` definition now clarifies that a GLM F test need not be a classical mean-square ratio. See `SEMANTIC-DEFINITION-AUDIT.md` and the latest WORKLOG entry.

## Latest continuation checkpoint (2026-12-19)

- Reworked the shared `residuals` definition to make residual type and model family explicit. The semantic audit now distinguishes OLS response residuals; GLM response, working, Pearson, and deviance residuals; and Cox score/DFBETA residuals.
- Added a source-grounded review of leverage, Cook's distance, studentized residuals, DFBETA/DFBETAS, DFFITS, COVRATIO, GLM final-IRLS-step leverage, and one-step approximate GLM DFBETA.
- Added the detailed GLM analysis-of-deviance review: sequential one-fit tests versus multi-fit nested-model comparisons, compatibility conditions, Rao score tests, F/Chisq/LRT/Cp distinctions, and the negative-binomial theta exception.
- Refined `fStatistic` so an F reference distribution is not mistaken for a classical mean-square ratio in GLM analysis.
- Corrected the stale 72-label typo in `PROCEDURE.md`; the dataset has 82 label concepts (63 explicit + 19 identity-fallback).
- Structural recount: 248 entries, 8 languages, 49 variants, no duplicate IDs/term keys, no primary/variant overlap, and no missing definition/context/language values.
- Current review status remains transcription-only for all 248 concepts. No independent linguistic review has been represented as complete.
- Executable validation remains outstanding: attempts to obtain a real checkout were blocked by unavailable GitHub network/DNS from the execution environment. Do not claim `validate.mjs`, TypeScript, or tests passed.
- Latest verified base comparison: 632 ahead / 3 behind `chatgpt/w147-c1`, merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`.
- Sample-moment and test-result definitions: `statistic` and `estimate` now distinguish the observed test statistic from its name/null parameters and the reported parameter estimate from the estimator rule. `skewness` and `kurtosis` now state the e1071 type 3 defaults and the alternative type 1/2 estimators, with excess kurtosis explicit. See the latest section in `SEMANTIC-DEFINITION-AUDIT.md`.
- Descriptive mode and regression coefficients: `mode` now allows tied modes and the all-values-unique case; `intercept` and `slope` now explain coding/link/offset dependence and the GLM linear-predictor scale. See the latest semantic audit section.
