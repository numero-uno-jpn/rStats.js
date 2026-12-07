# 1.35.1 P3: analysis of variance tables (fuzz1351-tests-Banova): car's Anova, summary of aov, model.matrix (2026-12-05, session 56)

New experiment of the tests area's group B (p3v-done.ja.md listed Anova, aovSummary and modelMatrix as not started).
x86_64 R (`rstats-oracle-amd64:4.6.2`) by standard input, black-box only (clean room). 187 cases, R about 17 s.

## Design

- Data: a 3-level factor A, a 2-level factor B, a covariate x, the response y (the axes on y; for model.matrix on x).
- Anova: type (II, III, 2, 3) with the extra factors design (y ~ A + B, A * B, A + x, A * x) and contr (treatment,
  contr.sum for A and B). summary.aov (aovSummary; fn-map entry added): design (A + B, A * B, x + A, A + Error(id/A) on
  subjects at every level of A). model.matrix (fn-map: contrasts.arg -> contrasts): contrasts given (contr.sum for A),
  levels given (A's levels reversed), design (~ A + x, ~ A * B, ~ x + I(x^2), ~ A:x), the axis singular (z = 2 x added).
- Axes single and largeN taken out of the three factor entries (largeN: one case per function outside the arrays).

## Chronology

1. First run: 10 kinds. The test read model.matrix's `contrasts.arg` under R's name, but checkFuzz passes the options
   through camelOptions (`contrastsArg`), so the contrasts were never passed: corrected in the test (two kinds gone,
   model.matrix then equal everywhere).
2. summary(aov) of an essentially perfect fit: R gives only summary.aov's "essentially perfect fit for ‘1’: summary may
   be unreliable" (cases 94, 97, 98); rStats.js's aovSummary also gave anova.lm's "ANOVA F-tests on an essentially
   perfect fit are unreliable" (from the sequential table it reuses). Fixed in src/models/anovaSequential.ts (the
   table's anova warning is left out). Two existing tests expected the old warnings (test/anova.test.ts "gives F = Inf
   and p = 0 for groups without spread", test/warningHandler.test.ts): rewritten, with these cases cited.
3. KNOWN (predicates in the test): D0458 (car's sqrt(eps) threshold of "residual sum of squares is 0 (within rounding
   error)": one of the two errs), D0275 (a response around 1e±150 and beyond), D0975 (summary.aov on exact fits).
   Result: every difference known, newBySet 0 for each seed. Coverage: pairs 0 for the three functions.

## CHANGELOG (proposal)

- aovSummary no longer carries anova's "ANOVA F-tests on an essentially perfect fit are unreliable": R's summary.aov
  gives only its own "essentially perfect fit for ‘1’" warning.
