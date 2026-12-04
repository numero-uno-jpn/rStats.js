# 1.35.1 P1 (experiments/check1351-p1-log.md): fuzz1351-tests-pilot's powerPaired2x2 cases with errbound 1e-3 that differ
# from R by more than errbound (pb 0.14, pc 0.33, npairs 25, sig.level 0.01, strict, nullOddsRatio 0.5, minlike: R
# 0.004657, rStats.js 0.002334; both converge as errbound falls). Which option moves it: the power over strict x
# tsmethod x nullOddsRatio, errbound 1e-10. Public calls only.
suppressPackageStartupMessages(library(exact2x2))
for (st in c(FALSE, TRUE)) for (ts in c("central", "minlike", "blaker")) for (nor in c(0.5, 1, 2)) {
  p <- powerPaired2x2(0.14, 0.33, 25, sig.level = 0.01, strict = st, nullOddsRatio = nor, errbound = 1e-10, tsmethod = ts)$power
  cat(sprintf("strict %-5s %-8s nullOR %.1f  %.10f\n", st, ts, nor, p))
}
