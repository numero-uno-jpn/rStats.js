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

## 2026-12-22 item 1 (glmer extreme responses/weights): stops with a clearer error (D1591); fitting is not done
- All 1379 glmer cases of fuzz1351-mixed-w148 run in 1 pass (no hang: nothing "does not end"; the slowest 3.4 s): 7 cases stop with an error
  (pwrssUpdate x4, minimisation x2, not positive definite x1) where lme4 returns values. R's values: 4 are unusable (fixef 4e16, crit -1e9/5e8,
  start theta); 3 are sensible (609 inverse.gaussian/sqrt with a response 123.6: crit 237.87; 755 gaussian/sqrt with weights 1e8; 1081 binomial).
- 609 traced: Fisher steps oscillate (u 1.85/2.0/1.87/1.99), pdev decreases 1e-3 per step for 500 steps. A fit needs Newton steps with the
  observed information on non-canonical links: more than this block (est. 1 to 2 days with its own checks), not started.
- Done: pwrssUpdate's error text now says why and what to do (the prefix is unchanged, every test and known-difference regex matches); D1591
  (unsupported) records it; the known-difference reason GLMER_EXTREME names D1591.
- Remaining: the observed-information PIRLS step (3 sensible lme4 fits: cases 609, 755, 1081 of fuzz1351-mixed-w148).
