# B10a log (1.48.0): mixed 2 items and R018

## 2026-12-22 item 3 (R018): done
- Search over candidate rules (c01-compare.mts, c01-out.txt) against R-devel r91121's 126 cases (a1/12-r018-rdevel.txt):
  the rule is: statistic of the shifted data, tail probabilities from the null distribution of the ORIGINAL data's scores
  (one sample: zeros keep their ranks, never flip), midpoint scan as before, an end at A_1/A_K reported with tail 0.
  Two samples 72/72, one sample 54/54 in intervals and levels (the earlier A1 variants tried the shifted distribution or the
  dropped-zero distribution only). No new R run needed: R-devel's outputs of A1 (12-r018-rdevel.txt) were enough.
- src/htest/wilcoxTest.ts conditionalCI: one null distribution built once (cheaper: 150x150 with confInt now computes in 1 s).
  c02-check.mts: wilcoxTest equals R-devel in all 126 cases (0 mismatches).
- Tests: wilcox46 updated (values, 1000x1000 limit), wilcox.test.ts reference rule = R-devel's (still compares R 4.6.2's own rule
  with exact counts), fuzz1351-smoke and fuzz1351-gaps-htest known rules (D0079). D0079 text/basis/followUp rewritten
  (en + [ja-todo]), R018 followUp updated (nothing to send).

## 2026-12-22 item 2 (confintLmer sig01 lower end): rStats.js is right, R is inaccurate (D1590)
- 10-sig01-profile (R run 1): lme4's profile of the REML fit is centred on sd 1.0602 / sigma 1.0961 = the ML fit (not the REML estimates), so
  it profiles the ML deviance. 11-sig01-ml (R run 2): ML deviance at a fixed sig01 (sigma free) by hand: 3.84150 above the minimum at
  0.1153 (root 0.115320), 3.788 at 0.1387. R's 0.1387 is a spline between profile points 0.0631 and 0.3166. rStats.js unchanged.
  D1590 (r-inaccurate, confirmed) after D0672.
