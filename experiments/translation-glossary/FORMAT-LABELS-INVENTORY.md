# FormatLocale.labels source inventory

- Source files: `src/format/locale.ts` (English) and the seven locale dictionaries `ja.ts`, `fr.ts`, `de.ts`, `es.ts`, `zh.ts`, `ko.ts`, and `pt.ts`.
- Key counts: en 698; ja 715; fr 715; de 715; es 715; zhHans 715; ko 715; ptBR 715.
- Union of keys: **724**.
- All seven non-English dictionaries have the same **715** keys.
- The English dictionary has 9 keys not present in the non-English dictionaries; the non-English dictionaries have 26 additional keys not present in the English dictionary.
- The current glossary contains 82 selected label concepts: 63 explicit English label values and 19 translation-only identity-fallback keys. This is a selected concept subset, not a complete key inventory.

## English-only keys (present in `locale.ts`, absent from all seven translated maps)

- `aic` → `AIC`
- `AIC` → `AIC`
- `bic` → `BIC`
- `BIC` → `BIC`
- `alpha` → `alpha`
- `beta` → `beta`
- `auc` → `AUC`
- `lambda` → `lambda`
- `Q` → `Q`

These may be symbols/abbreviations intended to remain unchanged, but fallback behavior and displayed capitalization should be checked before treating omission as intentional.

## Translation-only keys (present in all seven non-English maps, absent from English `locale.ts`)

- `times` → source falls back to the property key itself in English
- `note` → source falls back to the property key itself in English
- `notes` → source falls back to the property key itself in English
- `strata` → source falls back to the property key itself in English
- `seasonal` → source falls back to the property key itself in English
- `points` → source falls back to the property key itself in English
- `trend` → source falls back to the property key itself in English
- `stress` → source falls back to the property key itself in English
- `band` → source falls back to the property key itself in English
- `term` → source falls back to the property key itself in English
- `start` → source falls back to the property key itself in English
- `adjusted` → source falls back to the property key itself in English
- `inference` → source falls back to the property key itself in English
- `lag` → source falls back to the property key itself in English
- `component` → source falls back to the property key itself in English
- `stratum` → source falls back to the property key itself in English
- `phase` → source falls back to the property key itself in English
- `proportion` → source falls back to the property key itself in English
- `length` → source falls back to the property key itself in English
- `series` → source falls back to the property key itself in English
- `period` → source falls back to the property key itself in English
- `error` → source falls back to the property key itself in English
- `iteration` → source falls back to the property key itself in English
- `exact` → source falls back to the property key itself in English
- `deviation` → source falls back to the property key itself in English
- `remainder` → source falls back to the property key itself in English

These keys have no explicit English display string in `locale.ts`. Before adding them to the glossary, inspect the corresponding result-property call sites to establish the exact English concept and context.

## Audit guidance

- Do not assume that key names are always equivalent to user-visible English labels.
- Do not infer the meaning of generic keys such as `term`, `series`, `component`, `phase`, or `error` without their result layout.
- Do not flag an untranslated abbreviation as an error merely because the locale map omits it; verify intended fallback and capitalization.
- For each selected entry, preserve exact source key, exact English display value (or explicit identity fallback), and exact locale values.


## Fallback behavior and remaining generic keys

The renderer's `label()` in `src/format/render.ts` resolves a label in this order: the selected locale's exact key, the English locale's exact key, the selected locale's trimmed key, the English trimmed key, then the raw property name. Therefore the nine English-only keys are not automatically missing translations: the seven non-English locales fall back to the English display labels (for example, `aic` -> `AIC`, `auc` -> `AUC`). This preserves the intended English abbreviation/capitalization and should not be flagged as a translation defect.

The seven translation-only keys not selected as glossary concepts were inspected against API property descriptions and are deliberately left out of the concept glossary:
- `note`, `notes`: explanatory notes attached to power-analysis or estimated-marginal-means results; generic presentation labels.
- `start`: context-dependent initial values or starting times across model-fitting and survival APIs; not one stable statistical concept.
- `adjusted`: a generic adjective for adjusted contrasts or adjusted p-values; the target of adjustment is context-specific.
- `inference`: an output grouping for iid representations and standard errors in ROC/diagnostic results, not a reusable label for statistical inference itself.
- `length`: JavaScript array length in `MixedSimulations`, not a statistical concept.
- `exact`: a Boolean/result flag indicating whether a p-value is exact; the relevant concept is already covered by the test's exact/approximate method context.

These exclusions are intentional scope decisions, not untranslated items.


## Same English display text, distinct label concepts: `frequency` and `freq`

The English labels map contains both `frequency: "frequency"` and `freq: "frequency"`, but their result contexts differ:
- `frequency` is a frequency count in descriptive/categorical summaries.
- `freq` is the spectral-frequency coordinate returned by `spectrum()` and `cpgram()`, measured in cycles per unit time.

The current non-English values for `freq` duplicate the frequency-count translations. This is a semantic mismatch in ja/fr/de/zhHans/ko (and a context distinction worth preserving in all locales). The glossary now has separate `frequency` and `spectralFrequency` concepts; see `TRANSLATION-REVIEW-CANDIDATES.md`. Do not merge them merely because the English display text is identical.

## Same English display text, distinct mixed-model concepts: `varCorr` and `ranef`

Both keys display as “random effects” in English, but the mixed-model result properties are different:
- `varCorr`: variance/correlation parameters for each random-effects term (standard deviations and correlation matrices);
- `ranef`: group-level conditional modes/estimates of random effects.

The current locale values are identical in six locales; Simplified Chinese already gives `varCorr` a more specific variance-covariance label. The glossary now records separate `randomEffectsVarianceComponents` and `randomEffectsConditionalModes` concepts. Candidate wording is documented in `TRANSLATION-REVIEW-CANDIDATES.md`; no locale dictionary was changed.

## Study labels versus study counts

The `studlab` property is a string array of study labels/identifiers attached to meta-analysis results (`src/meta/studlab.ts`). Its English label is “studies”, which can be confused with a numeric count. The glossary now has a separate `studyLabels` concept; candidate locale wording is recorded in `TRANSLATION-REVIEW-CANDIDATES.md`.

The separate legacy key `k.all` also displays as “studies”, but no current built-in result producer was found during the source scan. It remains outside the concept glossary unless a real producer is identified.

## Duplicate display texts: when to split concepts

Not every duplicate English label requires a separate concept. Keys such as `pValue`/`pval`/`pvalue`, `cor`/`correlation`, `nobs`/`nObs`, and `lower`/`lwr` are spelling/alias variants of the same broad statistical quantity. They should not be split merely because the source property names differ.

The glossary splits concepts when the underlying result objects differ in a way that changes interpretation (frequency count versus spectral frequency; random-effects covariance parameters versus conditional estimates; study labels versus a numeric study count). Keep this semantic criterion rather than mechanically creating one glossary concept per label key.

## Fixed effects and their related result fields

The `fixef` property contains fixed-effect coefficient estimates in `lmer`/`glmer`; `fixefNames` contains the corresponding design-matrix column names and `coefTable` contains the coefficient table. These are related representations of the fixed-effects part of the model, not the same object as random-effects variance components or group-level conditional estimates. The glossary now records the fixed-effects concept separately from `varCorr` and `ranef`.

## Potential gaps: `AliasResult.complete` and `AliasResult.partial`

A source-based audit found that `AliasResult.complete` and `AliasResult.partial` are object properties, so generic formatting uses label lookup rather than term lookup. `complete` is absent from all labels maps (it exists only in non-English terms maps); `partial` is absent from both labels and terms in all locales. Neither property currently has a label translation. See [FORMAT-LABEL-GAP-ALIAS-COMPLETE.md](FORMAT-LABEL-GAP-ALIAS-COMPLETE.md). This is a candidate narrow runtime issue, not a glossary concept; reproduce both fields and add focused tests before changing code.


## Beta-regression pseudo R-squared

The explicit English label `pseudoRSquared: "pseudo R-squared"` is used by `BetaregResult` and `BetaregSummaryResult`. The glossary now records it as a model-specific concept: `src/models/betareg.ts` computes the squared weighted correlation between the mean-model linear predictor and the response transformed by the selected mean link. This must not be conflated with McFadden's likelihood-based R-squared or treated as a universal formula for pseudo R-squared. The seven locale values were read directly from their own `FormatLocale.labels.pseudoRSquared` entries.


## Adjusted R-squared

The explicit label `adjRSquared: "adjusted R-squared"` is the `LmResult.adjRSquared` field returned by `lm()`. The glossary records the implementation's degrees-of-freedom adjustment and its dependence on the intercept indicator and residual degrees of freedom. It is distinct from the model-specific pseudo-R-squared entry.


## Core meta-analysis result fields: heterogeneity and study inputs

Added source-grounded concepts for six high-value result labels:
- `I2`: Higgins–Thompson I², with an explicit warning that `metagen()` reports a proportion while `rma()` reports a percentage and uses a method-dependent estimator.
- `tau2`: between-study variance, distinct from `tau` (its square root) and `vi` (within-study sampling variance).
- `QE`: residual heterogeneity statistic in meta-regression.
- `QM`: omnibus moderator-coefficient test statistic.
- `yi`: study-level effect estimates, not necessarily standardized effect sizes.
- `vi`: within-study sampling variances of the `yi` estimates.

The exact producers and interpretation limits are recorded in `SEMANTIC-DEFINITION-AUDIT.md`. The locale values for all six labels were transcribed from their exact source keys in the seven non-English dictionaries.


## Higgins–Thompson H and H²

Added separate concepts for the `H` field of `metagen()` and the `H2` field of `rma()`. Although related, their producers and conventions differ: `metagen()` reports H = max(1, sqrt(Q / (k − 1))), while `rma()` reports H² using QE/df for equal-effects fits or (tau² + ṽ)/ṽ for random-effects fits. Do not merge these fields merely because one is the square of the other in a simplified common setting.
