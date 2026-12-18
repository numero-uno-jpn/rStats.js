# Network meta-analysis terminology audit: treatment and TE

## Scope

This audit traces the glossary concepts `treatmentNetworkMetaAnalysis` and `treatmentEffectTE` against the implementation and Japanese API descriptions. The purpose is to distinguish the intervention being compared from the effect estimate of that comparison, and to document inconsistencies without changing runtime locale dictionaries or API translation JSON.

## Implementation meaning

In `src/meta/netmeta.ts`:

- `NetmetaResult.trts` contains the treatment names in the network.
- `treat1` and `treat2` identify the first and second treatment in each direct study contrast.
- `TE` contains the direct contrast estimates, each comparing `treat1` with `treat2`.
- `seTE` contains the standard errors corresponding to those direct contrast estimates.
- `TE.common` and `TE.random` contain common-effect and random-effects network estimates in treatment-by-treatment matrices.
- `TE.direct.common` and `TE.direct.random` contain direct (pairwise) estimates.
- `referenceGroup` is the reference treatment in the network.

Thus, **treatment** is the intervention arm/node; **TE** is the numerical effect contrast comparing two treatments. TE is on the effect-measure scale chosen for the analysis. It may be a log ratio, a risk difference, a mean difference, or another measure. It is not automatically a standardized effect size.

## Japanese API evidence

The checked-in `docs/ja/api/meta-analysis.json` contains an inconsistent translation pattern:

| API record | English wording | Current Japanese wording |
|---|---|---|
| `netmeta#@param TE` | Direct treatment-effect estimates comparing treat1 with treat2 | 「直接の処理効果の推定値」 |
| `netmeta#@param options` | Reference treatment | 「基準の処理」 |
| `netmeta#@param treat1` | First treatment label | 「1 つ目の処理のラベル」 |
| `netmeta#@param treat2` | Second treatment label | 「2 つ目の処理のラベル」 |
| `NetmetaResult.treat1/treat2` | First/second treatment of each contrast | 「治療」 |
| `NetmetaResult.trts` | Treatment names | 「治療名」 |
| `NetmetaResult.referenceGroup` | Reference treatment | 「参照治療」 |
| `NetmetaResult.TE` | Contrast estimates (treat1 versus treat2) | 「対比の推定値」 |
| `NetmetaResult.TE.common/random` | Network estimates (row treatment versus column treatment) | 「行の治療 対 列の治療」 |
| `TreatmentMatrix.rows/cols` | Row/column treatment names | 「行/列の治療名」 |
| `pairwise.treat1/treat2` | First/second treatment of each contrast | 「治療」 |

This is a real within-domain terminology inconsistency, not a difference between unrelated APIs. The existing Japanese API glossary already distinguishes network-meta-analysis treatment from block-design `treatment` and `treatment contrasts`, which use 「処理」.

## Locale dictionary values for the glossary concepts

The current `FormatLocale.terms` dictionaries have these values:

| Locale | `treatment` | `TE` |
|---|---|---|
| ja | 処理 | 効果量 |
| fr | traitement | effet du traitement |
| de | Behandlung | Behandlungseffekt |
| es | tratamiento | efecto del tratamiento |
| zh-Hans | 处理 | 效应量 |
| ko | 처치 | 효과 크기 |
| pt-BR | tratamento | efeito do tratamento |

French, German, Spanish, and Portuguese explicitly render TE as a treatment effect. Japanese, Simplified Chinese, and Korean currently use terms that can be interpreted as generic effect size. This is potentially misleading because a treatment-effect contrast need not be standardized.

## Terminology assessment

### treatment

For network meta-analysis, treatment is an intervention arm/node. In clinical network meta-analysis, 「治療」 is natural and is already used in several Japanese API descriptions. 「介入」 is broader and may be more suitable if the API intentionally covers interventions that are not treatments in the clinical sense.

Do not normalize the same English word in every statistical domain: block-design `treatment` and `treatment contrasts` have an established Japanese 「処理」 translation and are a separate concept.

### treatment effect (TE)

TE is a contrast estimate on the chosen effect-measure scale. It is not synonymous with “effect size” when that phrase is understood as a standardized effect size such as Cohen's d or Hedges' g.

For Japanese, 「治療効果」 is a direct candidate for clinical network meta-analysis; 「介入効果」 is a broader candidate. The existing API phrase 「処理効果」 is internally consistent with the current locale dictionary but conflicts with the treatment wording used in other records. For Chinese and Korean, the current terms should be reviewed by a domain-language reviewer before proposing exact replacements; the key issue is the distinction between treatment effect and standardized effect size.

## Dataset changes in this audit

The English notes for `treatmentNetworkMetaAnalysis` and `treatmentEffectTE` in `docs/translation-glossary.json` were expanded to record:
- the intervention-arm meaning of treatment;
- the direct-contrast meaning and measure-dependent scale of TE;
- the Japanese API inconsistency;
- the distinction from standardized effect size;
- candidate Japanese renderings without declaring them approved translations.

All eight current translation values and all runtime files remain unchanged. Both entries retain `transcribed-not-independently-reviewed`. This is a source-grounded terminology audit, not independent native-speaker review.

## Recommended next step

Prepare a separate, narrowly scoped Japanese terminology proposal for the API descriptions and the `ja` FormatLocale entry, including all affected records and a search for the block-design uses that must remain 「処理」. Do not change the runtime dictionary or API JSON as part of this glossary-only branch. Obtain language/domain review for the Chinese and Korean TE terms before proposing replacements.
