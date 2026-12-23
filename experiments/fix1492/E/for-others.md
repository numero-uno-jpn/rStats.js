- src/models/survival.ts (C2): SurvdiffResult needs `rho: number` (the rho of the call), set by survdiff; report() then
  says "G-rho test (rho = 1)" instead of "Log-rank test" (format side done, tests with a literal object).
- docs/guide/12-printing-results.md section 13: "the coefficients of `lm` and `glm`" -> "of `lm` and of `glmSummary`"
  (report(glm fit) is a TypeError: the fit has no standard errors).
