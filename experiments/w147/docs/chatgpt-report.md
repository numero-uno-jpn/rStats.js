# ChatGPT completion report — W2 / W6

## W2-1: Japanese alternative-hypothesis spacing (initial implementation)

- Changed `src/format/render.ts`: a small language-independent edge-spacing helper is applied only to the Japanese `name` placeholder. It inserts a space only when the first or last character is an ASCII letter or digit; Japanese names remain unchanged.
- Added regression cases in `test/format-w147.test.ts` for ASCII at the right edge, ASCII at the left edge, and Japanese-only names, plus a non-Japanese locale guard.
- Check: awaiting the user's `experiments/w147/docs/check-<番号>.md`; tests were not run here.
- Clean-room confirmation: no R, R package, or GPL source was read, recalled, copied, displayed, or quoted. Only this repository's files were used.

## W6-7 and W6-10: rstats-ui (first pass)

- Repository: `numero-uno-jpn/rstats-ui`, branch `chatgpt/ui-147`, pushed HEAD `4c2ffb1246cc0cb3dbd4317ee1c1511c59532d06`.
- `src/columnScales.ts`: numeric columns containing exactly 0 and 1 now include `nominal` as a possible scale and have low certainty. A nominal-only control therefore leaves the candidate selectable as unknown instead of ruling it out.
- `test/column-scales146.test.ts`: updated the 0/1 inference expectations and added the nominal-only regression case.
- `examples/ui-generated-app/README.md`: removed the stale statement that the `lmerAnova` / `glmerAnova` forms were absent. A follow-up self-review found a second stale paragraph, which was also corrected in UI commit `b8f874e4c1bcd72e9dc608c0f2b7bee8fe98d26b`.
- Check: awaiting the user's `experiments/ui-147/check-<番号>.md`; tests were not run here.
- Clean-room confirmation: no R, R package, or GPL source was read, recalled, copied, displayed, or quoted. Only repository files and the supplied project instructions were used.

## W2-2: Printing guide correction

- Updated both English and Japanese tables: an aliased coefficient is printed as `NA`, not `NaN`, in rStats.js (since 1.44.2).
- No executable code changed; documentation only.
- Check: documentation reviewed against the requested 1.44.2 behavior; automated checks not run here.
- Clean-room confirmation: no R, R package, or GPL source was read, recalled, copied, displayed, or quoted.

## W2-3: Japanese API inline-code parity

- Audited the exact inline-code contents, including embedded line breaks, for `ewma`, `qcc`, `ScheffePostHocResult.names`, and `mleConfint`.
- Restored the two formula line breaks in `ewma` and `qcc`; removed the two Japanese-only code spans in `ScheffePostHocResult.names`; restored the line break inside `method:\n"spline"` for `mleConfint`.
- Parsed the three edited JSON files and compared the ordered inline-code sequences: all four entries now match English exactly.
- Check: JSON parsing and inline-code parity verified; the API translation test suite was not run here.
- Clean-room confirmation: only repository JSON and the supplied translation rules were used; no R or GPL source was read, recalled, copied, displayed, or quoted.

## W2-4: API glossary candidates

- Added 85 consolidated entries to `docs/ja/api-glossary.md`; repeated candidates were merged and existing terms were not duplicated.
- Marked 7 decisions `(要確認)`: person-time, inactive component, inactive treatments, transition (width, midpoint), wave (column), matched set, and training prefix.
- Did not add candidates already covered by the glossary or an existing equivalent: coincident birthdays, distribution mode, trend (use the existing slope translation), heterogeneity, the repeated person-time and dissimilarity candidates, support (already 台), transition (merged), and seasonal frequency (merged with seasonal period).
- Check: candidate count and glossary table were reviewed; no automated translation test was run here.
- Clean-room confirmation: no R, R package, or GPL source was read, recalled, copied, displayed, or quoted.

## W2-5: Format dictionaries and untranslated fixture

- Translated `npar` in all six additional locales and changed Chinese `df` to 自由度; translated Spanish and Portuguese `offset` and `taper`.
- Added the 18 requested terms to the seven non-English format dictionaries; the shared English dictionary remains the fallback. Added the six remaining labels (`rating`, `treatment`, `kept`, `internal`, `pivot`, `spec`) to the shared English labels and all seven non-English dictionaries.
- Removed those 18 terms and 6 labels from `format-untranslated.json`. Static audit confirmed all requested keys exist in each locale and none remain in the fixture.
- Kept Spanish `variables`, `control`, `singular`, `total` and Portuguese `singular`, `total` in their existing forms because these are valid standard cognates in those languages; German `df` remains the customary abbreviation.
- Check: static key/fixture audit completed; format dictionary tests were not run here.
- Clean-room confirmation: only this repository's dictionaries, fixtures, and glossary were used; no R or GPL source was read, recalled, copied, displayed, or quoted.

## W2-6: Accuracy tolerances by area

- Replaced the catch-all row with separate rows for GLM, other regression models, mixed models, survival, meta-analysis, multivariate analysis, time series, smoothing, and estimated marginal means.
- Recorded the test-specific ranges and named exceptions from the corresponding tests (including NLS/MLE stopping differences, Paule-Mandel/EB, ill-conditioned cmdscale, Sammon, ARIMA forecasts, and transformed emmeans).
- Check: tolerance values were cross-checked against the named test sources; tests were not run here.
- Clean-room confirmation: only repository documentation and test files were inspected; no R, R package, or GPL source was read, recalled, copied, displayed, or quoted.

## W6-8 and W6-9: rstats-ui follow-up

- W6-9: added Simplified-Chinese punctuation normalization in `src/i18n.ts`: full-width parentheses and colon become half-width, while inline-code spans are preserved. Added a regression test in `test/ui-i18n.test.ts`.
- W6-8 remains blocked: a recursive listing of the complete `chatgpt/ui-147` tree contains no `prop.mjs`. The log describes the `cohenES` sig-02 round-trip, but without the script or its exact assertion it is not safe to guess whether the intended correction is in the probe or the argument/default semantics.
- Check: W6-9 source and test were reviewed statically; tests were not run here. W6-8 has not been changed.
- Clean-room confirmation: only the rstats-ui repository and its committed log were used; no R or GPL source was read, recalled, copied, displayed, or quoted.

## Verification gate and remaining blocker

- Neither `experiments/w147/docs/check-1.md` nor `experiments/ui-147/check-1.md` is present on its branch. As instructed, no test pass is claimed; the owner-side typecheck and test runs remain outstanding.
- W6-8 cannot be safely changed until the missing `prop.mjs` (or its exact assertion and intended behavior) is available.
- rstats-ui branch head at this report update: `ed0d1ac8c8154957ee5a00ff13d26f6372ce2be4`.
- Clean-room confirmation: no R, R package, or GPL source was read, recalled, copied, displayed, or quoted.

## Follow-up: check-1, W6-8 disposition, and zh-Hans punctuation

- Answered rStats.js check-1 at user commit `24107e42245494b0ff6ba80f4d0d6fc35bfab8f9`: typecheck 0; the four format test failures were stale expected translations/output and were updated by the user. No claim is made that a post-fix test run was performed in this session.
- Answered rstats-ui check-1 at user commit `9f9004ac4556ef8e8eaf8b1493f7622641275a09`: typecheck 0 and 193/193 tests passed; browser tests were not run.
- W6-8 is closed without a code change as directed: omitting `test` and explicitly passing its default `"p"` produce the same call. The prior blocker note above is superseded by this disposition.
- `src/format/zh.ts`: replaced all 10 full-width opening parentheses, 10 closing parentheses, and 23 full-width colons with half-width `()` and `:`. No other dictionary values or source files were changed for this item.
- Test expectation impact: `test/formatLocales.test.ts` has a per-locale output snapshot in `test/__snapshots__/formatLocales.test.ts.snap`; the zh-Hans snapshot's rendered punctuation will change. The user asked that changed expectations be reported, not edited, so the snapshot was left untouched. No other test expectation was identified as directly asserting these strings.
- Check: static scan confirms zero remaining `（`, `）`, or `：` in `src/format/zh.ts`; tests not run here.
- Clean-room confirmation: only repository dictionaries, tests, and reports were inspected; no R, R package, or GPL source was read, recalled, copied, displayed, or quoted.

## Full dictionary review: zh, ko, es, de, fr, pt

Each complete locale file (`labels`, `messages`, `terms`, and `explain`) was read from beginning to end. The following counts are changed dictionary entries, not changed lines.

- **zh (10):** corrected `logistic` from the incomplete “逻辑” to “逻辑斯蒂”; corrected `nuisanceParameter` from “局外参数” to “干扰参数”; clarified null deviance as “零模型偏差”; improved the true-parameter hypothesis messages and the `varCorr` label.
- **ko (12):** corrected `nuisanceParameter` from “장애 모수” to “방해 모수”; used the statistical term “산포 모수” for dispersion rather than “분산 모수”; corrected sampling variance to “표집분산” and spline knots to “절점”; made the random-effects model wording consistent.
- **es (8):** expanded `alternative` to “hipótesis alternativa”; clarified the asymptotic confidence-limit labels; corrected sampling variance to “varianzas de muestreo”; changed the statistical range from “amplitud” to “rango”.
- **de (5):** corrected median-unbiased to “median-unverzerrte Schätzung”; changed “fixierte Komponenten” to the natural “feste Komponenten”; corrected the singular standard-deviation label and clarified survival as “Überlebensfunktion”.
- **fr (6):** corrected “composantes fixées” to “composantes fixes”; clarified both asymptotic confidence limits; corrected median-unbiased to “médianement sans biais”; repaired the incomplete covariance-source label.
- **pt (8):** corrected “componentes fixados” to “componentes fixos”; clarified both asymptotic confidence limits; corrected sampling variances to “variâncias de amostragem”; improved the convergence and log-scale standard-error labels; corrected median-unbiased wording.
- Static validation: all six files retain the same 107 message keys as the English dictionary, with no missing or extra keys and no placeholder mismatches. The Chinese file has zero remaining full-width parentheses or colons.
- Test impact: `test/__snapshots__/formatLocales.test.ts.snap` contains locale-specific formatted output and is expected to change for the revised translations (and for zh punctuation). The user authorized edits to locale files and reports only, so snapshots and tests were not modified or run here.
- Clean-room confirmation: only the repository's format dictionaries, English dictionary, tests, and report were used; no R, R package, or GPL source was read, recalled, copied, displayed, or quoted.
