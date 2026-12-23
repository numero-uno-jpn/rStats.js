# Block C2 (Cox, survival, coxme, glmnet, ordinal/multinomial/beta), 1.49.2

## Chronological notes

- Cox group 1: test/fix1492-surv-cox.test.ts, 17 tests, all failed before the change. One expected value of mine was
  wrong (a censoring at 1e9 as the stand-in for Infinity changes timefix's relative tolerance; 100 is used).
- clogit exact column scale: fixed. confLevel: fixed. concordance missing status / NaN stratum / Infinity / negative or
  infinite weights / timefix on arrays: fixed. survfitCoxph init: fixed; NaN far out in the risk direction: fixed.
- surv group 2: test/fix1492-surv-survreg.test.ts, 10 tests failed before the change (with stype 2 replaced by stype 1: non-integer weights with stype 2 are not supported). survfit id weights, survregPredict robust seFit, extreme response, seRmean overflow: fixed.
- R experiment 01-surv: tmerge cumevent/strings confirmed R's behaviour (both faults fixed to match). survfit robust se(rmean) depends on the weights' scale in R too (0.9096, 1.2864, 2.8764, the numbers of this library): not a fault (surv S5). 6 new tests failed before (tmerge).
- frailty group: test/fix1492-surv-frailty.test.ts, 13 tests failed before. Fixed: theta = 0 information, aliased columns, options and checks.
