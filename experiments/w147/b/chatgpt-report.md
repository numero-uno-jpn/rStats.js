# 1.47.0 implementation report — ②

## C1 — glmSummary fit statistics
- Check: pending; the external check has not yet been run.
- Changed: `src/models/glm.ts`, `src/format/families.ts`, `src/format/locale.ts`, `src/format/ja.ts`, and the 1.47.0 Unreleased section of `CHANGELOG.md`.
- `GlmSummary` now copies `family`, `nullDeviance`, `dfNull`, `deviance`, `aic`, and `iter` from the original fit; no fit statistic is recomputed from the scaled summary view. The formatter adds dispersion, null/residual deviance and df, AIC, and Fisher-scoring iterations after the coefficient table. Quasi-family NaN AIC is rendered as `NA`.
- Example: EN “Null deviance: 13.460 on 9 df; residual deviance: 13.415 on 7 df”; JA “帰無逸脱度: 13.460 (自由度 9)、残差逸脱度: 13.415 (自由度 7)”.
- Choice WC1: followed the recommended additive fit-metadata copy into the summary rather than requiring callers to display fit and summary separately.
- Clean-room confirmation: used only repository implementation/design/reference material; no R, R-package, or GPL source code was read, recalled, quoted, or reproduced.


## B — APA report and check-1 corrections
- Check-1 base: `cb866567f27e6b6e50445be15f31ad2b6ca7aa7d` (the report's initial implementation was based on `270e0fb7a`).
- Corrected all six reported test failures:
  - Timepoints display test now compares the rendered `NA` count with the actual missing cells in both result matrices; the generated example has more than the single terminal missing cell per row.
  - Confidence-interval tests now expect the formatter's mathematical minus sign (`−∞`), not an ASCII hyphen.
  - ANOVA effect-size confidence levels stored as proportions are converted to percentages in the report; open infinite endpoints are rendered with parentheses.
  - The locale test now checks APA's leading-zero omission for p-values (`.021`).
- Corrected all six TypeScript diagnostics:
  - Removed four duplicate properties from the English format-message dictionary.
  - Narrowed the regression coefficient vector before indexing it in the filter callback.
  - Declared the locale test cases as string tuples so each locale tag is a definite string.
- Static review: the changes address the diagnostics and assertion causes recorded in `check-1-tsc.txt` and `check-1-failures.json`. The local typecheck and test suite have not been executed in this connector session; the next external check should rerun both.


## B — check-3 corrections
- Check-3 base: f4b688c2f48233dc22512f4d619053c6c20c671e.
- Corrected the single APA report test failure. Its paired t-test fixture supplied parameter: 9 but omitted parameterName: "df"; the formatter intentionally includes degrees of freedom only when the result identifies the parameter as df. Added the missing metadata to the fixture rather than weakening the formatter's shape check.
- Translated all 24 newly reported Japanese API entries: output.json (14), generalized-linear-models.json (6), meta-analysis.json (1), survival-analysis.json (1), and other.json (2). Only the ja values were changed.
- Translation self-check: all 24 entries are non-empty; all five touched API files have zero untranslated and zero stale entries; code placeholders, {@link} tags, and inline-code tokens match the English source for all 24 entries.
- New terminology chosen: “effect scale” → 「効果尺度」 (distinguishes the measure's scale from its numerical estimate); “refitted step” → 「再当てはめ段階」 (describes each influence-refit iteration); “citation style” → 「引用形式」 (the reporting convention, not a bibliographic citation itself); “confidence limits” → 「信頼限界」 (the lower and upper limits of the interval).
- The TypeScript typecheck and full Vitest suite were not executable through the available GitHub connector in this session. The external check should rerun them; no passing test result is claimed here.


## C2 / C3 / C5 — check-5 follow-up
- Check-5 base: 40e9fddb594efb5e8f7798c0073c28b8095a53e0.
- Source review found the requested production behavior already present at the supplied base, so no duplicate implementation or behavioral rewrite was introduced:
  - C2: `timepoints()` selects the last corner at or before the requested time and returns NaN before time zero or after each curve's final follow-up; the formatter renders NaN as `NA` in separate estimate and variance tables.
  - C3: `metacum()` carries the usable-study count `k`; the influence-table formatter displays heterogeneity statistics only for rows with k >= 2 and uses `.` for tau², tau and I² otherwise.
  - C5: `exponentiate` supports `auto`, `always` and `never`; `backtransf: true` maps to `auto`, `false` to `never`, and conflicting options are rejected. The shared transform is applied in the meta-summary, influence, subgroup and trim-fill layouts.
- Strengthened `test/format-w147.test.ts` to assert: exact timepoints table columns and row counts; NA in all out-of-range cells including times before zero and beyond follow-up; all three heterogeneity cells are `.` for k=1 and populated for k=2; numeric exponentiation for auto ratio measures and always non-ratio measures; untransformed values for never; legacy alias true/false semantics; and transforms in influence, subgroup and trim-fill layouts.
- Static review checked the algorithm and display path against both supplied print references. The GitHub connector in this session does not provide a way to run the local TypeScript compiler or Vitest; these newly strengthened assertions still require an external run. No new passing test result is claimed.
