# 1.47.0 implementation report — ②

## C1 — glmSummary fit statistics
- Check: pending; the external check has not yet been run.
- Changed: `src/models/glm.ts`, `src/format/families.ts`, `src/format/locale.ts`, `src/format/ja.ts`, and the 1.47.0 Unreleased section of `CHANGELOG.md`.
- `GlmSummary` now copies `family`, `nullDeviance`, `dfNull`, `deviance`, `aic`, and `iter` from the original fit; no fit statistic is recomputed from the scaled summary view. The formatter adds dispersion, null/residual deviance and df, AIC, and Fisher-scoring iterations after the coefficient table. Quasi-family NaN AIC is rendered as `NA`.
- Example: EN “Null deviance: 13.460 on 9 df; residual deviance: 13.415 on 7 df”; JA “帰無逸脱度: 13.460 (自由度 9)、残差逸脱度: 13.415 (自由度 7)”.
- Choice WC1: followed the recommended additive fit-metadata copy into the summary rather than requiring callers to display fit and summary separately.
- Clean-room confirmation: used only repository implementation/design/reference material; no R, R-package, or GPL source code was read, recalled, quoted, or reproduced.
