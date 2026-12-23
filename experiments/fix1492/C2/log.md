# Block C2 (Cox, survival, coxme, glmnet, ordinal/multinomial/beta), 1.49.2

## Chronological notes

- Cox group 1: test/fix1492-surv-cox.test.ts, 17 tests, all failed before the change. One expected value of mine was
  wrong (a censoring at 1e9 as the stand-in for Infinity changes timefix's relative tolerance; 100 is used).
- clogit exact column scale: fixed. confLevel: fixed. concordance missing status / NaN stratum / Infinity / negative or
  infinite weights / timefix on arrays: fixed. survfitCoxph init: fixed; NaN far out in the risk direction: fixed.
- surv group 2: test/fix1492-surv-survreg.test.ts, 10 tests failed before the change (with stype 2 replaced by stype 1: non-integer weights with stype 2 are not supported). survfit id weights, survregPredict robust seFit, extreme response, seRmean overflow: fixed.
