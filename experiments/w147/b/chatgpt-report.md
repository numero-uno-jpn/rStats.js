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
